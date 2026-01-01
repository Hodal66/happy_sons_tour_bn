// src/rbac/types/index.ts
export interface Permission {
  resource: string;
  action: string;
  description?: string;
  conditions?: Record<string, any>;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: Permission[];
  isDefault: boolean;
  isSystem: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserRole {
  id: string;
  userId: string;
  roleId: string;
  assignedBy?: string;
  assignedAt?: Date;
}

export interface RoleQueryParams {
  search?: string;
  page?: number;
  limit?: number;
  isDefault?: boolean;
  isSystem?: boolean;
}

export type ResourceType = 
  | 'user' | 'role' | 'permission'
  | 'car' | 'carRequest'
  | 'hotel' | 'hotelRequest'
  | 'tour' | 'tourRequest'
  | 'transfer' | 'transferRequest'
  | 'property' | 'propertyRequest'
  | 'system';

export type ActionType = 
  | 'create' | 'read' | 'update' | 'delete'
  | 'manage' | 'approve' | 'reject'
  | 'export' | 'import';