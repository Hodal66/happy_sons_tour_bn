// src/rbac/types/permissions.types.ts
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

export interface Permission {
  id?: string;
  resource: ResourceType;
  action: ActionType;
  description?: string;
  conditions?: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Role {
  id?: string;
  name: string;
  description?: string;
  permissions: Permission[];
  isDefault?: boolean;
  isSystem?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserRole {
  id?: string;
  userId: string;
  roleId: string;
  assignedBy?: string;
  assignedAt?: Date;
}

export interface PermissionCheckOptions {
  userId: string;
  action: ActionType;
  resource: ResourceType;
  context?: Record<string, any>;
}

export interface RBACContext {
  user?: {
    id: string;
    email: string;
    roles?: string[];
    permissions?: Permission[];
  };
  token?: string;
  permissions?: Permission[];
  can?: (action: ActionType, resource: ResourceType) => boolean | Promise<boolean>;
}