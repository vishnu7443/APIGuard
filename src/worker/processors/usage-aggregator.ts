import { getRedisClient } from '@/lib/redis';
import { db } from '@/db';
import { usageLogs, apiKeys, projects, organizations, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { emailQueue } from '../queues';

const redis = getRedisClient();

const PLAN_LIMITS = {
  free: 1000,
  pro: 100000,
  enterprise: 10000000,
};

export async function processUsageAggregation() {
  console.log('Starting 5-minute usage aggregation...');
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Scan Redis for success counter keys
  let cursor = '0';
  const successKeys: string[] = [];

  do {
    const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', 'usage:counter:*', 'COUNT', 100);
    cursor = nextCursor;
    successKeys.push(...keys);
  } while (cursor !== '0');

  // Also scan for rate-limited keys
  cursor = '0';
  const limitedKeys: string[] = [];

  do {
    const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', 'usage:limited:*', 'COUNT', 100);
    cursor = nextCursor;
    limitedKeys.push(...keys);
  } while (cursor !== '0');

  const apiKeyIds = new Set<string>();
  successKeys.forEach((k) => apiKeyIds.add(k.split(':')[2]));
  limitedKeys.forEach((k) => apiKeyIds.add(k.split(':')[2]));

  if (apiKeyIds.size === 0) {
    console.log('No usage counters to aggregate.');
    return;
  }

  console.log(`Aggregating usage for ${apiKeyIds.size} API keys.`);

  for (const apiKeyId of apiKeyIds) {
    try {
      // 2. Atomic read-and-reset of counters using GETSET
      const successVal = await redis.getset(`usage:counter:${apiKeyId}`, '0');
      const limitedVal = await redis.getset(`usage:limited:${apiKeyId}`, '0');

      const successCount = parseInt(successVal || '0', 10);
      const limitedCount = parseInt(limitedVal || '0', 10);

      // Skip logging if no activity occurred
      if (successCount === 0 && limitedCount === 0) {
        continue;
      }

      // 3. Write aggregated record to PostgreSQL
      await db.insert(usageLogs).values({
        apiKeyId,
        timestamp: new Date(),
        successCount,
        rateLimitedCount: limitedCount,
      });

      // 4. Threshold check: Check if current daily limit crossed 80%
      const keysInfo = await db
        .select({
          apiKeyName: apiKeys.name,
          prefix: apiKeys.prefix,
          orgName: organizations.name,
          orgPlan: organizations.plan,
          ownerEmail: users.email,
        })
        .from(apiKeys)
        .innerJoin(projects, eq(apiKeys.projectId, projects.id))
        .innerJoin(organizations, eq(projects.organizationId, organizations.id))
        .innerJoin(users, eq(users.organizationId, organizations.id))
        .where(eq(apiKeys.id, apiKeyId))
        .limit(1);

      if (keysInfo.length > 0) {
        const info = keysInfo[0];
        const planLimit = PLAN_LIMITS[info.orgPlan] || PLAN_LIMITS.free;

        // Get total daily count from Redis
        const dailyCountStr = await redis.get(`usage:daily:${apiKeyId}:${todayStr}`);
        const dailyCount = parseInt(dailyCountStr || '0', 10);

        const warningThreshold = planLimit * 0.8;

        if (dailyCount >= warningThreshold) {
          // Check if warning has already been sent today (Deduplication Lock)
          const warningSentKey = `lock:warning-sent:${apiKeyId}:${todayStr}`;
          const isSent = await redis.get(warningSentKey);

          if (!isSent) {
            // Set warning lock for 24 hours
            await redis.setex(warningSentKey, 86400, 'true');

            // Enqueue alert email
            await emailQueue.add('send-usage-alert', {
              email: info.ownerEmail,
              orgName: info.orgName,
              currentUsage: dailyCount,
              limit: planLimit,
            });
            console.log(`Enqueued usage threshold warning email for ${info.ownerEmail} (${info.orgName})`);
          }
        }
      }
    } catch (err) {
      console.error(`Failed to aggregate usage for API key ${apiKeyId}:`, err);
    }
  }

  console.log('Usage aggregation completed.');
}
