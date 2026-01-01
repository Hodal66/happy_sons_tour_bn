import { emailService } from './EmailService';
import { emailConfig } from '../../config/email';

export interface NotificationData {
  type: 'request_created' | 'status_changed';
  userEmail: string;
  userName: string;
  requestId: string;
  requestType: string;
  details: Record<string, any>;
}

export class NotificationService {
  private adminEmails: string[];

  constructor() {
    this.adminEmails = emailConfig.adminEmails;
    
    if (this.adminEmails.length === 0) {
      console.warn('⚠️ No admin emails configured. Admin notifications will not be sent.');
    }
  }

  /**
   * Send notifications for new request
   */
  async sendRequestNotifications(data: NotificationData): Promise<void> {
    try {
      const { userEmail, userName, requestId, requestType, details } = data;
      
      console.log(`📧 Processing notifications for ${requestType} request: ${requestId}`);

      // Send confirmation to user
      await this.sendUserConfirmation(data);
      
      // Send notification to all admins
      await this.sendAdminNotifications(data);
      
      console.log(`✅ All notifications sent for request: ${requestId}`);
    } catch (error) {
      console.error('❌ Failed to send notifications:', error);
    }
  }

  /**
   * Send confirmation email to the user who made the request
   */
  private async sendUserConfirmation(data: NotificationData): Promise<void> {
    const { userEmail, userName, requestId, requestType, details } = data;
    
    try {
      await emailService.sendConfirmation(userEmail, {
        userName,
        type: this.formatRequestType(requestType),
        requestId: requestId,
        requestNumber: details.requestNumber,
        status: 'Received',
        submittedAt: new Date().toLocaleString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        ...details,
      });
      
      console.log(`📧 Confirmation email sent to user: ${userEmail}`);
    } catch (error) {
      console.error(`❌ Failed to send confirmation to user ${userEmail}:`, error);
    }
  }

  /**
   * Send notifications to all admin emails
   */
  private async sendAdminNotifications(data: NotificationData): Promise<void> {
    if (this.adminEmails.length === 0) return;

    const { userEmail, userName, requestId, requestType, details } = data;
    
    const adminPromises = this.adminEmails.map(async (adminEmail) => {
      try {
        await emailService.sendRequestNotification(adminEmail, {
          type: this.formatRequestType(requestType),
          userName,
          userEmail,
          requestId: requestId,
          requestNumber: details.requestNumber,
          submittedAt: new Date().toLocaleString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
          notes: details.notes || details.message || 'No additional notes',
          ...details,
        });
        
        console.log(`📧 Notification sent to admin: ${adminEmail}`);
      } catch (error) {
        console.error(`❌ Failed to send notification to admin ${adminEmail}:`, error);
      }
    });

    await Promise.allSettled(adminPromises);
  }

  /**
   * Send status update notification
   */
  async sendStatusUpdateNotification(
    userEmail: string,
    userName: string,
    requestId: string,
    requestType: string,
    oldStatus: string,
    newStatus: string,
    notes?: string
  ): Promise<void> {
    try {
      await emailService.sendStatusUpdate(userEmail, {
        userName,
        type: this.formatRequestType(requestType),
        requestId,
        oldStatus: this.formatStatus(oldStatus),
        newStatus: this.formatStatus(newStatus),
        submittedAt: new Date().toLocaleString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        notes: notes || 'No additional information',
      });
      
      console.log(`📧 Status update sent to ${userEmail} for request ${requestId}`);
    } catch (error) {
      console.error(`❌ Failed to send status update to ${userEmail}:`, error);
    }
  }

  /**
   * Format request type for display
   */
  private formatRequestType(type: string): string {
    const typeMap: Record<string, string> = {
      'car': 'Car Rental',
      'hotel': 'Hotel Booking',
      'tour': 'Tour Package',
      'transfer': 'Transfer Service',
      'property': 'Property Booking'
    };
    
    return typeMap[type.toLowerCase()] || type.charAt(0).toUpperCase() + type.slice(1);
  }

  /**
   * Format status for display
   */
  private formatStatus(status: string): string {
    const statusMap: Record<string, string> = {
      'pending': '⏳ Pending Review',
      'approved': '✅ Approved',
      'rejected': '❌ Rejected',
      'cancelled': '🚫 Cancelled',
      'completed': '🏁 Completed'
    };
    
    return statusMap[status.toLowerCase()] || status.charAt(0).toUpperCase() + status.slice(1);
  }
}

// Export singleton instance
export const notificationService = new NotificationService();