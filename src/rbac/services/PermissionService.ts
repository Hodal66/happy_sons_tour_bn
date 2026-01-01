// src/rbac/services/PermissionService.ts
import { Permission } from '../types';
import { Role as RoleModel } from '../models/Role.model';
import { UserRole as UserRoleModel } from '../models/UserRole.model';
import { DEFAULT_PERMISSIONS, SYSTEM_ROLES } from '../constants/permissions.constants';
import { User } from '../../models/User.model';

export class PermissionService {
  private cache = new Map<string, Permission[]>();

  /**
   * Get all permissions for a user
   */
  async getUserPermissions(userId: string): Promise<Permission[]> {
    const cacheKey = `user:${userId}:permissions`;
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const userRoles = await UserRoleModel.find({ userId })
      .populate('roleId')
      .lean();

    const permissions: Permission[] = [];
    
    // 1. Get permissions from RBAC models (UserRole/Role)
    for (const userRole of userRoles as any[]) {
      const role = userRole.roleId;
      if (role?.permissions) {
        for (const permission of role.permissions) {
          const exists = permissions.some(p => 
            p.resource === permission.resource && 
            p.action === permission.action
          );
          if (!exists) {
            permissions.push(permission);
          }
        }
      }
    }

    // 2. Fallback: Get permissions from default roles based on User model's role field
    // This ensures that even if UserRole model isn't populated, the basic roles work.
    if (permissions.length === 0) {
      const user = await User.findById(userId).select('role').lean();
      const userRoleName = user?.role?.toUpperCase() || 'USER';
      
      const defaultRolePermissions = DEFAULT_PERMISSIONS[userRoleName] || DEFAULT_PERMISSIONS.USER;
      if (defaultRolePermissions) {
        for (const permission of defaultRolePermissions) {
          permissions.push(permission);
        }
      }
    }

    this.cache.set(cacheKey, permissions);
    return permissions;
  }

  /**
   * Check if user has permission
   */
  async can(userId: string, action: string, resource: string): Promise<boolean> {
    const userRoles = await UserRoleModel.find({ userId })
      .populate('roleId')
      .lean();

    const hasSuperAdmin = (userRoles as any[]).some(ur => 
      ur.roleId?.name === 'ADMIN' // Maps top-level ADMIN to super admin bypass
    );
    
    if (hasSuperAdmin) {
      return true;
    }

    // Also check User model for ADMIN role
    const user = await User.findById(userId).select('role').lean();
    if (user?.role?.toUpperCase() === 'ADMIN') {
      return true;
    }

    const permissions = await this.getUserPermissions(userId);
    return permissions.some(permission => 
      permission.resource === resource && 
      permission.action === action
    );
  }

  /**
   * Clear user permission cache
   */
  clearUserCache(userId: string): void {
    const cacheKey = `user:${userId}:permissions`;
    this.cache.delete(cacheKey);
  }

  /**
   * Initialize default roles and permissions
   */
  async initializeDefaultRoles(): Promise<void> {
    console.log('🔐 Initializing RBAC default roles...');
    
    for (const [roleName, permissions] of Object.entries(DEFAULT_PERMISSIONS)) {
      const isSystem = SYSTEM_ROLES.includes(roleName);
      
      await RoleModel.findOneAndUpdate(
        { name: roleName },
        {
          name: roleName,
          description: `System ${roleName.replace('_', ' ')} role`,
          permissions,
          isSystem,
          isDefault: roleName === 'client'
        },
        { upsert: true, new: true }
      );
      
      console.log(`✅ Role "${roleName}" initialized`);
    }
    
    console.log('✅ RBAC initialization complete');
  }
}

export const permissionService = new PermissionService();