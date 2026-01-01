// src/schemas/Notification.schema.ts
import { gql } from 'apollo-server';

export const notificationTypeDefs = gql`
  type Notification {
    id: ID!
    userId: String!
    title: String!
    message: String!
    type: String!
    isRead: Boolean!
    link: String
    service: String
    createdAt: String!
    updatedAt: String!
  }

  type NotificationConnection {
    nodes: [Notification!]!
    totalCount: Int!
    unreadCount: Int!
  }

  input CreateNotificationInput {
    userId: String!
    title: String!
    message: String!
    type: String
    link: String
    service: String
  }

  extend type Query {
    notifications(limit: Int): NotificationConnection!
  }

  extend type Mutation {
    markNotificationAsRead(id: ID!): Notification!
    markAllNotificationsAsRead: Boolean!
    deleteNotification(id: ID!): Boolean!
  }
`;
