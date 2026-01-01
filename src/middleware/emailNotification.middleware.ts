import { Context } from './auth';
import { notificationService, NotificationData } from '../services/email/NotificationService';

/**
 * Send email notification for new requests
 */
export async function sendEmailNotification(
  context: Context,
  requestType: string,
  requestId: string,
  details: Record<string, any>
): Promise<void> {
  try {
    // Check if email notifications are enabled
    if (!areEmailNotificationsEnabled()) {
      return;
    }

    // Extract user info from context or use guest info from details
    const userEmail = context.user?.email || details.customerEmail || details.email;
    const userName = context.user?.firstName || 
                     context.user?.name || 
                     details.customerName || 
                     details.fullName ||
                     (userEmail ? userEmail.split('@')[0] : 'Customer');

    if (!userEmail) {
      console.warn('⚠️ No email address found for notification. Skipping email.');
      return;
    }

    // Prepare notification data
    const notificationData: NotificationData = {
      type: 'request_created',
      userEmail: userEmail,
      userName: userName,
      requestId,
      requestType: requestType as any,
      details: {
        ...details,
        customerEmail: userEmail,
        customerName: userName,
        customerPhone: details.customerPhone || details.phone || details.customerInfo?.phone || '',
      },
    };

    // Send notifications in background
    notificationService.sendRequestNotifications(notificationData)
      .catch(error => {
        console.error('Background notification error:', error.message);
      });
      
  } catch (error: any) {
    console.error('❌ Error in email notification middleware:', error.message || error);
    // Don't throw - email failure shouldn't break the request
  }
}

/**
 * Send status update notification
 */
export async function sendStatusUpdateNotification(
  userEmail: string,
  userName: string,
  requestId: string,
  requestType: string,
  oldStatus: string,
  newStatus: string,
  notes?: string
): Promise<void> {
  try {
    // Send status update in background
    notificationService.sendStatusUpdateNotification(
      userEmail,
      userName,
      requestId,
      requestType,
      oldStatus,
      newStatus,
      notes
    ).catch(error => {
      console.error('Background status update error:', error.message);
    });
    
  } catch (error) {
    console.error('❌ Error in status update middleware:', error);
  }
}

/**
 * Check if email notifications are enabled
 */
export function areEmailNotificationsEnabled(): boolean {
  const enabled = process.env.ENABLE_EMAIL_NOTIFICATIONS !== 'false';
  if (!enabled) {
    console.log('📧 Email notifications are disabled (ENABLE_EMAIL_NOTIFICATIONS=false)');
  }
  return enabled;
}