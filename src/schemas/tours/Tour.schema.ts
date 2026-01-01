import { gql } from 'apollo-server';

export const tourTypeDefs = gql`
  type TourGuide {
    name: String!
    rating: Float!
    specialties: [String!]!
  }

  input TourGuideInput {
    name: String!
    rating: Float!
    specialties: [String!]!
  }

  type ItineraryItem {
    time: String!
    activity: String!
    description: String!
  }

  input ItineraryItemInput {
    time: String!
    activity: String!
    description: String!
  }

  type Tour {
    id: ID!
    title: String!
    type: String!
    duration: String!
    price: Float!
    rating: Float!
    location: String!
    maxGroupSize: Int!
    difficulty: String!
    image: String!
    images: [String!]!
    highlights: [String!]!
    included: [String!]!
    excluded: [String!]!
    available: Boolean!
    description: String
    itinerary: [ItineraryItem!]!
    guide: TourGuide!
    category: String!
    createdAt: String!
    updatedAt: String!
  }

  input TourInput {
    title: String!
    type: String!
    duration: String!
    price: Float!
    rating: Float
    location: String!
    maxGroupSize: Int!
    difficulty: String!
    image: String!
    images: [String!]!
    highlights: [String!]!
    included: [String!]!
    excluded: [String!]!
    available: Boolean
    description: String
    itinerary: [ItineraryItemInput!]!
    guide: TourGuideInput!
    category: String!
  }

  input TourFilter {
    title: String
    type: String
    minPrice: Float
    maxPrice: Float
    minRating: Float
    location: String
    difficulty: String
    category: String
    available: Boolean
    maxGroupSize: Int
  }

  extend type Query {
    tours(filter: TourFilter, limit: Int = 10, offset: Int = 0): [Tour!]!
    tour(id: ID!): Tour
    tourTypes: [String!]!
    tourCategories: [String!]!
    tourLocations: [String!]!
  }

  extend type Mutation {
    createTour(input: TourInput!): Tour!
    updateTour(id: ID!, input: TourInput!): Tour!
    deleteTour(id: ID!): Boolean!
  }
`;