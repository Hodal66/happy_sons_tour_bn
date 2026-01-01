// src/rbac/middleware/authorize.middleware.ts
import { GraphQLError } from 'graphql';
import { ActionType, ResourceType, Permission } from '../types';
import { permissionService } from '../services/PermissionService';

export class AuthorizationError extends GraphQLError {
  constructor(message: string, code: string = 'FORBIDDEN') {
    super(message, {
      extensions: { code }
    });
  }
}

export class AuthenticationError extends GraphQLError {
  constructor(message: string = 'Authentication required') {
    super(message, {
      extensions: { code: 'UNAUTHENTICATED' }
    });
  }
}

/**
 * Authorization middleware for GraphQL resolvers
 */
export function authorize(
  action: ActionType, 
  resource: ResourceType,
  options: {
    requireAll?: boolean;
    customCheck?: (user: any, args: any, context: any) => Promise<boolean>;
  } = {}
) {
  return function(
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ) {
    const originalMethod = descriptor.value;
    
    descriptor.value = async function(...args: any[]) {
      const context = args[2]; // GraphQL context is 3rd argument
      const user = context?.user;
      
      // Check authentication
      if (!user || !user.id) {
        throw new AuthenticationError();
      }

      // Custom check if provided
      if (options.customCheck) {
        const allowed = await options.customCheck(user, args[1], context);
        if (!allowed) {
          throw new AuthorizationError('Access denied');
        }
      }

      // Check permission
      const hasPermission = await permissionService.can(
        user.id, 
        action, 
        resource
      );

      if (!hasPermission) {
        throw new AuthorizationError(
          `You do not have permission to ${action} ${resource}`,
          'FORBIDDEN'
        );
      }

      // Execute original method
      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}

/**
 * Field-level authorization
 */
export function authorizeField(
  action: ActionType, 
  resource: ResourceType
) {
  return async function(
    root: any,
    args: any,
    context: any,
    info: any
  ) {
    const user = context?.user;
    
    if (!user || !user.id) {
      return null; // Hide field if not authenticated
    }

    const hasPermission = await permissionService.can(
      user.id, 
      action, 
      resource
    );

    if (!hasPermission) {
      return null; // Hide field if no permission
    }

    // Continue with original resolver if exists
    if (info.originalResolver) {
      return info.originalResolver(root, args, context, info);
    }

    return root[info.fieldName];
  };
}

/**
 * Resolver wrapper for inline authorization
 */
export function withAuthorization(
  action: ActionType,
  resource: ResourceType
) {
  return function(
    resolver: Function
  ): Function {
    return async function(this: any, ...args: any[]) {
      const context = args[2];
      const user = context?.user;
      
      if (!user || !user.id) {
        throw new AuthenticationError();
      }

      const hasPermission = await permissionService.can(
        user.id, 
        action, 
        resource
      );

      if (!hasPermission) {
        throw new AuthorizationError(
          `You do not have permission to ${action} ${resource}`,
          'FORBIDDEN'
        );
      }

      return resolver.apply(this, args);
    };
  };
}

/**
 * Create a permission check function for context
 */
export function createCanFunction(userId?: string) {
  if (!userId) {
    return () => Promise.resolve(false);
  }

  return async (action: ActionType, resource: ResourceType): Promise<boolean> => {
    return permissionService.can(userId, action, resource);
  };
}