// src/models/User.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  profileImage?: string;
  role?: string;
  isActive: boolean;
  emailVerified: boolean;
  otpCode?: string;
  otpExpires?: Date;
  resetPasswordOTP?: string;
  resetPasswordOTPExpires?: Date;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema({
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true
  },
  password: { 
    type: String, 
    required: true 
  },
  firstName: { 
    type: String, 
    trim: true 
  },
  lastName: { 
    type: String, 
    trim: true 
  },
  phoneNumber: { 
    type: String, 
    trim: true 
  },
  profileImage: { 
    type: String 
  },
  role: {
    type: String,
    enum: ['USER', 'AGENT', 'ADMIN'],
    default: 'USER'
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  emailVerified: { 
    type: Boolean, 
    default: false 
  },
  otpCode: {
    type: String
  },
  otpExpires: {
    type: Date
  },
  resetPasswordOTP: {
    type: String
  },
  resetPasswordOTPExpires: {
    type: Date
  },
  lastLogin: { 
    type: Date 
  }
}, {
  timestamps: true  // This adds createdAt and updatedAt automatically
});

// Indexes
// UserSchema.index({ email: 1 }, { unique: true }); // Removed: duplicate of field-level unique: true
UserSchema.index({ isActive: 1 });
UserSchema.index({ role: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);