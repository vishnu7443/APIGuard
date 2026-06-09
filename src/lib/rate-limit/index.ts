import crypto from 'crypto';
import { getRedisClient } from '../redis';
import { db } from '../../db';
import { apiKeys, projects, organizations } from '../../db/schema';
import { eq } from 'drizzle-orm';

// Extend ioredis to support our custom Lua script commands
declare module 'ioredis' {
  interface Redis {
    runSlidingWindow(key: string, now: string, window: string, limit: string, requestId: string): Promise<[number, number]>;
    runTokenBucket(key: string, now: string, capacity: string, fillRate: string, cost: string): Promise<[number, number]>;
  }
}

// Define the cached key metadata shape
export interface CachedKeyMetadata {
  id: string;
  projectId: string;
  name: string;
  prefix: string;
  hashedKey: string;
  scopes: string[];
  expiresAt: string | null; // ISO string
  isActive: boolean;
  rateLimitOverride: number | null;
  orgPlan: 'free' | 'pro' | 'enterprise';
  orgPlanStatus: 'active' | 'past_due' | 'canceled' | 'unpaid';
}

const redis = getRedisClient();

// Register the Lua script commands
redis.defineCommand('runSlidingWindow', {
  numberOfKeys: 1,
  lua: `
    local key = KEYS[1]
    local now = tonumber(ARGV[1])
    local window = tonumber(ARGV[2])
    local limit = tonumber(ARGV[3])
    local request_id = ARGV[4]

    local clear_before = now - window

    redis.call('ZREMRANGEBYSCORE', key, 0, clear_before)
    local current_requests = redis.call('ZCARD', key)

    if current_requests < limit then
      redis.call('ZADD', key, now, request_id)
      redis.call('PEXPIRE', key, window)
      return {1, limit - current_requests - 1}
    else
      return {0, 0}
    end
  `
});

redis.defineCommand('runTokenBucket', {
  numberOfKeys: 1,
  lua: `
    local key = KEYS[1]
    local now = tonumber(ARGV[1])
    local capacity = tonumber(ARGV[2])
    local fill_rate = tonumber(ARGV[3])
    local cost = tonumber(ARGV[4] or 1)

    local data = redis.call('HMGET', key, 'tokens', 'last_updated')
    local tokens = tonumber(data[1])
    local last_updated = tonumber(data[2])

    if not tokens then
      tokens = capacity
      last_updated = now
    else
      local elapsed = now - last_updated
      if elapsed > 0 then
        tokens = math.min(capacity, tokens + (elapsed * fill_rate))
      end
    end

    if tokens >= cost then
      tokens = tokens - cost
      redis.call('HMSET', key, 'tokens', tokens, 'last_updated', now)
      redis.call('EXPIRE', key, 3600)
      return {1, math.floor(tokens)}
    else
      redis.call('HMSET', key, 'tokens', tokens, 'last_updated', now)
      redis.call('EXPIRE', key, 3600)
      return {0, 0}
    end
  `
});

// Default limits per plan
const PLAN_LIMITS = {
  free: {
    slidingLimit: 60, // 60 requests per minute
    dailyQuota: 1000,  // 1K requests per day
  },
  pro: {
    slidingLimit: 600, // 600 requests per minute
    dailyQuota: 100000, // 100K requests per day (base, metered after)
  },
  enterprise: {
    slidingLimit: 6000, // 6000 requests per minute
    dailyQuota: 10000000, // Custom (essentially unlimited)
  }
};

/**
 * Retrieves key metadata, checking Redis cache first, falling back to database.
 */
export async function getKeyMetadata(hashedKey: string): Promise<CachedKeyMetadata | null> {
  const cacheKey = `cache:key:${hashedKey}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached) as CachedKeyMetadata;
  }
  
  // Database lookup with joins
  const result = await db
    .select({
      id: apiKeys.id,
      projectId: apiKeys.projectId,
      name: apiKeys.name,
      prefix: apiKeys.prefix,
      hashedKey: apiKeys.hashedKey,
      scopes: apiKeys.scopes,
      expiresAt: apiKeys.expiresAt,
      isActive: apiKeys.isActive,
      rateLimitOverride: apiKeys.rateLimitOverride,
      orgPlan: organizations.plan,
      orgPlanStatus: organizations.planStatus,
    })
    .from(apiKeys)
    .innerJoin(projects, eq(apiKeys.projectId, projects.id))
    .innerJoin(organizations, eq(projects.organizationId, organizations.id))
    .where(eq(apiKeys.hashedKey, hashedKey))
    .limit(1);
    
  if (result.length === 0) {
    return null;
  }
  
  const keyInfo = result[0];
  const metadata: CachedKeyMetadata = {
    id: keyInfo.id,
    projectId: keyInfo.projectId,
    name: keyInfo.name,
    prefix: keyInfo.prefix,
    hashedKey: keyInfo.hashedKey,
    scopes: keyInfo.scopes,
    expiresAt: keyInfo.expiresAt ? keyInfo.expiresAt.toISOString() : null,
    isActive: keyInfo.isActive,
    rateLimitOverride: keyInfo.rateLimitOverride,
    orgPlan: keyInfo.orgPlan,
    orgPlanStatus: keyInfo.orgPlanStatus,
  };
  
  // Cache in Redis for 1 hour (3600 seconds)
  await redis.setex(cacheKey, 3600, JSON.stringify(metadata));
  
  return metadata;
}

export interface RateLimitResult {
  allowed: boolean;
  statusCode: number;
  message: string;
  limit: number;
  remaining: number;
  reset: number; // Seconds until reset
  isReadOnly: boolean;
}

/**
 * Checks rate limiting and quota enforcement for an API key.
 * Keeps hot path overhead low (<10ms).
 */
export async function checkRateLimit(key: CachedKeyMetadata): Promise<RateLimitResult> {
  const now = Date.now();
  const todayStr = new Date().toISOString().split('T')[0];
  const apiKeyId = key.id;
  
  // 1. Basic status validation
  if (!key.isActive) {
    return { allowed: false, statusCode: 401, message: 'API key is inactive', limit: 0, remaining: 0, reset: 0, isReadOnly: false };
  }
  
  if (key.expiresAt && new Date(key.expiresAt).getTime() < now) {
    return { allowed: false, statusCode: 401, message: 'API key has expired', limit: 0, remaining: 0, reset: 0, isReadOnly: false };
  }
  
  // 2. Plan Status / Grace Period Check
  // If subscription is unpaid/past_due, downgrade keys to read-only
  const isReadOnly = key.orgPlanStatus === 'past_due' || key.orgPlanStatus === 'unpaid';
  
  // 3. Daily Quota Check (Hard block for Free, soft metering for Pro)
  const planInfo = PLAN_LIMITS[key.orgPlan] || PLAN_LIMITS.free;
  const dailyUsageKey = `usage:daily:${apiKeyId}:${todayStr}`;
  
  // Atomically increment daily usage
  const dailyCount = await redis.incr(dailyUsageKey);
  if (dailyCount === 1) {
    // Set expiry to 48 hours to clean up old daily keys
    await redis.expire(dailyUsageKey, 172800);
  }
  
  if (key.orgPlan === 'free' && dailyCount > planInfo.dailyQuota) {
    // Increment limited counter for dashboard logs
    await redis.incr(`usage:limited:${apiKeyId}`);
    return {
      allowed: false,
      statusCode: 429,
      message: 'Daily request quota exceeded. Upgrade to Pro for unlimited request scaling.',
      limit: planInfo.slidingLimit,
      remaining: 0,
      reset: Math.ceil((new Date().setHours(24, 0, 0, 0) - now) / 1000), // Seconds until midnight
      isReadOnly,
    };
  }
  
  // 4. Rate Limiting (Sliding Window & Token Bucket)
  // Plan limit overrides custom key limit if plan is stricter (minimum of the two)
  const slidingLimit = Math.min(key.rateLimitOverride ?? Infinity, planInfo.slidingLimit);
  
  // Token Bucket burst configuration (allow burst up to 1.5x of rate limit, filling at standard rate)
  const burstCapacity = Math.floor(slidingLimit * 1.5);
  const fillRate = slidingLimit / 60; // tokens per second
  
  const slidingKey = `rate:sliding:${apiKeyId}`;
  const tokenKey = `rate:token:${apiKeyId}`;
  
  const requestId = crypto.randomUUID();
  const nowSec = Math.floor(now / 1000);
  
  // Execute Redis Lua Scripts in Parallel
  const [slidingWindowRes, tokenBucketRes] = await Promise.all([
    redis.runSlidingWindow(slidingKey, now.toString(), '60000', slidingLimit.toString(), requestId),
    redis.runTokenBucket(tokenKey, nowSec.toString(), burstCapacity.toString(), fillRate.toString(), '1')
  ]);
  
  const [slidingAllowed, slidingRemaining] = slidingWindowRes;
  const [tokenAllowed, tokenRemaining] = tokenBucketRes;
  
  const secondsRemainingInMinute = 60 - (nowSec % 60);
  
  if (slidingAllowed === 1 && tokenAllowed === 1) {
    // SUCCESS path
    // Increment success counter for background job aggregation
    await redis.incr(`usage:counter:${apiKeyId}`);
    return {
      allowed: true,
      statusCode: 200,
      message: 'OK',
      limit: slidingLimit,
      remaining: Math.min(slidingRemaining, tokenRemaining),
      reset: secondsRemainingInMinute,
      isReadOnly,
    };
  } else {
    // RATE LIMITED path
    // Increment limited counter
    await redis.incr(`usage:limited:${apiKeyId}`);
    return {
      allowed: false,
      statusCode: 429,
      message: 'Rate limit exceeded. Too many requests.',
      limit: slidingLimit,
      remaining: 0,
      reset: secondsRemainingInMinute,
      isReadOnly,
    };
  }
}
