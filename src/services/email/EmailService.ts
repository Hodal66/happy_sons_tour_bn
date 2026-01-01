import nodemailer from 'nodemailer';
import * as Brevo from '@getbrevo/brevo';
import { EmailTemplate } from './EmailTemplate';
import { emailConfig, validateEmailConfig } from '../../config/email';

export interface EmailOptions {
  to: string | string[];
  subject: string;
  template?: string;
  context?: Record<string, any>;
  html?: string;
  text?: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter<any> | null = null;
  private brevoApiInstance: Brevo.TransactionalEmailsApi | null = null;
  private emailTemplate: EmailTemplate;
  private isProduction: boolean;

  constructor() {
    this.emailTemplate = new EmailTemplate();
    this.isProduction = process.env.NODE_ENV === 'production';

    const isValidConfig = validateEmailConfig();

    if (isValidConfig) {
      // 1. Try Initialize Brevo
      if (emailConfig.brevo.apiKey) {
        this.initializeBrevo();
      }

      // 2. Initialize SMTP (as backup or primary if Brevo missing)
      // Only init SMTP if we have SMTP config.
      if (emailConfig.auth.user && emailConfig.auth.pass) {
          this.initializeTransporter();
      }
    } else {
      console.warn('📧 Email service running in simulation mode (invalid config)');
    }
  }

  private initializeBrevo(): void {
    try {
      this.brevoApiInstance = new Brevo.TransactionalEmailsApi();
      // Configure API key
      this.brevoApiInstance.setApiKey(
        Brevo.TransactionalEmailsApiApiKeys.apiKey,
        emailConfig.brevo.apiKey
      );
      console.log('✅ Brevo email service initialized');
      console.log(`   Sender: ${emailConfig.brevo.senderName} <${emailConfig.brevo.senderEmail}>`);
    } catch (error: any) {
      console.error('❌ Failed to initialize Brevo:', error.message);
      this.brevoApiInstance = null;
    }
  }

  private initializeTransporter(): void {
    try {
      const transportOptions: any = {
        host: emailConfig.host,
        port: emailConfig.port,
        secure: emailConfig.secure,
        auth: emailConfig.auth.user && emailConfig.auth.pass ? emailConfig.auth : undefined,
      };

      // For Gmail, add TLS configuration
      if (emailConfig.host === 'smtp.gmail.com') {
        transportOptions.tls = {
          rejectUnauthorized: false,
        };
      }

      this.transporter = nodemailer.createTransport(transportOptions);

      // Verify connection asynchronously
      this.transporter.verify((error) => {
        if (error) {
          console.error('❌ Email transporter verification failed:', error.message);
          this.transporter = null;
        } else {
          console.log('✅ Email transporter (SMTP) is ready');
        }
      });
    } catch (error: any) {
      console.error('❌ Failed to initialize email transporter:', error.message);
      this.transporter = null;
    }
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      const { to, subject, template, context = {}, html, text } = options;

      if (!to || (Array.isArray(to) && to.length === 0)) {
        console.error('❌ No recipient specified for email');
        return false;
      }

      let emailHtml = html;
      if (template) {
        emailHtml = await this.emailTemplate.render(template, {
          ...context,
          subject,
        });
      }
      
      const plainText = text || this.stripHtml(emailHtml || '');

      // --- STRATEGY 1: Use Brevo if available ---
      if (this.brevoApiInstance) {
          try {
              const sendSmtpEmail = new Brevo.SendSmtpEmail();
              sendSmtpEmail.subject = subject;
              sendSmtpEmail.sender = { 
                  name: emailConfig.brevo.senderName, 
                  email: emailConfig.brevo.senderEmail 
              };
              
              const recipients = Array.isArray(to) ? to : [to];
              sendSmtpEmail.to = recipients.map(email => ({ email }));
              
              sendSmtpEmail.htmlContent = emailHtml || ' ';
              sendSmtpEmail.textContent = plainText;

              await this.brevoApiInstance.sendTransacEmail(sendSmtpEmail);
              console.log(`📧 [Brevo] Email sent successfully to: ${recipients.join(', ')}`);
              return true;
          } catch (error: any) {
              console.error('❌ [Brevo] Sending failed:', error.body || error.message);
              console.log('⚠️ Falling back to SMTP/Simulation...');
              // Fall through to SMTP
          }
      }

      // --- STRATEGY 2: Use Nodemailer (SMTP) ---
      if (this.transporter) {
        const mailOptions: nodemailer.SendMailOptions = {
            from: emailConfig.from,
            to: Array.isArray(to) ? to.join(', ') : to,
            subject,
            text: plainText,
            html: emailHtml,
        };
        const info = await this.transporter.sendMail(mailOptions);
        console.log(`📧 [SMTP] Email sent successfully: ${info.messageId}`);
        return true;
      }

      // --- STRATEGY 3: Simulation (Development) ---
      const recipientList = Array.isArray(to) ? to.join(', ') : to;
      await this.simulateEmail({
          from: emailConfig.from,
          to: recipientList,
          subject,
          text: plainText,
          html: emailHtml
      });
      return true;

    } catch (error) {
      console.error('❌ Email sending failed entirely:', error);
      return false;
    }
  }

  private async simulateEmail(options: nodemailer.SendMailOptions): Promise<void> {
    const timestamp = new Date().toLocaleTimeString();

    console.log('\n📧 ===== EMAIL SIMULATION =====');
    console.log(`🕒 ${timestamp}`);
    console.log('From:', options.from);
    console.log('To:', options.to);
    console.log('Subject:', options.subject);

    if (options.text && typeof options.text === 'string') {
      console.log('\n📝 Text Preview:');
      console.log(options.text.substring(0, 200));
    }

    if (options.html && typeof options.html === 'string') {
      console.log('\n🎨 HTML Preview (first 300 chars):');
      const plain = this.stripHtml(options.html);
      console.log(plain.substring(0, 300) + (plain.length > 300 ? '...' : ''));
    }

    console.log('==============================\n');
  }

  private stripHtml(html: string = ''): string {
    if (typeof html !== 'string') return '';
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async sendRequestNotification(to: string, requestData: any): Promise<boolean> {
    const requestType = requestData?.type || 'Booking Request';
    const itemName = requestData?.carName || 
                     requestData?.hotelName || 
                     requestData?.tourTitle || 
                     requestData?.tourName ||
                     requestData?.propertyTitle ||
                     requestData?.propertyName ||
                     requestData?.transferType ||
                     'Booking';
    
    return this.sendEmail({
      to,
      subject: `📋 New ${requestType}: ${itemName}`,
      template: 'request-notification',
      context: {
        ...requestData,
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        baseUrl: process.env.BASE_URL || 'http://localhost:3300',
        currentYear: new Date().getFullYear(),
      },
    });
  }

  async sendConfirmation(to: string, requestData: any): Promise<boolean> {
    const requestType = requestData?.type || 'Request';
    
    return this.sendEmail({
      to,
      subject: `✅ ${requestType} Confirmation - HappySonsTour`,
      template: 'request-confirmation',
      context: {
        ...requestData,
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        currentYear: new Date().getFullYear(),
      },
    });
  }

  async sendStatusUpdate(to: string, requestData: any): Promise<boolean> {
    const requestType = requestData?.type || 'Request';
    const requestNumber = requestData?.requestNumber || '';
    
    return this.sendEmail({
      to,
      subject: `🔄 ${requestType} Status Update${requestNumber ? `: ${requestNumber}` : ''}`,
      template: 'status-update',
      context: {
        ...requestData,
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        currentYear: new Date().getFullYear(),
      },
    });
  }
}

export const emailService = new EmailService();
