// src/rbac/types/roles.types.ts
export enum SystemRoles {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  AGENT = 'agent',
  CLIENT = 'client',
  GUEST = 'guest'
}

export interface RoleAssignment {
  userId: string;
  roleId: string;
  assignedBy: string;
  expiresAt?: Date;
}

export interface RoleQueryParams {
  search?: string;
  page?: number;
  limit?: number;
  isDefault?: boolean;
  isSystem?: boolean;
}