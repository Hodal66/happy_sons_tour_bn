// src/rbac/utils/permission.utils.ts
import { ActionType, ResourceType, Permission } from '../types';

/**
 * Parse permission string (e.g., "car:create") into object
 */
export function parsePermission(permissionString: string): {
  action: ActionType;
  resource: ResourceType;
} | null {
  const [action, resource] = permissionString.split(':');
  
  if (!action || !resource) {
    return null;
  }

  const validActions: ActionType[] = [
    'create', 'read', 'update', 'delete',
    'manage', 'approve', 'reject',
    'export', 'import'
  ];

  const validResources: ResourceType[] = [
    'user', 'role', 'permission',
    'car', 'carRequest',
    'hotel', 'hotelRequest', 
    'tour', 'tourRequest',
    'transfer', 'transferRequest',
    'property', 'propertyRequest',
    'system'
  ];

  if (!validActions.includes(action as ActionType) || 
      !validResources.includes(resource as ResourceType)) {
    return null;
  }

  return {
    action: action as ActionType,
    resource: resource as ResourceType
  };
}

/**
 * Check if permissions array includes specific permission
 */
export function hasPermission(
  permissions: Permission[],
  action: ActionType,
  resource: ResourceType
): boolean {
  return permissions.some(permission => 
    permission.resource === resource && 
    permission.action === action
  );
}

/**
 * Get unique resources from permissions array
 */
export function getResources(permissions: Permission[]): ResourceType[] {
  const resources = permissions.map(p => p.resource);
  return [...new Set(resources)] as ResourceType[];
}

/**
 * Get actions for specific resource
 */
export function getActionsForResource(
  permissions: Permission[],
  resource: ResourceType
): ActionType[] {
  return permissions
    .filter(p => p.resource === resource)
    .map(p => p.action) as ActionType[];
}

/**
 * Format permission for display
 */
export function formatPermission(permission: Permission): string {
  return `${permission.resource}:${permission.action}`;
}