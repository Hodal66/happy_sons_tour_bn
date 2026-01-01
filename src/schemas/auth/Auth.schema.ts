// src/schemas/auth/Auth.schema.ts
import { gql } from 'apollo-server';

export const authTypeDefs = gql`
  # JSON Scalar
  scalar JSON

  # User Types
  type User {
    id: ID!
    email: String!
    firstName: String
    lastName: String
    phoneNumber: String
    profileImage: String
    role: String
    isActive: Boolean!
    emailVerified: Boolean!
    lastLogin: String
    createdAt: String!
    updatedAt: String!
    metadata: JSON
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type EmailVerificationResult {
    success: Boolean!
    message: String!
  }

  type PasswordResetResult {
    success: Boolean!
    message: String!
  }

  type TestAuthResponse {
    message: String!
    timestamp: String!
  }

  type OTPResponse {
    success: Boolean!
    message: String!
  }

  # Input Types
  input RegisterInput {
    email: String!
    password: String!
    firstName: String
    lastName: String
    phoneNumber: String
    profileImage: String
    metadata: JSON
    role: String
  }

  input LoginInput {
    email: String!
    password: String!
    portal: String
  }

  input UpdateProfileInput {
    firstName: String
    lastName: String
    phoneNumber: String
    profileImage: String
  }

  type HealthCheckResult {
    status: String!
    timestamp: String!
    database: String!
    uptime: Float!
    version: String!
  }

  # Queries
  type Query {
    me: User
    verifyEmail(token: String!): EmailVerificationResult
    health: HealthCheckResult!
  }

  input ChangePasswordWithOTPInput {
    currentPassword: String!
    newPassword: String!
    otp: String!
  }

  input UpdateProfileWithEmailInput {
    firstName: String
    lastName: String
    phoneNumber: String
    profileImage: String
    email: String
  }

  # Mutations
  type Mutation {
    # Authentication
    register(input: RegisterInput!): AuthPayload
    login(input: LoginInput!): AuthPayload
    forgotPassword(email: String!): PasswordResetResult
    resetPassword(email: String!, otp: String!, newPassword: String!): PasswordResetResult
    updateProfile(input: UpdateProfileInput!): User
    changePassword(currentPassword: String!, newPassword: String!): PasswordResetResult
    changePasswordWithOTP(input: ChangePasswordWithOTPInput!): PasswordResetResult
    requestProfileUpdateOTP: OTPResponse
    requestPasswordChangeOTP: OTPResponse
    sendOTP(email: String!): OTPResponse
    loginWithOTP(email: String!, code: String!, portal: String): AuthPayload
    
    # Test
    testAuth: TestAuthResponse
  }
`;