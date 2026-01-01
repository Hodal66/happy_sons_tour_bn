// src/resolvers/rbac/RBAC.resolvers.ts
import { 
  AuthenticationError, 
  AuthorizationError,
  authorize 
} from '../../rbac/middleware/authorize.middleware';
import { roleService } from '../../rbac/services/RoleService';
import { permissionService } from '../../rbac/services/PermissionService';
import { Role as RoleModel } from '../../rbac/models/Role.model';
import { UserRole as UserRoleModel } from '../../rbac/models/UserRole.model';
import { User } from '../../models/User.model';

export const rbacResolvers = {
  // Query Resolvers
  Query: {
    roles: async (
      _: any, 
      args: any, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      // Check if user can read roles
      const canReadRoles = await permissionService.can(
        context.user.id, 
        'read', 
        'role'
      );
      
      if (!canReadRoles) {
        throw new AuthorizationError('You do not have permission to view roles');
      }

      return await roleService.getRoles(args);
    },

    role: async (
      _: any, 
      { id }: { id: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canReadRoles = await permissionService.can(
        context.user.id, 
        'read', 
        'role'
      );
      
      if (!canReadRoles) {
        throw new AuthorizationError('You do not have permission to view roles');
      }

      return await roleService.getRoleById(id);
    },

    myRoles: async (
      _: any, 
      __: any, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      return await roleService.getUserRoles(context.user.id);
    },

    myPermissions: async (
      _: any, 
      __: any, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      return await permissionService.getUserPermissions(context.user.id);
    },

    userRoles: async (
      _: any, 
      { userId }: { userId: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      // Allow users to see their own roles
      if (context.user.id !== userId) {
        const canReadUsers = await permissionService.can(
          context.user.id, 
          'read', 
          'user'
        );
        
        if (!canReadUsers) {
          throw new AuthorizationError('You do not have permission to view user roles');
        }
      }

      return await roleService.getUserRoles(userId);
    },

    roleUsers: async (
      _: any, 
      { roleId }: { roleId: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canReadUsers = await permissionService.can(
        context.user.id, 
        'read', 
        'user'
      );
      
      if (!canReadUsers) {
        throw new AuthorizationError('You do not have permission to view users');
      }

      const userIds = await roleService.getUsersWithRole(roleId);
      return await User.find({ _id: { $in: userIds } });
    },

    checkPermission: async (
      _: any, 
      { action, resource }: { action: string; resource: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      return await permissionService.can(
        context.user.id, 
        action as any, 
        resource as any
      );
    }
  },

  // Mutation Resolvers
  Mutation: {
    createRole: async (
      _: any, 
      { input }: { input: any }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canCreateRoles = await permissionService.can(
        context.user.id, 
        'create', 
        'role'
      );
      
      if (!canCreateRoles) {
        throw new AuthorizationError('You do not have permission to create roles');
      }

      return await roleService.createRole(input);
    },

    updateRole: async (
      _: any, 
      { id, input }: { id: string; input: any }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canUpdateRoles = await permissionService.can(
        context.user.id, 
        'update', 
        'role'
      );
      
      if (!canUpdateRoles) {
        throw new AuthorizationError('You do not have permission to update roles');
      }

      return await roleService.updateRole(id, input);
    },

    deleteRole: async (
      _: any, 
      { id }: { id: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canDeleteRoles = await permissionService.can(
        context.user.id, 
        'delete', 
        'role'
      );
      
      if (!canDeleteRoles) {
        throw new AuthorizationError('You do not have permission to delete roles');
      }

      return await roleService.deleteRole(id);
    },

    assignRole: async (
      _: any, 
      { userId, roleId }: { userId: string; roleId: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canAssignRoles = await permissionService.can(
        context.user.id, 
        'update', 
        'user'
      );
      
      if (!canAssignRoles) {
        throw new AuthorizationError('You do not have permission to assign roles');
      }

      try {
        await roleService.assignRole(userId, roleId, context.user.id);
        
        const userRole = await UserRoleModel.findOne({ userId, roleId })
          .populate('roleId')
          .exec();

        return {
          success: true,
          message: 'Role assigned successfully',
          userRole
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message,
          userRole: null
        };
      }
    },

    removeRole: async (
      _: any, 
      { userId, roleId }: { userId: string; roleId: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canRemoveRoles = await permissionService.can(
        context.user.id, 
        'update', 
        'user'
      );
      
      if (!canRemoveRoles) {
        throw new AuthorizationError('You do not have permission to remove roles');
      }

      return await roleService.removeRole(userId, roleId);
    },

    assignDefaultRole: async (
      _: any, 
      { userId }: { userId: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      const canAssignRoles = await permissionService.can(
        context.user.id, 
        'update', 
        'user'
      );
      
      if (!canAssignRoles) {
        throw new AuthorizationError('You do not have permission to assign roles');
      }

      const defaultRole = await RoleModel.findOne({ isDefault: true });
      
      if (!defaultRole) {
        throw new Error('No default role found');
      }

      try {
        await roleService.assignRole(userId, (defaultRole._id as any).toString(), context.user.id);
        
        const userRole = await UserRoleModel.findOne({ 
          userId, 
          roleId: defaultRole._id 
        })
          .populate('roleId')
          .exec();

        return {
          success: true,
          message: 'Default role assigned successfully',
          userRole
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message,
          userRole: null
        };
      }
    },

    can: async (
      _: any, 
      { action, resource }: { action: string; resource: string }, 
      context: any
    ) => {
      if (!context.user) throw new AuthenticationError();
      
      return await permissionService.can(
        context.user.id, 
        action as any, 
        resource as any
      );
    }
  },

  // Type Resolvers
  Role: {
    userCount: async (role: any) => {
      return await UserRoleModel.countDocuments({ roleId: role.id });
    }
  },

  UserRole: {
    user: async (userRole: any) => {
      return await User.findById(userRole.userId);
    },
    role: async (userRole: any) => {
      return await RoleModel.findById(userRole.roleId);
    }
  }
};