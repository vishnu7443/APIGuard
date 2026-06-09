import './env';

import { Worker } from 'bullmq';
import { getRedisClient } from '@/lib/redis';
import { processUsageAggregation } from './processors/usage-aggregator';
import { processEmailNotification } from './processors/email-sender';
import { processStripeReporting } from './processors/stripe-reporter';
import { setupRepeatableJobs } from './queues';

const connection = getRedisClient();

/**
 * Sends a notification to Slack when a BullMQ job permanently fails (enters DLQ).
 */
async function sendSlackDLQAlert(jobId: string | undefined, queueName: string, errorMsg: string) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn('SLACK_WEBHOOK_URL is not set. Slack DLQ alert skipped.');
    return;
  }

  const payload = {
    text: `🚨 *BullMQ Job Failed (DLQ)* 🚨\n` +
          `*Queue:* \`${queueName}\`\n` +
          `*Job ID:* \`${jobId || 'unknown'}\`\n` +
          `*Error:* \`${errorMsg}\`\n` +
          `*Time:* _${new Date().toISOString()}_`,
  };

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      console.error(`Slack webhook responded with status ${response.status}`);
    } else {
      console.log(`Successfully dispatched DLQ alert to Slack for job ${jobId}`);
    }
  } catch (err) {
    console.error('Failed to dispatch Slack DLQ alert:', err);
  }
}

// 1. Worker for Usage Aggregation (processes the 5-min cron)
const usageWorker = new Worker(
  'usage-aggregation',
  async (job) => {
    if (job.name === 'aggregate-usage-job') {
      await processUsageAggregation();
    }
  },
  { connection: connection as any }
);

// 2. Worker for Email Notifications (processes async email sending tasks)
const emailWorker = new Worker(
  'email-notifications',
  async (job) => {
    await processEmailNotification(job.name, job.data);
  },
  { connection: connection as any }
);

// 3. Worker for Stripe Metering Reports (processes the hourly cron)
const stripeWorker = new Worker(
  'stripe-reporting',
  async (job) => {
    if (job.name === 'report-stripe-usage-job') {
      await processStripeReporting();
    }
  },
  { connection: connection as any }
);

// Register DLQ failure listeners on all workers
const workerBindings = [
  { worker: usageWorker, name: 'usage-aggregation' },
  { worker: emailWorker, name: 'email-notifications' },
  { worker: stripeWorker, name: 'stripe-reporting' },
];

for (const { worker, name } of workerBindings) {
  worker.on('failed', async (job, err) => {
    // Check if the job has exhausted all retry attempts
    if (job && job.attemptsMade >= (job.opts.attempts || 3)) {
      console.error(`Job ${job.id} in queue "${name}" failed permanently after ${job.attemptsMade} attempts. Sending to DLQ.`);
      await sendSlackDLQAlert(job.id, name, err.message);
    } else {
      console.warn(`Job ${job?.id} in queue "${name}" failed: "${err.message}". Retrying...`);
    }
  });

  worker.on('error', (err) => {
    console.error(`BullMQ worker encountered connection or system error on queue "${name}":`, err);
  });
}

// Register cron patterns and activate daemon
async function startDaemon() {
  console.log('Initializing BullMQ Background Worker Daemon...');
  await setupRepeatableJobs();
  console.log('Background Worker Daemon is active and listening for queue tasks.');
}

startDaemon().catch((err) => {
  console.error('Fatal: Failed to start background worker daemon:', err);
});
