//schemas/cars/Car.schema.ts

import { gql } from 'apollo-server';

export const carTypeDefs = gql`
  type CarSpecifications {
    engine: String
    horsepower: String
    fuelCapacity: String
    baggage: String
  }

  input CarSpecificationsInput {
    engine: String
    horsepower: String
    fuelCapacity: String
    baggage: String
  }

  type SignedUploadUrl {
    url: String!
    params: SignedUploadParams!
  }

  type SignedUploadParams {
    api_key: String!
    timestamp: Int!
    signature: String!
    folder: String!
    resource_type: String!
  }

  input SignedUploadUrlsInput {
    num_files: Int!
    folder: String = "cars"
    resource_type: String = "image"
    allowed_formats: [String!] = ["jpg", "jpeg", "png", "gif"]
    max_file_size: Int = 5242880
  }

  type SignedUploadUrlsResponse {
    urls: [SignedUploadUrl!]!
    expire_in: Int!
  }

  type Car {
    id: ID!
    brand: String!
    model: String!
    year: Int!
    category: String!
    pricePerDay: Float!
    rating: Float!
    image: String!
    images: [String!]!
    seats: Int!
    transmission: String!
    fuelType: String!
    features: [String!]!
    available: Boolean!
    location: String!
    description: String
    specifications: CarSpecifications
    createdAt: String!
    updatedAt: String!
  }

  input CarInput {
    brand: String!
    model: String!
    year: Int!
    category: String!
    pricePerDay: Float!
    rating: Float
    image: String!
    images: [String!]!
    seats: Int!
    transmission: String!
    fuelType: String!
    features: [String!]!
    available: Boolean
    location: String!
    description: String
    specifications: CarSpecificationsInput
  }

  input CarFilter {
    brand: String
    category: String
    minPrice: Float
    maxPrice: Float
    minRating: Float
    location: String
    available: Boolean
    transmission: String
    fuelType: String
    minSeats: Int
  }

  type Query {
    cars(filter: CarFilter, limit: Int = 10, offset: Int = 0): [Car!]!
    car(id: ID!): Car
    carCategories: [String!]!
    carBrands: [String!]!
  }

  type Mutation {
    getSignedUploadUrls(input: SignedUploadUrlsInput!): SignedUploadUrlsResponse!
    createCar(input: CarInput!): Car!
    updateCar(id: ID!, input: CarInput!): Car!
    deleteCar(id: ID!): Boolean!
  }
`;