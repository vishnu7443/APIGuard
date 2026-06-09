import { Resend } from 'resend';

const resendApiKey = process.env.RESEND_API_KEY;
const senderEmail = process.env.SYSTEM_SENDER_EMAIL || 'notifications@apiguard.com';

if (!resendApiKey && process.env.NODE_ENV !== 'production') {
  console.warn('Warning: RESEND_API_KEY is not defined in environment variables.');
}

export const resend = new Resend(resendApiKey || 're_mock_key');

/**
 * Sends a notification when a new API key is created.
 */
export async function sendKeyCreatedEmail(toEmail: string, keyName: string, prefix: string) {
  try {
    await resend.emails.send({
      from: senderEmail,
      to: toEmail,
      subject: 'New API Key Created - API Guard',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
          <h2 style="color: #4f46e5;">New API Key Created</h2>
          <p>Hello,</p>
          <p>A new API key has been generated in your API Guard account.</p>
          <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Key Name:</strong> ${keyName}</p>
            <p style="margin: 5px 0;"><strong>Key Prefix:</strong> <code>${prefix}</code></p>
          </div>
          <p style="color: #6b7280; font-size: 14px;">If you did not perform this action, please contact support immediately to secure your account.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #9ca3af;">API Guard Inc., 100 Pine St, San Francisco, CA</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('Failed to send key created email:', error);
  }
}

/**
 * Sends a notification when an API key is revoked.
 */
export async function sendKeyRevokedEmail(toEmail: string, keyName: string, prefix: string) {
  try {
    await resend.emails.send({
      from: senderEmail,
      to: toEmail,
      subject: 'API Key Revoked - API Guard',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
          <h2 style="color: #ef4444;">API Key Revoked</h2>
          <p>Hello,</p>
          <p>The following API key in your API Guard account has been successfully revoked and deactivated:</p>
          <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Key Name:</strong> ${keyName}</p>
            <p style="margin: 5px 0;"><strong>Key Prefix:</strong> <code>${prefix}</code></p>
          </div>
          <p>This key will no longer authorize requests to your endpoints.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #9ca3af;">API Guard Inc., 100 Pine St, San Francisco, CA</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('Failed to send key revoked email:', error);
  }
}

/**
 * Sends a warning when an organization exceeds 80% of its daily usage limits.
 */
export async function sendUsageWarningEmail(toEmail: string, orgName: string, currentUsage: number, limit: number) {
  try {
    const percentage = Math.round((currentUsage / limit) * 100);
    await resend.emails.send({
      from: senderEmail,
      to: toEmail,
      subject: `Warning: ${percentage}% Quota Limit Reached - API Guard`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
          <h2 style="color: #f59e0b;">Quota Limit Warning</h2>
          <p>Hello,</p>
          <p>Your organization <strong>${orgName}</strong> has reached <strong>${percentage}%</strong> of its daily API request quota.</p>
          <div style="background-color: #fffbeb; border: 1px solid #fde68a; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Current Usage:</strong> ${currentUsage.toLocaleString()} requests</p>
            <p style="margin: 5px 0;"><strong>Daily Limit:</strong> ${limit.toLocaleString()} requests</p>
          </div>
          <p>To avoid disruptions to your service, we recommend upgrading your plan on the API Guard dashboard.</p>
          <a href="#" style="display: inline-block; background-color: #4f46e5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; margin-top: 10px;">Upgrade Plan</a>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #9ca3af;">API Guard Inc., 100 Pine St, San Francisco, CA</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('Failed to send usage warning email:', error);
  }
}
