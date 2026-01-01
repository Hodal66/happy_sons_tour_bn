import { gql } from 'apollo-server';

export const searchTypeDefs = gql`
  """
  Global Search Result - Enterprise-grade search across all entities
  """
  type SearchResult {
    """Unique identifier of the searched entity"""
    id: ID!
    
    """Entity type (HOTEL, TOUR, CAR, PROPERTY, TRANSFER, USER, etc.)"""
    entity: String!
    
    """Display label for the result"""
    label: String!
    
    """Additional context or preview text"""
    description: String
    
    """Navigation route for the entity"""
    route: String!
    
    """Roles allowed to access this entity"""
    allowedRoles: [String!]!
    
    """Additional metadata (prices, status, etc.)"""
    metadata: JSON
    
    """Relevance score (0-100)"""
    score: Int
  }

  extend type Query {
    """
    Global search across all entities.
    Returns role-aware, relevance-ranked results.
    Minimum query length: 2 characters
    """
    globalSearch(
      query: String!
      limit: Int
    ): [SearchResult]!
  }
`;
