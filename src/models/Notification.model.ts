import mongoose, { Document, Schema } from 'mongoose';

export enum NotificationType {
  INFO = 'INFO',
  SUCCESS = 'SUCCESS',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  NEW_REQUEST = 'NEW_REQUEST'
}

export interface INotification extends Document {
  userId: string; // Target user (could be admin or specific user)
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  link?: string;
  service?: string; // Optional: car, hotel, etc.
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema({
  userId: { 
    type: String, 
    required: true,
    index: true
  },
  title: { 
    type: String, 
    required: true,
    trim: true
  },
  message: { 
    type: String, 
    required: true 
  },
  type: { 
    type: String, 
    enum: Object.values(NotificationType),
    default: NotificationType.INFO 
  },
  isRead: { 
    type: Boolean, 
    default: false 
  },
  link: { 
    type: String 
  },
  service: { 
    type: String 
  }
}, { 
  timestamps: true 
});

NotificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
