import { gql } from 'apollo-server';

export const supportTypeDefs = gql`
  type Subscriber {
    id: ID!
    email: String!
    status: String!
    subscribedAt: String!
  }

  type ContactMessage {
    id: ID!
    firstName: String!
    lastName: String!
    email: String!
    phone: String
    subject: String!
    message: String!
    status: String!
    createdAt: String!
  }

  input ContactMessageInput {
    firstName: String!
    lastName: String!
    email: String!
    phone: String
    subject: String!
    message: String!
  }

  type SystemStats {
    totalUsers: Int!
    totalCars: Int!
    totalProperties: Int!
    totalHotels: Int!
    totalTours: Int!
    totalTransfers: Int!
    totalSatisfiedTravelers: Int!
  }

  extend type Query {
    # Admin only
    getAllSubscribers: [Subscriber!]!
    getAllContactMessages: [ContactMessage!]!
    getContactMessageById(id: ID!): ContactMessage
    
    # Public
    getSystemStats: SystemStats!
  }

  extend type Mutation {
    subscribe(email: String!): Boolean!
    unsubscribe(email: String!): Boolean!
    createContactMessage(input: ContactMessageInput!): ContactMessage!
    updateContactMessageStatus(id: ID!, status: String!): ContactMessage!
  }
`;
