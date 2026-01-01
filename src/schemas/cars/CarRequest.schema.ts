import { gql } from 'apollo-server';

export const carRequestTypeDefs = gql`
  type EmergencyContact {
    name: String
    phone: String
  }

  input EmergencyContactInput {
    name: String
    phone: String
  }

  type CustomerInfo {
    fullName: String!
    email: String!
    phone: String!
    driverLicense: String!
    emergencyContact: EmergencyContact
  }

  input CustomerInfoInput {
    fullName: String!
    email: String!
    phone: String!
    driverLicense: String!
    emergencyContact: EmergencyContactInput
  }

  type BookingDetails {
    carId: String!
    carName: String!
    pickupDate: String!
    dropoffDate: String!
    pickupTime: String!
    dropoffTime: String!
    pickupLocation: String!
    totalDays: Int!
    totalPrice: Float!
  }

  input BookingDetailsInput {
    carId: String!
    carName: String!
    pickupDate: String!
    dropoffDate: String!
    pickupTime: String!
    dropoffTime: String!
    pickupLocation: String!
    totalDays: Int!
    totalPrice: Float!
  }

  enum CarRequestStatus {
    PENDING
    APPROVED
    REJECTED
    CANCELLED
    COMPLETED
  }

  type CarRequest {
    id: ID!
    userId: String
    user: User
    bookingDetails: BookingDetails!
    customerInfo: CustomerInfo!
    specialRequests: String
    status: CarRequestStatus!
    requestNumber: String!
    createdAt: String!
    updatedAt: String!
    approvedAt: String
    rejectedAt: String
    rejectionReason: String
    completedAt: String
    notes: String
  }

  # Email test response type
  type EmailTestResponse {
    success: Boolean!
    message: String!
    userEmail: String!
    adminEmails: [String!]!
  }

  input CreateCarRequestInput {
    userId: String
    bookingDetails: BookingDetailsInput!
    customerInfo: CustomerInfoInput!
    specialRequests: String
  }

  input UpdateCarRequestStatusInput {
    status: CarRequestStatus!
    notes: String
    rejectionReason: String
  }

  input CarRequestFilter {
    status: CarRequestStatus
    userId: String
    carId: String
    dateRange: DateRangeInput
  }

  input DateRangeInput {
    start: String!
    end: String!
  }

  type CarAvailability {
    available: Boolean!
    conflictingRequests: [CarRequest!]!
    message: String!
  }

  extend type Query {
    # Get car request by ID
    carRequest(id: ID!): CarRequest
    
    # Get car requests with filters
    carRequests(filter: CarRequestFilter, limit: Int = 10, offset: Int = 0): [CarRequest!]!
    
    # Get user's car requests
    myCarRequests(status: CarRequestStatus, userId: String): [CarRequest!]!
    
    # Get car requests by request number
    carRequestByNumber(requestNumber: String!): CarRequest
    
    # Get car availability for specific dates
    checkCarAvailability(carId: String!, startDate: String!, endDate: String!): CarAvailability!
  }

  extend type Mutation {
    # Create a new car request
    createCarRequest(input: CreateCarRequestInput!): CarRequest!
    
    # Update car request status (admin only)
    updateCarRequestStatus(id: ID!, input: UpdateCarRequestStatusInput!): CarRequest!
    
    # Cancel car request (user can cancel their own pending requests)
    cancelCarRequest(id: ID!, reason: String): CarRequest!
    
    # Complete car request (admin only)
    completeCarRequest(id: ID!, notes: String): CarRequest!
    
    # Test email notifications (for debugging)
    testCarRequestEmailNotification(requestId: ID!): EmailTestResponse!
  }
`;