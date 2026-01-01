// src/rbac/models/UserRole.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IUserRoleDocument extends Document {
  userId: mongoose.Types.ObjectId;
  roleId: mongoose.Types.ObjectId;
  assignedBy?: mongoose.Types.ObjectId;
  assignedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserRoleSchema = new Schema({
  userId: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  },
  roleId: { 
    type: Schema.Types.ObjectId, 
    ref: 'Role', 
    required: true,
    index: true
  },
  assignedBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User' 
  },
  assignedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Compound unique index
UserRoleSchema.index({ userId: 1, roleId: 1 }, { unique: true });

export const UserRole = mongoose.model<IUserRoleDocument>('UserRole', UserRoleSchema);