/**
 * Sliding Window rate limiter Lua script.
 * KEYS[1]: Redis key for sliding window (e.g., rate:sliding:key_id)
 * ARGV[1]: Current timestamp in milliseconds
 * ARGV[2]: Window size in milliseconds (e.g., 60000 for 1 minute)
 * ARGV[3]: Maximum request limit in this window
 * ARGV[4]: Unique request ID (UUID or random string)
 * Returns: { allowed (0 or 1), remaining_limit }
 */
export const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local request_id = ARGV[4]

local clear_before = now - window

-- Remove expired logs from sorted set
redis.call('ZREMRANGEBYSCORE', key, 0, clear_before)

-- Count logs currently in the window
local current_requests = redis.call('ZCARD', key)

if current_requests < limit then
  -- Add new request with timestamp as score and request_id as value
  redis.call('ZADD', key, now, request_id)
  -- Set expiration to window size to clean up empty keys
  redis.call('PEXPIRE', key, window)
  return {1, limit - current_requests - 1}
else
  return {0, 0}
end
`;

/**
 * Token Bucket rate limiter Lua script.
 * KEYS[1]: Redis hash key for token bucket (e.g., rate:bucket:key_id)
 * ARGV[1]: Current timestamp in seconds
 * ARGV[2]: Bucket capacity (burst allowance)
 * ARGV[3]: Token fill rate (tokens per second)
 * ARGV[4]: Cost of request (default 1)
 * Returns: { allowed (0 or 1), current_tokens }
 */
export const TOKEN_BUCKET_LUA = `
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
  -- Calculate tokens accumulated since last request
  local elapsed = now - last_updated
  if elapsed > 0 then
    tokens = math.min(capacity, tokens + (elapsed * fill_rate))
  end
end

if tokens >= cost then
  tokens = tokens - cost
  redis.call('HMSET', key, 'tokens', tokens, 'last_updated', now)
  redis.call('EXPIRE', key, 3600) -- Expire key if unused for 1 hour
  return {1, math.floor(tokens)}
else
  redis.call('HMSET', key, 'tokens', tokens, 'last_updated', now)
  redis.call('EXPIRE', key, 3600)
  return {0, 0}
end
`;
