// src/services/NotificationService.ts
import { Notification, NotificationType } from '../models/Notification.model';

export class NotificationService {
  /**
   * Create a notification for a user or admin
   */
  static async create({
    userId,
    title,
    message,
    type = NotificationType.INFO,
    link,
    service
  }: {
    userId: string;
    title: string;
    message: string;
    type?: NotificationType;
    link?: string;
    service?: string;
  }) {
    try {
      const notification = new Notification({
        userId,
        title,
        message,
        type,
        link,
        service,
        isRead: false
      });

      await notification.save();
      console.log(`🔔 Notification created for ${userId}: ${title}`);
      return notification;
    } catch (error) {
      console.error('❌ Error creating notification:', error);
      return null;
    }
  }

  /**
   * Create a notification for all administrators
   */
  static async notifyAdmins({
    title,
    message,
    type = NotificationType.INFO,
    link,
    service
  }: {
    title: string;
    message: string;
    type?: NotificationType;
    link?: string;
    service?: string;
  }) {
    // For now, we use a global 'admin' userId that all admins can see
    return this.create({
      userId: 'admin',
      title,
      message,
      type,
      link,
      service
    });
  }
}
