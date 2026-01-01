// src/rbac/models/Role.model.ts
import mongoose, { Schema, Document } from 'mongoose';
import { Permission } from '../types';

// Simple interface without generics
export interface IRoleDocument extends Document {
  name: string;
  description?: string;
  permissions: Permission[];
  isDefault: boolean;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PermissionSchema = new Schema({
  resource: { 
    type: String, 
    required: true
  },
  action: { 
    type: String, 
    required: true
  },
  description: { type: String },
  conditions: { type: Schema.Types.Mixed, default: {} }
}, { _id: false });

const RoleSchema = new Schema({
  name: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    lowercase: true
  },
  description: { type: String },
  permissions: [PermissionSchema],
  isDefault: { type: Boolean, default: false },
  isSystem: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Indexes
// RoleSchema.index({ name: 1 }, { unique: true }); // Redundant: already specified in the field definition
RoleSchema.index({ isDefault: 1 });
RoleSchema.index({ isSystem: 1 });

// Pre-save middleware
RoleSchema.pre('save', function(this: IRoleDocument, next) {
  // Prevent modification of system roles
  if (this.isSystem && this.isModified('name')) {
    next(new Error('Cannot modify system role name'));
    return;
  }
  
  next();
});

// Helper method to convert to Role interface
RoleSchema.methods.toRoleObject = function(): any {
  const obj = this.toObject();
  return {
    id: obj._id.toString(),
    name: obj.name,
    description: obj.description,
    permissions: obj.permissions,
    isDefault: obj.isDefault,
    isSystem: obj.isSystem,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt
  };
};

export const Role = mongoose.model<IRoleDocument>('Role', RoleSchema);