import { gql } from 'apollo-server';

export const commonTypeDefs = gql`
  # Common types and enums shared across all schemas
  # Note: User type is now defined in Auth.schema.ts
  
  enum Status {
    PENDING
    APPROVED
    REJECTED
    CANCELLED
  }
  
  enum BookingStatus {
    PENDING
    CONFIRMED
    CANCELLED
    COMPLETED
  }
  
  type Query {
    _: Boolean
  }
  
  type Mutation {
    _: Boolean
  }
  
  type Subscription {
    _: Boolean
  }
`;