// src/schemas/rbac/RBAC.schema.ts
import { gql } from 'apollo-server';

export const rbacTypeDefs = gql`
  # Types
  type Permission {
    resource: String!
    action: String!
    description: String
    conditions: String  # Using String instead of JSON for now
  }

  input PermissionInput {
    resource: String!
    action: String!
    description: String
    conditions: String
  }

  type Role {
    id: ID!
    name: String!
    description: String
    permissions: [Permission!]!
    isDefault: Boolean!
    isSystem: Boolean!
    userCount: Int!
    createdAt: String!
    updatedAt: String!
  }

  input CreateRoleInput {
    name: String!
    description: String
    permissions: [PermissionInput!]!
    isDefault: Boolean
  }

  input UpdateRoleInput {
    name: String
    description: String
    permissions: [PermissionInput!]
    isDefault: Boolean
  }

  type UserRole {
    id: ID!
    userId: ID!
    roleId: ID!
    assignedBy: ID
    assignedAt: String!
    user: User
    role: Role
  }

  type RoleAssignmentResult {
    success: Boolean!
    message: String
    userRole: UserRole
  }

  type RolesResponse {
    roles: [Role!]!
    total: Int!
    page: Int!
    pages: Int!
  }

  # Queries - NO @auth directives
  extend type Query {
    # Get all roles (paginated)
    roles(
      search: String
      page: Int
      limit: Int
      isDefault: Boolean
      isSystem: Boolean
    ): RolesResponse
    
    # Get single role
    role(id: ID!): Role
    
    # Get user's roles
    myRoles: [Role!]
    
    # Get user's permissions
    myPermissions: [Permission!]
    
    # Get roles for specific user
    userRoles(userId: ID!): [Role!]
    
    # Get users with specific role
    roleUsers(roleId: ID!): [User!]
    
    # Check permission
    checkPermission(action: String!, resource: String!): Boolean
  }

  # Mutations - NO @auth directives
  extend type Mutation {
    # Role Management
    createRole(input: CreateRoleInput!): Role
    updateRole(id: ID!, input: UpdateRoleInput!): Role
    deleteRole(id: ID!): Boolean
    
    # Role Assignment
    assignRole(userId: ID!, roleId: ID!): RoleAssignmentResult
    removeRole(userId: ID!, roleId: ID!): Boolean
    assignDefaultRole(userId: ID!): RoleAssignmentResult
    
    # Permission Testing
    can(action: String!, resource: String!): Boolean
  }
`;