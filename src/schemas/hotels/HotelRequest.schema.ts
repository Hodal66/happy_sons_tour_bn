import { gql } from 'apollo-server';

export const hotelRequestTypeDefs = gql`
  type EmergencyContact {
    name: String
    phone: String
  }

  input EmergencyContactInput {
    name: String
    phone: String
  }

  type GuestInfo {
    fullName: String!
    email: String!
    phone: String!
    idNumber: String!
    emergencyContact: EmergencyContact
  }

  input GuestInfoInput {
    fullName: String!
    email: String!
    phone: String!
    idNumber: String!
    emergencyContact: EmergencyContactInput
  }

  type HotelBookingDetails {
    hotelId: String!
    hotelName: String!
    checkInDate: String!
    checkOutDate: String!
    checkInTime: String!
    checkOutTime: String!
    roomType: String!
    numberOfRooms: Int!
    numberOfGuests: Int!
    totalNights: Int!
    totalPrice: Float!
  }

  input HotelBookingDetailsInput {
    hotelId: String!
    hotelName: String!
    checkInDate: String!
    checkOutDate: String!
    checkInTime: String!
    checkOutTime: String!
    roomType: String!
    numberOfRooms: Int!
    numberOfGuests: Int!
    totalNights: Int!
    totalPrice: Float!
  }

  enum HotelRequestStatus {
    PENDING
    APPROVED
    REJECTED
    CANCELLED
    COMPLETED
  }

  type HotelRequest {
    id: ID!
    userId: String
    hotelBookingDetails: HotelBookingDetails!
    guestInfo: GuestInfo!
    specialRequests: String
    status: HotelRequestStatus!
    requestNumber: String
    createdAt: String!
    updatedAt: String!
    approvedAt: String
    rejectedAt: String
    rejectionReason: String
    completedAt: String
    notes: String
  }

  input CreateHotelRequestInput {
    hotelBookingDetails: HotelBookingDetailsInput!
    guestInfo: GuestInfoInput!
    specialRequests: String
  }

  input UpdateHotelRequestStatusInput {
    status: HotelRequestStatus!
    notes: String
    rejectionReason: String
  }

  input HotelRequestFilter {
    status: HotelRequestStatus
    userId: String
    hotelId: String
    dateRange: DateRangeInput
  }

  input DateRangeInput {
    start: String!
    end: String!
  }

  type HotelAvailability {
    available: Boolean!
    availableRooms: Int!
    conflictingRequests: [HotelRequest!]!
    message: String!
  }

  extend type Query {
    hotelRequest(id: ID!): HotelRequest
    hotelRequests(filter: HotelRequestFilter, limit: Int = 10, offset: Int = 0): [HotelRequest!]!
    myHotelRequests(status: HotelRequestStatus, userId: String): [HotelRequest!]!
    hotelRequestByNumber(requestNumber: String): HotelRequest
    checkHotelAvailability(hotelId: String!, startDate: String!, endDate: String!): HotelAvailability!
  }

  extend type Mutation {
    createHotelRequest(input: CreateHotelRequestInput!): HotelRequest!
    updateHotelRequestStatus(id: ID!, input: UpdateHotelRequestStatusInput!): HotelRequest!
    cancelHotelRequest(id: ID!, reason: String): HotelRequest!
    completeHotelRequest(id: ID!, notes: String): HotelRequest!
  }
`;