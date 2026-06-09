import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { apiKeys, projects, organizations, users } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { generateApiKey } from '@/lib/keys';
import { getRedisClient } from '@/lib/redis';

export const runtime = 'nodejs';
const redis = getRedisClient();

/**
 * GET: List all API keys for the current organization
 */
export async function GET(req: NextRequest) {
  try {
    let { userId, orgId } = auth();

    // Development fallback if Clerk is not yet configured or we are in local testing
    if (!userId || !orgId) {
      if (process.env.NODE_ENV === 'development' || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        userId = 'dev_user_id';
        orgId = 'dev_org_id';
      } else {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    // Auto-seed/Ensure development organization exists in PostgreSQL
    let orgs = await db.select().from(organizations).where(eq(organizations.clerkOrgId, orgId)).limit(1);
    if (orgs.length === 0) {
      const newOrg = await db.insert(organizations).values({
        clerkOrgId: orgId,
        name: 'Default Organization',
        plan: 'free',
        planStatus: 'active',
      }).returning();
      orgs = newOrg;
      
      // Auto-create a default user as owner for RBAC checks
      await db.insert(users).values({
        clerkUserId: userId,
        email: 'admin@apiguard.dev',
        role: 'owner',
        organizationId: orgs[0].id,
      }).onConflictDoNothing();
    }
    const orgIdInternal = orgs[0].id;

    // Auto-seed/Ensure a default project exists for key generation
    let projectList = await db.select().from(projects).where(eq(projects.organizationId, orgIdInternal)).limit(1);
    if (projectList.length === 0) {
      const newProj = await db.insert(projects).values({
        name: 'Production Core API',
        organizationId: orgIdInternal,
      }).returning();
      projectList = newProj;
    }

    // Get all API keys belonging to projects under this organization
    const keysList = await db
      .select({
        id: apiKeys.id,
        projectId: apiKeys.projectId,
        projectName: projects.name,
        name: apiKeys.name,
        prefix: apiKeys.prefix,
        scopes: apiKeys.scopes,
        expiresAt: apiKeys.expiresAt,
        isActive: apiKeys.isActive,
        rateLimitOverride: apiKeys.rateLimitOverride,
        createdAt: apiKeys.createdAt,
      })
      .from(apiKeys)
      .innerJoin(projects, eq(apiKeys.projectId, projects.id))
      .where(eq(projects.organizationId, orgIdInternal));

    return NextResponse.json({
      keys: keysList,
      defaultProjectId: projectList[0]?.id || null
    }, { status: 200 });
  } catch (error) {
    console.error('Failed to list API keys:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

/**
 * POST: Generate and create a new API key
 * Only 'owner' role is permitted to create keys.
 */
export async function POST(req: NextRequest) {
  try {
    let { userId, orgId } = auth();

    if (!userId || !orgId) {
      if (process.env.NODE_ENV === 'development' || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        userId = 'dev_user_id';
        orgId = 'dev_org_id';
      } else {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    // Verify user role in database (RBAC check)
    let dbUsers = await db.select().from(users).where(eq(users.clerkUserId, userId)).limit(1);
    if (dbUsers.length === 0) {
      const orgs = await db.select().from(organizations).where(eq(organizations.clerkOrgId, orgId)).limit(1);
      if (orgs.length > 0) {
        const inserted = await db.insert(users).values({
          clerkUserId: userId,
          email: 'admin@apiguard.dev',
          role: 'owner',
          organizationId: orgs[0].id,
        }).returning();
        dbUsers = inserted;
      }
    }

    if (dbUsers.length === 0 || dbUsers[0].role !== 'owner') {
      return NextResponse.json({ error: 'Forbidden', message: 'Only organization owners can create API keys.' }, { status: 403 });
    }

    const body = await req.json();
    let { projectId, name, scopes, expiresAt, rateLimitOverride } = body;

    if (!projectId || !name) {
      return NextResponse.json({ error: 'Bad Request', message: 'projectId and name are required fields.' }, { status: 400 });
    }

    // Validate that project belongs to organization
    const orgs = await db.select().from(organizations).where(eq(organizations.clerkOrgId, orgId)).limit(1);
    if (orgs.length === 0) {
      return NextResponse.json({ error: 'NotFound', message: 'Organization not found.' }, { status: 404 });
    }

    // Safely check if projectId is a valid UUID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId);
    if (!isUuid || projectId === 'dev_proj_id') {
      const fallbackProjects = await db.select().from(projects).where(eq(projects.organizationId, orgs[0].id)).limit(1);
      if (fallbackProjects.length > 0) {
        projectId = fallbackProjects[0].id;
      } else {
        return NextResponse.json({ error: 'NotFound', message: 'No project found to associate with this key.' }, { status: 404 });
      }
    }

    const projectRecord = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, projectId), eq(projects.organizationId, orgs[0].id)))
      .limit(1);

    if (projectRecord.length === 0) {
      return NextResponse.json({ error: 'NotFound', message: 'Project not found in this organization.' }, { status: 404 });
    }

    // Generate secure API key pair
    const { key, prefix, hashedKey } = generateApiKey();

    const insertValues = {
      projectId,
      name,
      prefix,
      hashedKey,
      scopes: scopes || [],
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      rateLimitOverride: rateLimitOverride ? parseInt(rateLimitOverride, 10) : null,
    };

    const result = await db.insert(apiKeys).values(insertValues).returning({ id: apiKeys.id });
    
    // Return the raw API key to the client - this is the ONLY time it is visible
    return NextResponse.json({
      id: result[0].id,
      name,
      prefix,
      key, // RAW secret key
      scopes: insertValues.scopes,
      expiresAt: insertValues.expiresAt,
      rateLimitOverride: insertValues.rateLimitOverride,
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to create API key:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

/**
 * PATCH: Revoke (deactivate) or update an API key
 * Only 'owner' role is permitted to modify keys.
 */
export async function PATCH(req: NextRequest) {
  try {
    let { userId, orgId } = auth();

    if (!userId || !orgId) {
      if (process.env.NODE_ENV === 'development' || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        userId = 'dev_user_id';
        orgId = 'dev_org_id';
      } else {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    // Verify user role in database (RBAC check)
    let dbUsers = await db.select().from(users).where(eq(users.clerkUserId, userId)).limit(1);
    if (dbUsers.length === 0) {
      const orgs = await db.select().from(organizations).where(eq(organizations.clerkOrgId, orgId)).limit(1);
      if (orgs.length > 0) {
        const inserted = await db.insert(users).values({
          clerkUserId: userId,
          email: 'admin@apiguard.dev',
          role: 'owner',
          organizationId: orgs[0].id,
        }).returning();
        dbUsers = inserted;
      }
    }

    if (dbUsers.length === 0 || dbUsers[0].role !== 'owner') {
      return NextResponse.json({ error: 'Forbidden', message: 'Only organization owners can modify API keys.' }, { status: 403 });
    }

    const body = await req.json();
    const { keyId, isActive, rateLimitOverride } = body;

    if (!keyId) {
      return NextResponse.json({ error: 'Bad Request', message: 'keyId is required.' }, { status: 400 });
    }

    // Retrieve key to make sure it belongs to this organization
    const orgs = await db.select().from(organizations).where(eq(organizations.clerkOrgId, orgId)).limit(1);
    const keyRecords = await db
      .select({
        id: apiKeys.id,
        hashedKey: apiKeys.hashedKey,
      })
      .from(apiKeys)
      .innerJoin(projects, eq(apiKeys.projectId, projects.id))
      .where(and(eq(apiKeys.id, keyId), eq(projects.organizationId, orgs[0].id)))
      .limit(1);

    if (keyRecords.length === 0) {
      return NextResponse.json({ error: 'NotFound', message: 'API key not found in this organization.' }, { status: 404 });
    }

    const keyRecord = keyRecords[0];

    // Perform database update
    const updateData: Partial<typeof apiKeys.$inferInsert> = {};
    if (isActive !== undefined) updateData.isActive = isActive;
    if (rateLimitOverride !== undefined) updateData.rateLimitOverride = rateLimitOverride;
    updateData.updatedAt = new Date();

    await db.update(apiKeys).set(updateData).where(eq(apiKeys.id, keyId));

    // Cache Invalidation in Redis
    // Deleting the cached key metadata forces next validator middleware call to sync with Postgres
    const cacheKey = `cache:key:${keyRecord.hashedKey}`;
    await redis.del(cacheKey);

    return NextResponse.json({ success: true, message: 'API Key updated successfully and cache invalidated.' }, { status: 200 });
  } catch (error) {
    console.error('Failed to update API key:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
