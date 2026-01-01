import { gql } from 'apollo-server';

export const propertyRequestTypeDefs = gql`
  type BuyerInfo {
    fullName: String!
    email: String!
    phone: String!
    countryCode: String!
    currentAddress: String
    employmentStatus: String
    annualIncome: Float
    preApproved: Boolean
  }

  input BuyerInfoInput {
    fullName: String!
    email: String!
    phone: String!
    countryCode: String!
    currentAddress: String
    employmentStatus: String
    annualIncome: Float
    preApproved: Boolean
  }

  type PropertyInquiryDetails {
    propertyId: String!
    propertyTitle: String!
    propertyType: String!
    listingType: String!
    inquiryType: String!
    interestedPrice: Float
    proposedPrice: Float
    preferredMoveInDate: String
    leaseDuration: Int
    numberOfOccupants: Int
    hasChildren: Boolean
    hasPets: Boolean
    petDetails: String
  }

  input PropertyInquiryDetailsInput {
    propertyId: String!
    propertyTitle: String!
    propertyType: String!
    listingType: String!
    inquiryType: String!
    interestedPrice: Float
    proposedPrice: Float
    preferredMoveInDate: String
    leaseDuration: Int
    numberOfOccupants: Int
    hasChildren: Boolean
    hasPets: Boolean
    petDetails: String
  }

  type ViewingAppointment {
    date: String!
    time: String!
    duration: Int!
    status: String!
    notes: String
    confirmedAt: String
  }

  input ViewingAppointmentInput {
    date: String!
    time: String!
    duration: Int
    notes: String
  }

  type FinancialInfo {
    preApprovalLetter: Boolean
    preApprovalAmount: Float
    downPaymentAmount: Float
    mortgagePreApproved: Boolean
    financingType: String
    bankName: String
    loanOfficerName: String
    loanOfficerContact: String
  }

  input FinancialInfoInput {
    preApprovalLetter: Boolean
    preApprovalAmount: Float
    downPaymentAmount: Float
    mortgagePreApproved: Boolean
    financingType: String
    bankName: String
    loanOfficerName: String
    loanOfficerContact: String
  }

  type OfferDetails {
    offerAmount: Float
    earnestMoney: Float
    closingDate: String
    contingencies: [String!]
    additionalTerms: String
    offerExpiryDate: String
    submittedAt: String
  }

  input OfferDetailsInput {
    offerAmount: Float!
    earnestMoney: Float
    closingDate: String!
    contingencies: [String!]
    additionalTerms: String
    offerExpiryDate: String
  }

  type DocumentInfo {
    idVerification: Boolean
    proofOfIncome: Boolean
    creditReport: Boolean
    employmentVerification: Boolean
    bankStatements: Boolean
    rentalHistory: Boolean
    references: [String!]
  }

  input DocumentInfoInput {
    idVerification: Boolean
    proofOfIncome: Boolean
    creditReport: Boolean
    employmentVerification: Boolean
    bankStatements: Boolean
    rentalHistory: Boolean
    references: [String!]
  }

  enum PropertyRequestStatus {
    INQUIRY
    VIEWING_SCHEDULED
    VIEWING_COMPLETED
    OFFER_SUBMITTED
    OFFER_ACCEPTED
    OFFER_REJECTED
    UNDER_NEGOTIATION
    PENDING_APPROVAL
    APPROVED
    CONTRACT_SIGNED
    COMPLETED
    CANCELLED
    REJECTED
  }

  enum InquiryType {
    VIEWING_REQUEST
    INFORMATION_REQUEST
    OFFER_SUBMISSION
    RENTAL_APPLICATION
    GENERAL_INQUIRY
  }

  type PropertyRequest {
    id: ID!
    userId: String
    propertyInquiryDetails: PropertyInquiryDetails!
    buyerInfo: BuyerInfo!
    viewingAppointments: [ViewingAppointment!]
    financialInfo: FinancialInfo
    offerDetails: OfferDetails
    documentInfo: DocumentInfo
    specialRequirements: String
    status: PropertyRequestStatus!
    requestNumber: String!
    agentNotes: String
    internalNotes: String
    createdAt: String!
    updatedAt: String!
    scheduledAt: String
    viewedAt: String
    offerSubmittedAt: String
    approvedAt: String
    rejectedAt: String
    rejectionReason: String
    completedAt: String
    cancelledAt: String
    cancellationReason: String
    contractSignedAt: String
    rating: Float
    review: String
  }

  input CreatePropertyRequestInput {
    propertyInquiryDetails: PropertyInquiryDetailsInput!
    buyerInfo: BuyerInfoInput!
    viewingAppointments: [ViewingAppointmentInput!]
    financialInfo: FinancialInfoInput
    offerDetails: OfferDetailsInput
    documentInfo: DocumentInfoInput
    specialRequirements: String
  }

  input UpdatePropertyRequestStatusInput {
    status: PropertyRequestStatus!
    agentNotes: String
    rejectionReason: String
    cancellationReason: String
  }

  input UpdateViewingAppointmentInput {
    appointmentIndex: Int!
    status: String!
    notes: String
  }

  input RatePropertyExperienceInput {
    rating: Float!
    review: String
  }

  input PropertyRequestFilter {
    status: PropertyRequestStatus
    userId: String
    propertyId: String
    inquiryType: String
    dateRange: DateRangeInput
    listingType: String
  }

  input DateRangeInput {
    start: String!
    end: String!
  }

  type PropertyAvailability {
    available: Boolean!
    nextAvailableDate: String
    conflictingRequests: [PropertyRequest!]!
    message: String!
  }

  extend type Query {
    propertyRequest(id: ID!): PropertyRequest
    propertyRequests(filter: PropertyRequestFilter, limit: Int = 10, offset: Int = 0): [PropertyRequest!]!
    myPropertyRequests(status: PropertyRequestStatus, userId: String): [PropertyRequest!]!
    propertyRequestByNumber(requestNumber: String!): PropertyRequest
    checkPropertyAvailability(propertyId: String!, date: String!): PropertyAvailability!
    getViewingSlots(propertyId: String!, date: String!): [String!]!
  }

  extend type Mutation {
    createPropertyRequest(input: CreatePropertyRequestInput!): PropertyRequest!
    updatePropertyRequestStatus(id: ID!, input: UpdatePropertyRequestStatusInput!): PropertyRequest!
    updateViewingAppointment(id: ID!, input: UpdateViewingAppointmentInput!): PropertyRequest!
    submitOffer(id: ID!, input: OfferDetailsInput!): PropertyRequest!
    acceptOffer(id: ID!, notes: String): PropertyRequest!
    rejectOffer(id: ID!, reason: String!): PropertyRequest!
    cancelPropertyRequest(id: ID!, reason: String!): PropertyRequest!
    completePropertyRequest(id: ID!, notes: String): PropertyRequest!
    ratePropertyExperience(id: ID!, input: RatePropertyExperienceInput!): PropertyRequest!
  }
`;