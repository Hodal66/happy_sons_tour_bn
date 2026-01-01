// src/rbac/services/RoleService.ts
import mongoose from 'mongoose';
import { Role, RoleQueryParams } from '../types';
import { Role as RoleModel, IRoleDocument } from '../models/Role.model';
import { UserRole as UserRoleModel, IUserRoleDocument } from '../models/UserRole.model';
import { permissionService } from './PermissionService';

// Helper function to convert document to Role
const toRole = (doc: any): Role => {
  return {
    id: doc._id ? doc._id.toString() : doc.id,
    name: doc.name,
    description: doc.description,
    permissions: doc.permissions || [],
    isDefault: doc.isDefault || false,
    isSystem: doc.isSystem || false,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
};

export class RoleService {
  /**
   * Get all roles with pagination
   */
  async getRoles(params: RoleQueryParams = {}): Promise<{
    roles: Role[];
    total: number;
    page: number;
    pages: number;
  }> {
    const {
      search = '',
      page = 1,
      limit = 20,
      isDefault,
      isSystem
    } = params;

    const skip = (page - 1) * limit;
    const query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (isDefault !== undefined) {
      query.isDefault = isDefault;
    }

    if (isSystem !== undefined) {
      query.isSystem = isSystem;
    }

    const [roles, total] = await Promise.all([
      RoleModel.find(query)
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      RoleModel.countDocuments(query)
    ]);

    return {
      roles: roles.map(toRole),
      total,
      page,
      pages: Math.ceil(total / limit)
    };
  }

  /**
   * Get role by ID
   */
  async getRoleById(id: string): Promise<Role | null> {
    const role = await RoleModel.findById(id).lean();
    return role ? toRole(role) : null;
  }

  /**
   * Get role by name
   */
  async getRoleByName(name: string): Promise<Role | null> {
    const role = await RoleModel.findOne({ name: name.toLowerCase() }).lean();
    return role ? toRole(role) : null;
  }

  /**
   * Create a new role
   */
  async createRole(roleData: Partial<Role>): Promise<Role> {
    const existingRole = await RoleModel.findOne({ 
      name: roleData.name?.toLowerCase() 
    });
    
    if (existingRole) {
      throw new Error(`Role "${roleData.name}" already exists`);
    }

    const role = new RoleModel({
      name: roleData.name?.toLowerCase(),
      description: roleData.description,
      permissions: roleData.permissions || [],
      isDefault: roleData.isDefault || false,
      isSystem: roleData.isSystem || false
    });

    const savedRole = await role.save();
    return toRole(savedRole.toObject());
  }

  /**
   * Update role
   */
  async updateRole(id: string, roleData: Partial<Role>): Promise<Role> {
    const role = await RoleModel.findById(id);
    
    if (!role) {
      throw new Error('Role not found');
    }

    if (role.isSystem) {
      throw new Error('Cannot modify system role');
    }

    if (roleData.name && roleData.name !== role.name) {
      const existingRole = await RoleModel.findOne({ 
        name: roleData.name.toLowerCase() 
      });
      
      if (existingRole) {
        throw new Error(`Role "${roleData.name}" already exists`);
      }
      role.name = roleData.name.toLowerCase();
    }

    if (roleData.description !== undefined) {
      role.description = roleData.description;
    }

    if (roleData.permissions !== undefined) {
      role.permissions = roleData.permissions;
    }

    if (roleData.isDefault !== undefined) {
      role.isDefault = roleData.isDefault;
    }

    const updatedRole = await role.save();
    return toRole(updatedRole.toObject());
  }

  /**
   * Delete role
   */
  async deleteRole(id: string): Promise<boolean> {
    const role = await RoleModel.findById(id);
    
    if (!role) {
      throw new Error('Role not found');
    }

    if (role.isSystem) {
      throw new Error('Cannot delete system role');
    }

    // Check if role is assigned to any user
    const userCount = await UserRoleModel.countDocuments({ roleId: id });

    if (userCount > 0) {
      throw new Error(`Cannot delete role assigned to ${userCount} user(s)`);
    }

    await RoleModel.findByIdAndDelete(id);
    return true;
  }

  /**
   * Assign role to user
   */
  async assignRole(
    userId: string, 
    roleId: string, 
    assignedBy?: string
  ): Promise<boolean> {
    // Check if role exists
    const role = await RoleModel.findById(roleId);
    if (!role) {
      throw new Error('Role not found');
    }

    // Check if already assigned
    const existing = await UserRoleModel.findOne({ userId, roleId });
    if (existing) {
      throw new Error('Role already assigned to user');
    }

    // Assign role
    await UserRoleModel.create({
      userId: new mongoose.Types.ObjectId(userId),
      roleId: new mongoose.Types.ObjectId(roleId),
      assignedBy: assignedBy ? new mongoose.Types.ObjectId(assignedBy) : undefined
    });

    // Clear user permission cache
    permissionService.clearUserCache(userId);
    return true;
  }

  /**
   * Remove role from user
   */
  async removeRole(userId: string, roleId: string): Promise<boolean> {
    const result = await UserRoleModel.findOneAndDelete({ userId, roleId });

    if (!result) {
      throw new Error('Role assignment not found');
    }

    // Clear user permission cache
    permissionService.clearUserCache(userId);
    return true;
  }

  /**
   * Get user roles
   */
  async getUserRoles(userId: string): Promise<Role[]> {
    const userRoles = await UserRoleModel.find({ userId })
      .populate('roleId')
      .lean();

    return userRoles.map((ur: any) => {
      const role = ur.roleId;
      return toRole(role);
    });
  }

  /**
   * Get users with role
   */
  async getUsersWithRole(roleId: string): Promise<string[]> {
    const userRoles = await UserRoleModel.find({ roleId })
      .select('userId')
      .lean();

    return userRoles.map(ur => ur.userId.toString());
  }

  /**
   * Get default role
   */
  async getDefaultRole(): Promise<Role | null> {
    const role = await RoleModel.findOne({ isDefault: true }).lean();
    return role ? toRole(role) : null;
  }

  /**
   * Check if role exists
   */
  async roleExists(roleId: string): Promise<boolean> {
    const role = await RoleModel.findById(roleId);
    return !!role;
  }
}

export const roleService = new RoleService();