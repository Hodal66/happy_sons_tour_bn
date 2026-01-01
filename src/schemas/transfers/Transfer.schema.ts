import { gql } from 'apollo-server';

export const transferTypeDefs = gql`
  type DriverInfo {
    name: String!
    rating: Float!
    experience: String!
    phone: String
    vehicleDetails: VehicleDetails
  }

  input DriverInfoInput {
    name: String!
    rating: Float!
    experience: String!
    phone: String
    vehicleDetails: VehicleDetailsInput
  }

  type VehicleDetails {
    make: String
    model: String
    year: Int
    color: String
    licensePlate: String
  }

  input VehicleDetailsInput {
    make: String
    model: String
    year: Int
    color: String
    licensePlate: String
  }

  type PricingDetails {
    basePrice: Float!
    perKmRate: Float
    perMinuteRate: Float
    surgeMultiplier: Float
    taxPercentage: Float
    totalPrice: Float!
  }

  input PricingDetailsInput {
    basePrice: Float!
    perKmRate: Float
    perMinuteRate: Float
    surgeMultiplier: Float
    taxPercentage: Float
    totalPrice: Float!
  }

  type Transfer {
    id: ID!
    type: String!
    vehicleType: String!
    from: String!
    to: String!
    duration: String!
    distance: String!
    price: Float!
    pricingDetails: PricingDetails
    maxPassengers: Int!
    maxLuggage: Int!
    image: String!
    images: [String!]!
    features: [String!]!
    available: Boolean!
    description: String
    driver: DriverInfo!
    instantConfirmation: Boolean!
    cancellationPolicy: String!
    childSeatAvailable: Boolean!
    wheelchairAccessible: Boolean!
    petFriendly: Boolean!
    category: String!
    createdAt: String!
    updatedAt: String!
  }

  input TransferInput {
    type: String!
    vehicleType: String!
    from: String!
    to: String!
    duration: String!
    distance: String!
    price: Float!
    pricingDetails: PricingDetailsInput
    maxPassengers: Int!
    maxLuggage: Int!
    image: String!
    images: [String!]!
    features: [String!]!
    available: Boolean
    description: String
    driver: DriverInfoInput!
    instantConfirmation: Boolean
    cancellationPolicy: String!
    childSeatAvailable: Boolean
    wheelchairAccessible: Boolean
    petFriendly: Boolean
    category: String!
  }

  input TransferFilter {
    type: String
    vehicleType: String
    minPrice: Float
    maxPrice: Float
    from: String
    to: String
    available: Boolean
    minPassengers: Int
    childSeatAvailable: Boolean
    wheelchairAccessible: Boolean
    petFriendly: Boolean
    instantConfirmation: Boolean
  }

  extend type Query {
    transfers(filter: TransferFilter, limit: Int = 10, offset: Int = 0): [Transfer!]!
    transfer(id: ID!): Transfer
    transferTypes: [String!]!
    transferVehicleTypes: [String!]!
    transferLocations: [String!]!
    calculateTransferPrice(from: String!, to: String!, vehicleType: String!): PricingDetails!
  }

  extend type Mutation {
    createTransfer(input: TransferInput!): Transfer!
    updateTransfer(id: ID!, input: TransferInput!): Transfer!
    deleteTransfer(id: ID!): Boolean!
  }
`;