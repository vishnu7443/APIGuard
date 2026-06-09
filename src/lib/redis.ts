import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL;

let redisInstance: Redis | null = null;

export function getRedisClient(): Redis {
  if (redisInstance) {
    return redisInstance;
  }

  if (!redisUrl) {
    throw new Error('REDIS_URL is not defined in environment variables.');
  }

  // Create ioredis instance with settings compatible with BullMQ
  redisInstance = new Redis(redisUrl, {
    maxRetriesPerRequest: null, // BullMQ expects this to be null
    enableReadyCheck: false,
  });

  redisInstance.on('error', (err) => {
    console.error('Redis Client Error:', err);
  });

  return redisInstance;
}
