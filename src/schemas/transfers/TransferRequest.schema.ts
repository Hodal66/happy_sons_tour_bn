import { gql } from 'apollo-server';

export const transferRequestTypeDefs = gql`
  type PassengerInfo {
    fullName: String!
    email: String!
    phone: String!
    countryCode: String!
  }

  input PassengerInfoInput {
    fullName: String!
    email: String!
    phone: String!
    countryCode: String!
  }

  type PickupDetails {
    location: String!
    address: String!
    date: String!
    time: String!
    flightNumber: String
    terminalNumber: String
    additionalInfo: String
  }

  input PickupDetailsInput {
    location: String!
    address: String!
    date: String!
    time: String!
    flightNumber: String
    terminalNumber: String
    additionalInfo: String
  }

  type DropoffDetails {
    location: String!
    address: String!
    additionalInfo: String
  }

  input DropoffDetailsInput {
    location: String!
    address: String!
    additionalInfo: String
  }

  type AdditionalStop {
    location: String!
    address: String!
    waitTime: Int
  }

  input AdditionalStopInput {
    location: String!
    address: String!
    waitTime: Int
  }

  type TransferBookingDetails {
    transferId: String!
    transferType: String!
    vehicleType: String!
    numberOfPassengers: Int!
    numberOfLuggage: Int!
    totalPrice: Float!
    estimatedDuration: String!
    estimatedDistance: String!
  }

  input TransferBookingDetailsInput {
    transferId: String!
    transferType: String!
    vehicleType: String!
    numberOfPassengers: Int!
    numberOfLuggage: Int!
    totalPrice: Float!
    estimatedDuration: String!
    estimatedDistance: String!
  }

  type SpecialRequirements {
    childSeats: Int
    childSeatType: [String!]
    wheelchairSpace: Boolean
    petCarrier: Boolean
    extraLuggage: Boolean
    meetAndGreet: Boolean
    airportAssistance: Boolean
  }

  input SpecialRequirementsInput {
    childSeats: Int
    childSeatType: [String!]
    wheelchairSpace: Boolean
    petCarrier: Boolean
    extraLuggage: Boolean
    meetAndGreet: Boolean
    airportAssistance: Boolean
  }

  type PaymentInfo {
    method: String!
    status: String!
    transactionId: String
    paidAmount: Float
    currency: String!
  }

  input PaymentInfoInput {
    method: String!
    status: String!
    transactionId: String
    paidAmount: Float
    currency: String!
  }

  type DriverAssignment {
    driverId: String
    driverName: String
    driverPhone: String
    vehiclePlate: String
    vehicleColor: String
    assignedAt: String
  }

  type TrackingInfo {
    currentLocation: String
    estimatedArrival: String
    status: String
    lastUpdated: String
  }

  enum TransferRequestStatus {
    PENDING
    CONFIRMED
    DRIVER_ASSIGNED
    DRIVER_ARRIVED
    IN_PROGRESS
    COMPLETED
    CANCELLED
    REJECTED
  }

  type TransferRequest {
    id: ID!
    userId: String
    transferBookingDetails: TransferBookingDetails!
    passengerInfo: PassengerInfo!
    pickupDetails: PickupDetails!
    dropoffDetails: DropoffDetails!
    additionalStops: [AdditionalStop!]
    specialRequirements: SpecialRequirements
    specialInstructions: String
    status: TransferRequestStatus!
    requestNumber: String!
    driverAssignment: DriverAssignment
    trackingInfo: TrackingInfo
    paymentInfo: PaymentInfo
    createdAt: String!
    updatedAt: String!
    confirmedAt: String
    completedAt: String
    cancelledAt: String
    cancellationReason: String
    rejectedAt: String
    rejectionReason: String
    rating: Float
    review: String
    notes: String
  }

  input CreateTransferRequestInput {
    transferBookingDetails: TransferBookingDetailsInput!
    passengerInfo: PassengerInfoInput!
    pickupDetails: PickupDetailsInput!
    dropoffDetails: DropoffDetailsInput!
    additionalStops: [AdditionalStopInput!]
    specialRequirements: SpecialRequirementsInput
    specialInstructions: String
    paymentInfo: PaymentInfoInput
  }

  input UpdateTransferRequestStatusInput {
    status: TransferRequestStatus!
    notes: String
    rejectionReason: String
    cancellationReason: String
  }

  input AssignDriverInput {
    driverId: String!
    driverName: String!
    driverPhone: String!
    vehiclePlate: String!
    vehicleColor: String!
  }

  input UpdateTrackingInput {
    currentLocation: String!
    estimatedArrival: String!
    status: String!
  }

  input RateTransferInput {
    rating: Float!
    review: String
  }

  input TransferRequestFilter {
    status: TransferRequestStatus
    userId: String
    transferId: String
    dateRange: DateRangeInput
    pickupLocation: String
  }

  input DateRangeInput {
    start: String!
    end: String!
  }

  type TransferAvailability {
    available: Boolean!
    message: String!
    alternativeVehicles: [Transfer!]
  }

  extend type Query {
    transferRequest(id: ID!): TransferRequest
    transferRequests(filter: TransferRequestFilter, limit: Int = 10, offset: Int = 0): [TransferRequest!]!
    myTransferRequests(status: TransferRequestStatus, userId: String): [TransferRequest!]!
    transferRequestByNumber(requestNumber: String!): TransferRequest
    checkTransferAvailability(transferId: String!, date: String!, time: String!): TransferAvailability!
  }

  extend type Mutation {
    createTransferRequest(input: CreateTransferRequestInput!): TransferRequest!
    updateTransferRequestStatus(id: ID!, input: UpdateTransferRequestStatusInput!): TransferRequest!
    assignDriver(id: ID!, input: AssignDriverInput!): TransferRequest!
    updateTracking(id: ID!, input: UpdateTrackingInput!): TransferRequest!
    cancelTransferRequest(id: ID!, reason: String!): TransferRequest!
    completeTransferRequest(id: ID!, notes: String): TransferRequest!
    rateTransfer(id: ID!, input: RateTransferInput!): TransferRequest!
  }
`;