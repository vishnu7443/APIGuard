import { Queue, QueueOptions } from 'bullmq';
import { getRedisClient } from '@/lib/redis';

const connection = getRedisClient();

const defaultQueueOptions: QueueOptions = {
  connection: connection as any,
  defaultJobOptions: {
    attempts: 3, // Retry up to 3 times
    backoff: {
      type: 'exponential',
      delay: 5000, // Wait 5s, then 10s, then 20s
    },
    removeOnComplete: true, // Auto clean completed jobs
    removeOnFail: false, // Keep failed jobs in Redis for inspection/DLQ
  },
};

// 1. Queue for Aggregating Redis Counters to PostgreSQL
export const usageAggregationQueue = new Queue('usage-aggregation', defaultQueueOptions);

// 2. Queue for Sending Emails Asynchronously (key events, 80% usage alerts)
export const emailQueue = new Queue('email-notifications', defaultQueueOptions);

// 3. Queue for Reporting Metered Usage to Stripe hourly
export const stripeReportingQueue = new Queue('stripe-reporting', defaultQueueOptions);

/**
 * Initializes cron jobs (repeatable jobs) in BullMQ.
 */
export async function setupRepeatableJobs() {
  // Add 5-minute usage aggregation cron job
  await usageAggregationQueue.add(
    'aggregate-usage-job',
    {},
    {
      repeat: {
        pattern: '*/5 * * * *', // Every 5 minutes
      },
      jobId: 'usage-agg-cron', // Unique ID to prevent duplicates
    }
  );

  // Add hourly Stripe reporting cron job
  await stripeReportingQueue.add(
    'report-stripe-usage-job',
    {},
    {
      repeat: {
        pattern: '0 * * * *', // Hourly
      },
      jobId: 'stripe-report-cron',
    }
  );

  console.log('BullMQ Repeatable Cron Jobs registered successfully.');
}
