import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { stripe } from '@/lib/stripe';
import { db } from '@/db';
import { organizations } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    let { userId, orgId } = auth();

    // Development fallback
    if (!userId || !orgId) {
      if (process.env.NODE_ENV === 'development' || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        userId = 'dev_user_id';
        orgId = 'dev_org_id';
      } else {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    // Lookup organization
    let orgs = await db
      .select()
      .from(organizations)
      .where(eq(organizations.clerkOrgId, orgId))
      .limit(1);

    if (orgs.length === 0) {
      // Seed default organization if not found
      const newOrg = await db.insert(organizations).values({
        clerkOrgId: orgId,
        name: 'Default Organization',
        plan: 'free',
        planStatus: 'active',
      }).returning();
      orgs = newOrg;
    }
    const org = orgs[0];

    // Determine the base URL dynamically from request header
    const origin = req.headers.get('origin') || 'http://localhost:3000';

    // Create Stripe Checkout Session in Test Mode
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'APIGuard Pro Plan',
              description: 'Unlimited API keys, 100K daily requests quota, sliding-window rate limit checks, and real-time usage metrics sync.',
            },
            unit_amount: 900, // $9.00
            recurring: {
              interval: 'month',
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        orgId: org.id,
      },
      customer: org.stripeCustomerId || undefined, // Avoid duplicate customers
      success_url: `${origin}/dashboard?checkout_success=true`,
      cancel_url: `${origin}/dashboard/billing`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error('Failed to create Stripe Checkout session:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: error.message },
      { status: 500 }
    );
  }
}
