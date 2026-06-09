import { db } from '@/db';
import { organizations, usageLogs, apiKeys, projects } from '@/db/schema';
import { eq, and, gte, lt } from 'drizzle-orm';
import { stripe } from '@/lib/stripe';

export async function processStripeReporting() {
  console.log('Starting hourly Stripe metered usage reporting...');

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const nowSec = Math.floor(now.getTime() / 1000);

  try {
    // 1. Get all active Pro/Enterprise organizations with Stripe subscriptions
    const activeOrgs = await db
      .select()
      .from(organizations)
      .where(
        and(
          eq(organizations.planStatus, 'active'),
          eq(organizations.plan, 'pro') // Free tier is not metered via Stripe
        )
      );

    console.log(`Reporting usage for ${activeOrgs.length} metered organizations.`);

    for (const org of activeOrgs) {
      if (!org.stripeSubscriptionId) {
        console.warn(`Organization ${org.id} (${org.name}) has plan 'pro' but no stripeSubscriptionId.`);
        continue;
      }

      try {
        // 2. Fetch the metered subscription item ID from Stripe
        const subscription = await stripe.subscriptions.retrieve(org.stripeSubscriptionId);
        const usageItem = subscription.items.data[0]; // Assuming first item is the metered api usage

        if (!usageItem) {
          console.warn(`No active subscription items found for org ${org.id}.`);
          continue;
        }

        // 3. Sum success counts from usageLogs for this organization's keys in the last hour
        // Find all keys belonging to this org
        const keys = await db
          .select({ id: apiKeys.id })
          .from(apiKeys)
          .innerJoin(projects, eq(apiKeys.projectId, projects.id))
          .where(eq(projects.organizationId, org.id));

        if (keys.length === 0) {
          continue;
        }

        const keyIds = keys.map((k) => k.id);

        // Sum counts
        const logs = await db
          .select({
            totalSuccess: usageLogs.successCount,
          })
          .from(usageLogs)
          .where(
            and(
              gte(usageLogs.timestamp, oneHourAgo),
              lt(usageLogs.timestamp, now),
              inArray(usageLogs.apiKeyId, keyIds)
            )
          );

        // Wait! In Drizzle, gte/lt with inArray is standard, but inArray throws an error if array is empty (handled above).
        // Let's sum the counts returned in logs
        const totalUsage = logs.reduce((sum, item) => sum + item.totalSuccess, 0);

        if (totalUsage === 0) {
          console.log(`Org ${org.id} (${org.name}) has 0 usage. Skipping Stripe report.`);
          continue;
        }

        // 4. Report usage to Stripe
        await stripe.subscriptionItems.createUsageRecord(usageItem.id, {
          quantity: totalUsage,
          timestamp: nowSec,
          action: 'increment',
        });

        console.log(`Reported ${totalUsage} requests to Stripe for Org ${org.id} (${org.name}).`);
      } catch (err: any) {
        console.error(`Failed to report usage for Org ${org.id}: ${err.message}`);
      }
    }
  } catch (error) {
    console.error('Failed to run Stripe usage reporting worker:', error);
  }

  console.log('Stripe usage reporting completed.');
}

// Drizzle helper to check if inArray should be imported
import { sql } from 'drizzle-orm';
// Helper wrapper to safely build 'in' expression
function inArray(column: any, values: any[]) {
  return sql`${column} IN ${values}`;
}
