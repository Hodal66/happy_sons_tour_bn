export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: string;
  adminEmails: string[];
  brevo: {
    apiKey: string;
    senderName: string;
    senderEmail: string;
  };
}

export const emailConfig: EmailConfig = {
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
  },
  from: process.env.EMAIL_FROM || (process.env.EMAIL_USER ? `"HappySonsTour" <${process.env.EMAIL_USER}>` : '"HappySonsTour" <noreply@happysonstour.com>'),
  adminEmails: process.env.ADMIN_EMAILS?.split(',').map(email => email.trim()).filter(email => email.length > 0) || [],
  brevo: {
    apiKey: process.env.BREVO_API_KEY || '',
    senderName: process.env.BREVO_SENDER_NAME || 'HappySonsTour',
    senderEmail: process.env.BREVO_SENDER_EMAIL || process.env.EMAIL_FROM || 'noreply@travelservices.com',
  },
};

export function validateEmailConfig(): boolean {
  // Check if email notifications are disabled
  if (process.env.ENABLE_EMAIL_NOTIFICATIONS === 'false') {
    console.log('📧 Email notifications are disabled (ENABLE_EMAIL_NOTIFICATIONS=false)');
    return false;
  }

  // Check if Brevo is configured
  if (process.env.BREVO_API_KEY) {
    console.log('📧 Brevo email service is configured');
    return true;
  }

  const required = ['EMAIL_USER', 'EMAIL_PASS'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.warn(`⚠️ Missing email configuration: ${missing.join(', ')}`);
    
    if (process.env.NODE_ENV === 'production') {
      console.error('❌ Email configuration is required in production');
      return false;
    }
    
    console.log('📧 Email sending will be simulated in development mode');
    return false;
  }
  
  // Validate Gmail-specific settings
  if (emailConfig.host === 'smtp.gmail.com') {
    if (emailConfig.port !== 587 && emailConfig.port !== 465) {
      console.warn(`⚠️ Gmail typically uses port 587 (TLS) or 465 (SSL). Current port: ${emailConfig.port}`);
    }
    if (emailConfig.secure && emailConfig.port === 587) {
      console.warn('⚠️ Gmail port 587 should use secure: false (STARTTLS)');
    }
    if (!emailConfig.secure && emailConfig.port === 465) {
      console.warn('⚠️ Gmail port 465 should use secure: true (SSL)');
    }
  }
  
  return true;
}