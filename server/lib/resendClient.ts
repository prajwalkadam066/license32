import { Resend } from 'resend';

async function getCredentials() {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey) {
    throw new Error('RESEND_API_KEY not found in environment variables');
  }

  if (!fromEmail) {
    throw new Error('RESEND_FROM_EMAIL not found in environment variables');
  }

  return { apiKey, fromEmail };
}

export async function getUncachableResendClient() {
  const credentials = await getCredentials();
  return {
    client: new Resend(credentials.apiKey),
    fromEmail: credentials.fromEmail
  };
}
