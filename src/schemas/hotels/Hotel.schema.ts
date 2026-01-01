import { gql } from 'apollo-server';

export const hotelTypeDefs = gql`
  type HotelAmenities {
    wifi: Boolean
    parking: Boolean
    pool: Boolean
    gym: Boolean
    restaurant: Boolean
    roomService: Boolean
    spa: Boolean
    airportShuttle: Boolean
  }

  input HotelAmenitiesInput {
    wifi: Boolean
    parking: Boolean
    pool: Boolean
    gym: Boolean
    restaurant: Boolean
    roomService: Boolean
    spa: Boolean
    airportShuttle: Boolean
  }

  type RoomDetails {
    bedType: String
    roomSize: String
    maxGuests: Int
    bathrooms: Int
  }

  input RoomDetailsInput {
    bedType: String
    roomSize: String
    maxGuests: Int
    bathrooms: Int
  }

  type Hotel {
    id: ID!
    name: String!
    location: String!
    city: String!
    country: String!
    address: String!
    category: String!
    pricePerNight: Float!
    rating: Float!
    image: String!
    images: [String!]!
    rooms: Int!
    amenities: HotelAmenities!
    roomDetails: RoomDetails!
    features: [String!]!
    available: Boolean!
    description: String
    createdAt: String!
    updatedAt: String!
  }

  input HotelInput {
    name: String!
    location: String!
    city: String!
    country: String!
    address: String!
    category: String!
    pricePerNight: Float!
    rating: Float
    image: String!
    images: [String!]!
    rooms: Int!
    amenities: HotelAmenitiesInput!
    roomDetails: RoomDetailsInput!
    features: [String!]!
    available: Boolean
    description: String
  }

  input HotelFilter {
    name: String
    category: String
    minPrice: Float
    maxPrice: Float
    minRating: Float
    location: String
    city: String
    country: String
    available: Boolean
    minRooms: Int
  }

  extend type Query {
    hotels(filter: HotelFilter, limit: Int = 10, offset: Int = 0): [Hotel!]!
    hotel(id: ID!): Hotel
    hotelCategories: [String!]!
    hotelCities: [String!]!
  }

  extend type Mutation {
    createHotel(input: HotelInput!): Hotel!
    updateHotel(id: ID!, input: HotelInput!): Hotel!
    deleteHotel(id: ID!): Boolean!
  }
`;
