import { sendUsageWarningEmail, sendKeyCreatedEmail, sendKeyRevokedEmail } from '@/lib/resend';

export async function processEmailNotification(jobName: string, data: any) {
  console.log(`Processing email notification job: ${jobName}`);
  const { email } = data;

  if (!email) {
    throw new Error('Email address is missing in job parameters.');
  }

  switch (jobName) {
    case 'send-usage-alert': {
      const { orgName, currentUsage, limit } = data;
      await sendUsageWarningEmail(email, orgName, currentUsage, limit);
      break;
    }
    case 'send-key-created': {
      const { keyName, prefix } = data;
      await sendKeyCreatedEmail(email, keyName, prefix);
      break;
    }
    case 'send-key-revoked': {
      const { keyName, prefix } = data;
      await sendKeyRevokedEmail(email, keyName, prefix);
      break;
    }
    default:
      console.warn(`Unknown email job type received: ${jobName}`);
      break;
  }
}
