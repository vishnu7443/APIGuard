import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/db';
import { users, organizations } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

/**
 * Natively verifies Svix/Clerk webhook signature using Node.js crypto.
 */
function verifySignature(body: string, headers: Headers, secret: string): boolean {
  const svixId = headers.get('svix-id') || headers.get('webhook-id');
  const svixTimestamp = headers.get('svix-timestamp') || headers.get('webhook-timestamp');
  const svixSignature = headers.get('svix-signature') || headers.get('webhook-signature');

  if (!svixId || !svixTimestamp || !svixSignature || !secret) {
    return false;
  }

  const secretKey = secret.startsWith('whsec_') ? secret.substring(6) : secret;
  const toSign = `${svixId}.${svixTimestamp}.${body}`;
  
  const hmac = crypto.createHmac('sha256', Buffer.from(secretKey, 'base64'));
  const computedSignature = hmac.update(toSign).digest('base64');

  const signatures = svixSignature.split(' ');
  for (const sig of signatures) {
    if (sig.startsWith('v1,')) {
      const sigVal = sig.substring(3);
      try {
        const computedBuf = Buffer.from(computedSignature);
        const sigBuf = Buffer.from(sigVal);
        if (computedBuf.length === sigBuf.length && crypto.timingSafeEqual(computedBuf, sigBuf)) {
          return true;
        }
      } catch (err) {
        // Mismatched lengths or format errors
      }
    }
  }

  return false;
}

export async function POST(req: NextRequest) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    console.error('CLERK_WEBHOOK_SECRET is not configured.');
    return NextResponse.json({ error: 'Webhook secret misconfigured' }, { status: 500 });
  }

  try {
    const rawBody = await req.text();
    const verified = verifySignature(rawBody, req.headers, secret);

    if (!verified) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const { type, data } = payload;

    switch (type) {
      case 'user.created':
      case 'user.updated': {
        const clerkUserId = data.id;
        const email = data.email_addresses?.[0]?.email_address || '';
        
        // Upsert user
        const existingUsers = await db.select().from(users).where(eq(users.clerkUserId, clerkUserId)).limit(1);
        if (existingUsers.length > 0) {
          await db
            .update(users)
            .set({ email, updatedAt: new Date() })
            .where(eq(users.clerkUserId, clerkUserId));
        } else {
          await db.insert(users).values({
            clerkUserId,
            email,
            role: 'viewer', // default role, will update on membership event
          });
        }
        break;
      }

      case 'organization.created': {
        const clerkOrgId = data.id;
        const name = data.name || 'Unnamed Organization';
        
        await db.insert(organizations).values({
          clerkOrgId,
          name,
          plan: 'free',
          planStatus: 'active',
        }).onConflictDoNothing();
        break;
      }

      case 'organization.updated': {
        const clerkOrgId = data.id;
        const name = data.name || 'Unnamed Organization';

        await db
          .update(organizations)
          .set({ name, updatedAt: new Date() })
          .where(eq(organizations.clerkOrgId, clerkOrgId));
        break;
      }

      case 'organizationMembership.created':
      case 'organizationMembership.updated': {
        const clerkOrgId = data.organization.id;
        const clerkUserId = data.public_user_data.user_id;
        const clerkRole = data.role; // e.g. org:admin or org:member

        // Map Clerk roles to database roles
        const role = (clerkRole === 'admin' || clerkRole === 'org:admin') ? 'owner' : 'viewer';

        // Retrieve internal organization ID
        const orgs = await db.select().from(organizations).where(eq(organizations.clerkOrgId, clerkOrgId)).limit(1);
        if (orgs.length > 0) {
          const orgId = orgs[0].id;
          
          // Ensure user exists, then update organizationId and role
          const existingUsers = await db.select().from(users).where(eq(users.clerkUserId, clerkUserId)).limit(1);
          if (existingUsers.length > 0) {
            await db
              .update(users)
              .set({ organizationId: orgId, role, updatedAt: new Date() })
              .where(eq(users.clerkUserId, clerkUserId));
          } else {
            const email = data.public_user_data.identifier || '';
            await db.insert(users).values({
              clerkUserId,
              email,
              role,
              organizationId: orgId,
            });
          }
        }
        break;
      }

      case 'organizationMembership.deleted': {
        const clerkUserId = data.public_user_data.user_id;
        
        // Remove user association from organization on membership deletion
        await db
          .update(users)
          .set({ organizationId: null, role: 'viewer', updatedAt: new Date() })
          .where(eq(users.clerkUserId, clerkUserId));
        break;
      }

      default:
        // Ignore unhandled event types silently
        break;
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Clerk webhook sync failure:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
