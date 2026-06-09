import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { db } from '@/db';
import { organizations, idempotentEvents, apiKeys, projects } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { getRedisClient } from '@/lib/redis';
import Stripe from 'stripe';

export const runtime = 'nodejs';
const redis = getRedisClient();

// Price ID mapping for plans
const PRO_PRICE_ID = process.env.STRIPE_PRO_PRICE_ID || '';

/**
 * Invalidates Redis cache for all API keys under an organization.
 */
async function invalidateOrgKeysCache(orgIdInternal: string) {
  try {
    // Get all API keys belonging to projects under this organization
    const keys = await db
      .select({
        hashedKey: apiKeys.hashedKey,
      })
      .from(apiKeys)
      .innerJoin(projects, eq(apiKeys.projectId, projects.id))
      .where(eq(projects.organizationId, orgIdInternal));

    if (keys.length > 0) {
      const cacheKeys = keys.map((k) => `cache:key:${k.hashedKey}`);
      // Multi-delete from Redis
      await redis.del(...cacheKeys);
      console.log(`Successfully invalidated ${cacheKeys.length} keys in Redis cache for org ${orgIdInternal}`);
    }
  } catch (err) {
    console.error('Error invalidating API key cache for organization:', err);
  }
}

export async function POST(req: NextRequest) {
  const sig = req.headers.get('stripe-signature');
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !endpointSecret) {
    console.error('Stripe webhook missing signature or webhook secret.');
    return NextResponse.json({ error: 'Webhook Configuration Error' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    const rawBody = await req.text();
    event = stripe.webhooks.constructEvent(rawBody, sig, endpointSecret);
  } catch (err: any) {
    console.error(`Stripe Webhook Signature Verification Failed: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  const eventId = event.id;

  try {
    // 1. Idempotency Guard (Stripe Webhook Dedup)
    const existingEvent = await db
      .select()
      .from(idempotentEvents)
      .where(eq(idempotentEvents.id, eventId))
      .limit(1);

    if (existingEvent.length > 0) {
      console.log(`Stripe event ${eventId} has already been processed. Skipping.`);
      return NextResponse.json({ received: true, message: 'Duplicate skipped' }, { status: 200 });
    }

    // Process Stripe Webhook Events
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orgId = session.metadata?.orgId;
        const customerId = session.customer as string;
        const subscriptionId = session.subscription as string;

        if (orgId) {
          // Link customer and subscription inside a transaction
          await db.transaction(async (tx) => {
            await tx
              .update(organizations)
              .set({
                stripeCustomerId: customerId,
                stripeSubscriptionId: subscriptionId,
                plan: 'pro', // Assuming Checkout completed is for the Pro plan
                planStatus: 'active',
                updatedAt: new Date(),
              })
              .where(eq(organizations.id, orgId));

            await tx.insert(idempotentEvents).values({ id: eventId });
          });

          await invalidateOrgKeysCache(orgId);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        const subscriptionId = subscription.id;
        const status = subscription.status; // active, past_due, canceled, unpaid
        const priceId = subscription.items.data[0]?.price.id;

        // Determine plan based on Price ID
        let plan: 'free' | 'pro' | 'enterprise' = 'free';
        if (priceId === PRO_PRICE_ID) {
          plan = 'pro';
        } else if (subscription.metadata?.plan === 'enterprise') {
          plan = 'enterprise';
        }

        // Map Stripe subscription status to planStatus
        let planStatus: 'active' | 'past_due' | 'canceled' | 'unpaid' = 'active';
        if (status === 'past_due') planStatus = 'past_due';
        else if (status === 'canceled') planStatus = 'canceled';
        else if (status === 'unpaid') planStatus = 'unpaid';

        // Retrieve organization to update
        const orgRecords = await db
          .select()
          .from(organizations)
          .where(eq(organizations.stripeSubscriptionId, subscriptionId))
          .limit(1);

        if (orgRecords.length > 0) {
          const org = orgRecords[0];

          await db.transaction(async (tx) => {
            await tx
              .update(organizations)
              .set({
                stripeCustomerId: customerId,
                plan,
                planStatus,
                updatedAt: new Date(),
              })
              .where(eq(organizations.id, org.id));

            await tx.insert(idempotentEvents).values({ id: eventId });
          });

          await invalidateOrgKeysCache(org.id);
        } else {
          // If subscription doesn't map to an active org in DB, search by customer ID
          const orgByCust = await db
            .select()
            .from(organizations)
            .where(eq(organizations.stripeCustomerId, customerId))
            .limit(1);

          if (orgByCust.length > 0) {
            const org = orgByCust[0];

            await db.transaction(async (tx) => {
              await tx
                .update(organizations)
                .set({
                  stripeSubscriptionId: subscriptionId,
                  plan,
                  planStatus,
                  updatedAt: new Date(),
                })
                .where(eq(organizations.id, org.id));

              await tx.insert(idempotentEvents).values({ id: eventId });
            });

            await invalidateOrgKeysCache(org.id);
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const subscriptionId = subscription.id;

        const orgRecords = await db
          .select()
          .from(organizations)
          .where(eq(organizations.stripeSubscriptionId, subscriptionId))
          .limit(1);

        if (orgRecords.length > 0) {
          const org = orgRecords[0];

          await db.transaction(async (tx) => {
            await tx
              .update(organizations)
              .set({
                plan: 'free',
                planStatus: 'canceled',
                updatedAt: new Date(),
              })
              .where(eq(organizations.id, org.id));

            await tx.insert(idempotentEvents).values({ id: eventId });
          });

          await invalidateOrgKeysCache(org.id);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription as string;

        if (subscriptionId) {
          const orgRecords = await db
            .select()
            .from(organizations)
            .where(eq(organizations.stripeSubscriptionId, subscriptionId))
            .limit(1);

          if (orgRecords.length > 0) {
            const org = orgRecords[0];

            await db.transaction(async (tx) => {
              await tx
                .update(organizations)
                .set({
                  planStatus: 'past_due', // Downgrades keys to read-only during rate limiting
                  updatedAt: new Date(),
                })
                .where(eq(organizations.id, org.id));

              await tx.insert(idempotentEvents).values({ id: eventId });
            });

            await invalidateOrgKeysCache(org.id);
          }
        }
        break;
      }

      default:
        // Mark other events as processed to prevent reprocessing
        await db.insert(idempotentEvents).values({ id: eventId }).onConflictDoNothing();
        break;
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error(`Stripe Webhook Event Processing Failed:`, error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
