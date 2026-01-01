// src/resolvers/Notification.resolvers.ts
import { Notification } from '../models/Notification.model';
import { AuthenticationError } from '../rbac/middleware/authorize.middleware';

export const notificationResolvers = {
  Query: {
    notifications: async (_: any, { limit = 20 }: { limit?: number }, context: any) => {
      const user = context?.user;
      if (!user) {
        throw new AuthenticationError('You must be logged in to view notifications');
      }

      // Fetch notifications for the current user or all if admin? 
      // Actually, for now, let's fetch based on userId. 
      // If it's for admin, userId could be 'admin' or the admin's actual ID.
      
      const query = { $or: [{ userId: user.id }, { userId: 'admin' }] };
      
      const [nodes, totalCount, unreadCount] = await Promise.all([
        Notification.find(query)
          .sort({ createdAt: -1 })
          .limit(limit),
        Notification.countDocuments(query),
        Notification.countDocuments({ ...query, isRead: false })
      ]);

      return {
        nodes,
        totalCount,
        unreadCount
      };
    }
  },

  Mutation: {
    markNotificationAsRead: async (_: any, { id }: { id: string }, context: any) => {
      const user = context?.user;
      if (!user) {
        throw new AuthenticationError('Authentication required');
      }

      const notification = await Notification.findByIdAndUpdate(
        id,
        { $set: { isRead: true } },
        { new: true }
      );

      if (!notification) {
        throw new Error('Notification not found');
      }

      return notification;
    },

    markAllNotificationsAsRead: async (_: any, __: any, context: any) => {
      const user = context?.user;
      if (!user) {
        throw new AuthenticationError('Authentication required');
      }

      const query = { $or: [{ userId: user.id }, { userId: 'admin' }], isRead: false };
      await Notification.updateMany(query, { $set: { isRead: true } });
      
      return true;
    },

    deleteNotification: async (_: any, { id }: { id: string }, context: any) => {
      const user = context?.user;
      if (!user) {
        throw new AuthenticationError('Authentication required');
      }

      await Notification.findByIdAndDelete(id);
      return true;
    }
  }
};
