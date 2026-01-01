import { gql } from 'apollo-server';

export const propertyTypeDefs = gql`
  type AgentInfo {
    name: String!
    phone: String!
    email: String!
    licenseNumber: String
    experience: String
    rating: Float
    profileImage: String
  }

  input AgentInfoInput {
    name: String!
    phone: String!
    email: String!
    licenseNumber: String
    experience: String
    rating: Float
    profileImage: String
  }

  type PropertyLocation {
    address: String!
    city: String!
    state: String!
    zipCode: String!
    country: String!
    neighborhood: String
    coordinates: Coordinates
  }

  input PropertyLocationInput {
    address: String!
    city: String!
    state: String!
    zipCode: String!
    country: String!
    neighborhood: String
    coordinates: CoordinatesInput
  }

  type Coordinates {
    latitude: Float
    longitude: Float
  }

  input CoordinatesInput {
    latitude: Float
    longitude: Float
  }

  type PropertyFinancials {
    price: Float!
    pricePerSqft: Float
    propertyTax: Float
    hoaFees: Float
    maintenanceFee: Float
    insurance: Float
    downPaymentMin: Float
    estimatedMortgage: Float
  }

  input PropertyFinancialsInput {
    price: Float!
    pricePerSqft: Float
    propertyTax: Float
    hoaFees: Float
    maintenanceFee: Float
    insurance: Float
    downPaymentMin: Float
    estimatedMortgage: Float
  }

  type PropertyDetails {
    bedrooms: Int!
    bathrooms: Float!
    area: Int!
    lotSize: Int
    yearBuilt: Int
    parkingSpaces: Int
    floors: Int
    floorNumber: Int
    propertyAge: Int
  }

  input PropertyDetailsInput {
    bedrooms: Int!
    bathrooms: Float!
    area: Int!
    lotSize: Int
    yearBuilt: Int
    parkingSpaces: Int
    floors: Int
    floorNumber: Int
    propertyAge: Int
  }

  type OpenHouse {
    date: String!
    startTime: String!
    endTime: String!
    description: String
  }

  input OpenHouseInput {
    date: String!
    startTime: String!
    endTime: String!
    description: String
  }

  enum PropertyStatus {
    AVAILABLE
    PENDING
    SOLD
    RENTED
    OFF_MARKET
  }

  enum ListingType {
    SALE
    RENT
    LEASE
  }

  enum FurnishingStatus {
    FURNISHED
    SEMI_FURNISHED
    UNFURNISHED
  }

  type Property {
    id: ID!
    title: String!
    type: String!
    listingType: ListingType!
    status: PropertyStatus!
    description: String
    location: PropertyLocation!
    financials: PropertyFinancials!
    details: PropertyDetails!
    features: [String!]!
    amenities: [String!]!
    utilities: [String!]!
    image: String!
    images: [String!]!
    floorPlans: [String!]
    virtualTourUrl: String
    videoUrl: String
    furnishingStatus: FurnishingStatus
    petPolicy: String
    smokingAllowed: Boolean!
    agent: AgentInfo!
    openHouses: [OpenHouse!]
    rating: Float!
    views: Int!
    favorites: Int!
    available: Boolean!
    verifiedListing: Boolean!
    category: String!
    createdAt: String!
    updatedAt: String!
  }

  input PropertyInput {
    title: String!
    type: String!
    listingType: ListingType!
    status: PropertyStatus
    description: String
    location: PropertyLocationInput!
    financials: PropertyFinancialsInput!
    details: PropertyDetailsInput!
    features: [String!]!
    amenities: [String!]!
    utilities: [String!]!
    image: String!
    images: [String!]!
    floorPlans: [String!]
    virtualTourUrl: String
    videoUrl: String
    furnishingStatus: FurnishingStatus
    petPolicy: String
    smokingAllowed: Boolean
    agent: AgentInfoInput!
    openHouses: [OpenHouseInput!]
    rating: Float
    available: Boolean
    verifiedListing: Boolean
    category: String!
  }

  input PropertyFilter {
    type: String
    listingType: ListingType
    status: PropertyStatus
    minPrice: Float
    maxPrice: Float
    minBedrooms: Int
    maxBedrooms: Int
    minBathrooms: Float
    maxBathrooms: Float
    minArea: Int
    maxArea: Int
    city: String
    state: String
    neighborhood: String
    furnishingStatus: FurnishingStatus
    petPolicy: String
    parkingSpaces: Int
    available: Boolean
    verifiedListing: Boolean
  }

  extend type Query {
    properties(filter: PropertyFilter, limit: Int = 10, offset: Int = 0): [Property!]!
    property(id: ID!): Property
    propertyTypes: [String!]!
    propertyCities: [String!]!
    propertyNeighborhoods(city: String!): [String!]!
    calculateMortgage(price: Float!, downPayment: Float!, interestRate: Float!, years: Int!): MortgageCalculation!
  }

  extend type Mutation {
    createProperty(input: PropertyInput!): Property!
    updateProperty(id: ID!, input: PropertyInput!): Property!
    deleteProperty(id: ID!): Boolean!
    incrementPropertyViews(id: ID!): Property!
    togglePropertyFavorite(id: ID!): Property!
  }

  type MortgageCalculation {
    monthlyPayment: Float!
    totalPayment: Float!
    totalInterest: Float!
    downPaymentAmount: Float!
    loanAmount: Float!
  }
`;