import { Router, Request, Response } from 'express';
import { EmailService } from '../emailService';
import { ResendEmailService } from '../lib/resendEmailService';

const router = Router();

// Set admin email (can be configured via environment variable)
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@company.com').trim();
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8000';

// Create email service instances
const emailService = new EmailService(API_BASE_URL, ADMIN_EMAIL);
const resendEmailService = new ResendEmailService(API_BASE_URL, ADMIN_EMAIL);

// POST /api/notifications/check-expiring-licenses
// Check for expiring licenses and send email notifications (using ReplitMail)
router.post('/check-expiring-licenses', async (req: Request, res: Response) => {
  try {
    console.log('📧 Manual email notification check triggered (ReplitMail)');
    
    const result = await emailService.checkAndSendNotifications();
    
    res.json({
      success: result.success,
      message: result.message,
      emailsSent: result.emailsSent,
      errors: result.errors,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Email notification check failed:', error);
    
    res.status(500).json({
      success: false,
      error: 'Failed to check and send email notifications',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/notifications/test-email
// Test email functionality (for debugging)
router.get('/test-email', async (req: Request, res: Response) => {
  try {
    const testEmail = (req.query.email as string) || ADMIN_EMAIL;
    
    if (!testEmail) {
      return res.status(400).json({
        success: false,
        error: 'No email address provided',
        hint: 'Add ?email=your@email.com to the URL'
      });
    }

    // Check auth tokens
    const replIdentity = process.env.REPL_IDENTITY;
    const webReplRenewal = process.env.WEB_REPL_RENEWAL;
    const authAvailable = !!(replIdentity || webReplRenewal);

    console.log('🔍 Email Test Diagnostics:');
    console.log('  - Target email:', testEmail);
    console.log('  - REPL_IDENTITY:', replIdentity ? 'Available' : 'Not set');
    console.log('  - WEB_REPL_RENEWAL:', webReplRenewal ? 'Available' : 'Not set');
    console.log('  - Auth token available:', authAvailable);

    if (!authAvailable) {
      return res.status(500).json({
        success: false,
        error: 'No Replit authentication token found',
        message: 'REPL_IDENTITY and WEB_REPL_RENEWAL are both missing. Email sending requires Replit environment authentication.',
        diagnostics: {
          REPL_IDENTITY: !!replIdentity,
          WEB_REPL_RENEWAL: !!webReplRenewal,
          environment: process.env.NODE_ENV || 'development'
        }
      });
    }

    const { sendEmail } = await import('../../src/utils/replitmail');
    
    const result = await sendEmail({
      to: testEmail,
      subject: '🧪 Test Email from License Management System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #4f46e5;">✅ Email Test Successful!</h2>
          <p>This is a test email from your License Management System.</p>
          <p>If you received this, email notifications are working correctly!</p>
          <hr style="border: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="color: #6b7280; font-size: 14px;">
            Sent at: ${new Date().toISOString()}<br />
            Environment: ${process.env.NODE_ENV || 'development'}
          </p>
        </div>
      `,
      text: `✅ Email Test Successful!\n\nThis is a test email from your License Management System.\nIf you received this, email notifications are working correctly!\n\nSent at: ${new Date().toISOString()}\nEnvironment: ${process.env.NODE_ENV || 'development'}`
    });

    console.log('✅ Test email sent successfully:', {
      accepted: result.accepted,
      rejected: result.rejected,
      messageId: result.messageId
    });

    res.json({
      success: true,
      message: 'Test email sent successfully! Check your inbox.',
      details: {
        accepted: result.accepted,
        rejected: result.rejected || [],
        pending: result.pending || [],
        messageId: result.messageId,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('❌ Test email failed:', error);
    
    res.status(500).json({
      success: false,
      error: 'Failed to send test email',
      message: error instanceof Error ? error.message : 'Unknown error',
      hint: 'Check server logs for more details'
    });
  }
});

// GET /api/notifications/test-resend
// Test Resend email delivery (proper authenticated sender)
router.get('/test-resend', async (req: Request, res: Response) => {
  try {
    const testEmail = (req.query.email as string) || ADMIN_EMAIL;
    
    if (!testEmail) {
      return res.status(400).json({
        success: false,
        error: 'No email address provided',
        hint: 'Add ?email=your@email.com to the URL'
      });
    }

    console.log('🔍 Resend Email Test:');
    console.log('  - Target email:', testEmail);

    const { getUncachableResendClient } = await import('../lib/resendClient');
    const { client, fromEmail } = await getUncachableResendClient();
    
    console.log('  - Sending from:', fromEmail);

    const result = await client.emails.send({
      from: fromEmail || 'CybaemTech License System <onboarding@resend.dev>',
      to: [testEmail],
      subject: '✅ Resend Test Email - License Management System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #10b981;">✅ Resend Email Working!</h2>
          <p>This email was sent using <strong>Resend</strong> - a professional email delivery service.</p>
          <p><strong>Why Resend?</strong> Resend provides authenticated email delivery that ensures your emails reach all domains including cybaemtech.com</p>
          <hr style="border: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="color: #6b7280; font-size: 14px;">
            <strong>Delivery Details:</strong><br />
            Sent from: ${fromEmail || 'onboarding@resend.dev'}<br />
            Sent at: ${new Date().toISOString()}<br />
            Service: Resend (Authenticated)
          </p>
        </div>
      `,
      text: `✅ Resend Email Working!\n\nThis email was sent using Resend - a professional email delivery service.\n\nWhy Resend? Resend provides authenticated email delivery that ensures your emails reach all domains including cybaemtech.com\n\nSent from: ${fromEmail || 'onboarding@resend.dev'}\nSent at: ${new Date().toISOString()}\nService: Resend (Authenticated)`,
      replyTo: 'Accounts@cybaemtech.com'
    });

    if (result.error) {
      console.error('❌ Resend error:', result.error);
      return res.status(500).json({
        success: false,
        error: 'Resend API error',
        message: result.error.message,
        hint: 'Check Resend dashboard for more details'
      });
    }

    console.log('✅ Resend test email sent successfully. ID:', result.data?.id);

    res.json({
      success: true,
      message: 'Resend test email sent successfully! Check your inbox (including spam folder).',
      details: {
        emailId: result.data?.id,
        from: fromEmail || 'onboarding@resend.dev',
        to: testEmail,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('❌ Resend test failed:', error);
    
    res.status(500).json({
      success: false,
      error: 'Failed to send Resend test email',
      message: error instanceof Error ? error.message : 'Unknown error',
      hint: 'Make sure Resend connection is properly configured'
    });
  }
});

export default router;
