import { gql } from 'apollo-server';

export const tourRequestTypeDefs = gql`
  type ParticipantInfo {
    fullName: String!
    email: String!
    phone: String!
    age: Int
    specialNeeds: String
  }

  input ParticipantInfoInput {
    fullName: String!
    email: String!
    phone: String!
    age: Int
    specialNeeds: String
  }

  type TourBookingDetails {
    tourId: String!
    tourTitle: String!
    tourDate: String!
    tourTime: String!
    numberOfParticipants: Int!
    totalPrice: Float!
    meetingPoint: String!
    duration: String!
  }

  input TourBookingDetailsInput {
    tourId: String!
    tourTitle: String!
    tourDate: String!
    tourTime: String!
    numberOfParticipants: Int!
    totalPrice: Float!
    meetingPoint: String!
    duration: String!
  }

  enum TourRequestStatus {
    PENDING
    CONFIRMED
    REJECTED
    CANCELLED
    COMPLETED
  }

  type TourRequest {
    id: ID!
    userId: String
    tourBookingDetails: TourBookingDetails!
    participantInfo: ParticipantInfo!
    additionalParticipants: [ParticipantInfo!]
    specialRequests: String
    status: TourRequestStatus!
    requestNumber: String!
    createdAt: String!
    updatedAt: String!
    confirmedAt: String
    rejectedAt: String
    rejectionReason: String
    completedAt: String
    notes: String
  }

  input CreateTourRequestInput {
    tourBookingDetails: TourBookingDetailsInput!
    participantInfo: ParticipantInfoInput!
    additionalParticipants: [ParticipantInfoInput!]
    specialRequests: String
  }

  input UpdateTourRequestStatusInput {
    status: TourRequestStatus!
    notes: String
    rejectionReason: String
  }

  input TourRequestFilter {
    status: TourRequestStatus
    userId: String
    tourId: String
    dateRange: DateRangeInput
  }

  input DateRangeInput {
    start: String!
    end: String!
  }

  type TourAvailability {
    available: Boolean!
    availableSpots: Int!
    conflictingRequests: [TourRequest!]!
    message: String!
  }

  extend type Query {
    tourRequest(id: ID!): TourRequest
    tourRequests(filter: TourRequestFilter, limit: Int = 10, offset: Int = 0): [TourRequest!]!
    myTourRequests(status: TourRequestStatus, userId: String): [TourRequest!]!
    tourRequestByNumber(requestNumber: String!): TourRequest
    checkTourAvailability(tourId: String!, tourDate: String!): TourAvailability!
  }

  extend type Mutation {
    createTourRequest(input: CreateTourRequestInput!): TourRequest!
    updateTourRequestStatus(id: ID!, input: UpdateTourRequestStatusInput!): TourRequest!
    cancelTourRequest(id: ID!, reason: String): TourRequest!
    completeTourRequest(id: ID!, notes: String): TourRequest!
  }
`;