// src/rbac/constants/permissions.constants.ts
import { Permission } from '../types';

export const DEFAULT_PERMISSIONS: Record<string, Permission[]> = {
  ADMIN: [
    { resource: 'user', action: 'manage' },
    { resource: 'role', action: 'manage' },
    { resource: 'permission', action: 'manage' },
    { resource: 'car', action: 'manage' },
    { resource: 'hotel', action: 'manage' },
    { resource: 'tour', action: 'manage' },
    { resource: 'transfer', action: 'manage' },
    { resource: 'property', action: 'manage' },
    { resource: 'system', action: 'manage' },
    { resource: 'carRequest', action: 'approve' },
    { resource: 'hotelRequest', action: 'approve' },
    { resource: 'tourRequest', action: 'approve' },
    { resource: 'transferRequest', action: 'approve' },
    { resource: 'propertyRequest', action: 'approve' }
  ],
  AGENT: [
    { resource: 'user', action: 'read' },
    { resource: 'user', action: 'update' },
    { resource: 'car', action: 'read' },
    { resource: 'hotel', action: 'read' },
    { resource: 'tour', action: 'read' },
    { resource: 'transfer', action: 'read' },
    { resource: 'property', action: 'read' },
    { resource: 'carRequest', action: 'create' },
    { resource: 'hotelRequest', action: 'create' },
    { resource: 'tourRequest', action: 'create' },
    { resource: 'transferRequest', action: 'create' },
    { resource: 'propertyRequest', action: 'create' },
    { resource: 'carRequest', action: 'read' },
    { resource: 'hotelRequest', action: 'read' },
    { resource: 'tourRequest', action: 'read' },
    { resource: 'transferRequest', action: 'read' },
    { resource: 'propertyRequest', action: 'read' }
  ],
  USER: [
    { resource: 'car', action: 'read' },
    { resource: 'hotel', action: 'read' },
    { resource: 'tour', action: 'read' },
    { resource: 'transfer', action: 'read' },
    { resource: 'property', action: 'read' },
    { resource: 'carRequest', action: 'create' },
    { resource: 'hotelRequest', action: 'create' },
    { resource: 'tourRequest', action: 'create' },
    { resource: 'transferRequest', action: 'create' },
    { resource: 'propertyRequest', action: 'create' }
  ]
};

export const SYSTEM_ROLES = ['ADMIN', 'AGENT', 'USER'];