// src/schemas/admin/Admin.schema.ts
import { gql } from 'apollo-server';

export const adminTypeDefs = gql`
  # Admin-specific types
  type AdminDashboardStats {
    totalUsers: Int!
    activeUsers: Int!
    totalRequests: Int!
    pendingRequests: Int!
    approvedRequests: Int!
    totalRevenue: Float!
    revenueByService: [ServiceRevenue!]!
  }

  type ServiceRevenue {
    service: String!
    revenue: Float!
    count: Int!
  }

  type UserConnection {
    edges: [User!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type PageInfo {
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    page: Int!
    totalPages: Int!
  }

  type BulkUpdateResult {
    success: Boolean!
    updatedCount: Int!
    failedIds: [ID!]!
  }

  type BulkDeleteResult {
    success: Boolean!
    deletedCount: Int!
    failedIds: [ID!]!
  }

  type DeleteResult {
    success: Boolean!
    message: String!
  }

  input UserFilter {
    search: String
    role: String
    isActive: Boolean
    emailVerified: Boolean
  }

  input Pagination {
    page: Int
    limit: Int
    sortBy: String
    sortOrder: SortOrder
  }

  input AdminCreateUserInput {
    email: String!
    password: String!
    firstName: String
    lastName: String
    phoneNumber: String
    role: String
    isActive: Boolean
    emailVerified: Boolean
  }

  input AdminUpdateUserInput {
    firstName: String
    lastName: String
    phoneNumber: String
    role: String
    isActive: Boolean
    emailVerified: Boolean
  }

  enum SortOrder {
    ASC
    DESC
  }

  type ReportingData {
    serviceStats: [ServiceStats!]!
    monthlyRevenue: [MonthlyRevenue!]!
    recentActivity: [RecentActivity!]!
  }

  type ServiceStats {
    service: String!
    totalRequests: Int!
    approvedRequests: Int!
    pendingRequests: Int!
    rejectedRequests: Int!
    revenue: Float!
    growth: Float!
  }

  type MonthlyRevenue {
    month: String!
    revenue: Float!
    bookings: Int!
  }

  type RecentActivity {
    id: ID!
    user: String!
    service: String!
    action: String!
    status: String!
    timestamp: String!
    amount: Float
  }

  # Admin Queries
  extend type Query {
    # User Management
    adminUsers(filter: UserFilter, pagination: Pagination): UserConnection!
    adminUser(id: ID!): User!
    
    # Request Management - All users' requests
    adminCarRequests(filter: CarRequestFilter, pagination: Pagination): [CarRequest!]!
    adminHotelRequests(filter: HotelRequestFilter, pagination: Pagination): [HotelRequest!]!
    adminTourRequests(filter: TourRequestFilter, pagination: Pagination): [TourRequest!]!
    adminTransferRequests(filter: TransferRequestFilter, pagination: Pagination): [TransferRequest!]!
    adminPropertyRequests(filter: PropertyRequestFilter, pagination: Pagination): [PropertyRequest!]!
    
    # Statistics & Reporting
    adminDashboardStats: AdminDashboardStats!
    adminReportingData(timeframe: String, startDate: String, endDate: String): ReportingData!
  }

  # Admin Mutations
  extend type Mutation {
    # User Management
    adminCreateUser(input: AdminCreateUserInput!): User!
    adminUpdateUser(id: ID!, input: AdminUpdateUserInput!): User!
    adminDeleteUser(id: ID!): DeleteResult!
    adminActivateUser(id: ID!): User!
    adminDeactivateUser(id: ID!): User!
    
    # Bulk Operations
    adminBulkUpdateRequestStatus(ids: [ID!]!, status: String!, service: String!): BulkUpdateResult!
    adminBulkDeleteRequests(ids: [ID!]!, service: String!): BulkDeleteResult!
  }
`;
