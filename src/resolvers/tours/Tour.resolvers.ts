import { Tour, ITour } from '../../models/tours/Tour.model';
import cloudinary from '../../config/cloudinary';
import { ApolloError, UserInputError } from 'apollo-server';
import { requireAdmin } from '../admin/Admin.resolvers';

interface FilterInput {
  title?: string;
  type?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  location?: string;
  difficulty?: string;
  category?: string;
  available?: boolean;
  maxGroupSize?: number;
}

interface TourInput {
  title: string;
  type: string;
  duration: string;
  price: number;
  rating?: number;
  location: string;
  maxGroupSize: number;
  difficulty: string;
  image: string;
  images: string[];
  highlights: string[];
  included: string[];
  excluded: string[];
  available?: boolean;
  description?: string;
  itinerary: Array<{
    time: string;
    activity: string;
    description: string;
  }>;
  guide: {
    name: string;
    rating: number;
    specialties: string[];
  };
  category: string;
}

export const tourResolvers = {
  Query: {
    /**
     * Get all tours with optional filtering
     */
    tours: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: FilterInput; limit?: number; offset?: number }
    ): Promise<ITour[]> => {
      try {
        const query: any = {};

        if (filter) {
          if (filter.title) {
            query.$text = { $search: filter.title };
          }
          if (filter.type) {
            query.type = filter.type;
          }
          if (filter.location) {
            query.location = { $regex: filter.location, $options: 'i' };
          }
          if (filter.difficulty) {
            query.difficulty = filter.difficulty;
          }
          if (filter.category) {
            query.category = filter.category;
          }
          if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
            query.price = {};
            if (filter.minPrice !== undefined) {
              query.price.$gte = filter.minPrice;
            }
            if (filter.maxPrice !== undefined) {
              query.price.$lte = filter.maxPrice;
            }
          }
          if (filter.minRating !== undefined) {
            query.rating = { $gte: filter.minRating };
          }
          if (filter.available !== undefined) {
            query.available = filter.available;
          }
          if (filter.maxGroupSize !== undefined) {
            query.maxGroupSize = { $gte: filter.maxGroupSize };
          }
        }

        const tours = await Tour.find(query)
          .limit(limit)
          .skip(offset)
          .sort({ createdAt: -1 });

        return tours;
      } catch (error: any) {
        console.error('Error fetching tours:', error);
        throw new ApolloError(`Failed to fetch tours: ${error.message}`, 'TOURS_FETCH_ERROR');
      }
    },

    /**
     * Get single tour by ID
     */
    tour: async (_: any, { id }: { id: string }): Promise<ITour | null> => {
      try {
        const tour = await Tour.findById(id);
        
        if (!tour) {
          throw new UserInputError('Tour not found', {
            code: 'TOUR_NOT_FOUND'
          });
        }

        return tour;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching tour:', error);
        throw new ApolloError(`Failed to fetch tour: ${error.message}`, 'TOUR_FETCH_ERROR');
      }
    },

    /**
     * Get all unique tour types
     */
    tourTypes: async (): Promise<string[]> => {
      try {
        const types = await Tour.distinct('type');
        return types.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching tour types:', error);
        throw new ApolloError(`Failed to fetch tour types: ${error.message}`, 'TYPES_FETCH_ERROR');
      }
    },

    /**
     * Get all unique tour categories
     */
    tourCategories: async (): Promise<string[]> => {
      try {
        const categories = await Tour.distinct('category');
        return categories.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching tour categories:', error);
        throw new ApolloError(`Failed to fetch tour categories: ${error.message}`, 'CATEGORIES_FETCH_ERROR');
      }
    },

    /**
     * Get all unique tour locations
     */
    tourLocations: async (): Promise<string[]> => {
      try {
        const locations = await Tour.distinct('location');
        return locations.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching tour locations:', error);
        throw new ApolloError(`Failed to fetch tour locations: ${error.message}`, 'LOCATIONS_FETCH_ERROR');
      }
    }
  },

  Mutation: {
    /**
     * Create a new tour
     */
    createTour: async (_: any, { input }: { input: TourInput }, context: any): Promise<ITour> => {
      try {
        await requireAdmin(context, 'create', 'tour');
        // Validate required fields
        if (!input.title || !input.type || !input.location) {
          throw new UserInputError('Missing required fields', {
            code: 'MISSING_REQUIRED_FIELDS'
          });
        }

        // Validate price
        if (input.price < 0) {
          throw new UserInputError('Price cannot be negative', {
            code: 'INVALID_PRICE'
          });
        }

        // Validate rating
        if (input.rating !== undefined && (input.rating < 0 || input.rating > 5)) {
          throw new UserInputError('Rating must be between 0 and 5', {
            code: 'INVALID_RATING'
          });
        }

        // Validate group size
        if (input.maxGroupSize < 1) {
          throw new UserInputError('Maximum group size must be at least 1', {
            code: 'INVALID_GROUP_SIZE'
          });
        }

        const tour = new Tour(input);
        await tour.save();

        console.log('✅ Tour created successfully:', tour.id);
        return tour;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        if (error.name === 'ValidationError') {
          const validationErrors = Object.values(error.errors).map((err: any) => err.message);
          throw new UserInputError(`Validation error: ${validationErrors.join(', ')}`, {
            code: 'VALIDATION_ERROR',
            errors: error.errors
          });
        }
        console.error('Error creating tour:', error);
        throw new ApolloError(`Failed to create tour: ${error.message}`, 'TOUR_CREATE_ERROR');
      }
    },

    /**
     * Update an existing tour
     */
    updateTour: async (
      _: any,
      { id, input }: { id: string; input: TourInput },
      context: any
    ): Promise<ITour> => {
      try {
        await requireAdmin(context, 'update', 'tour');
        // Validate price
        if (input.price !== undefined && input.price < 0) {
          throw new UserInputError('Price cannot be negative', {
            code: 'INVALID_PRICE'
          });
        }

        // Validate rating
        if (input.rating !== undefined && (input.rating < 0 || input.rating > 5)) {
          throw new UserInputError('Rating must be between 0 and 5', {
            code: 'INVALID_RATING'
          });
        }

        // Validate group size
        if (input.maxGroupSize !== undefined && input.maxGroupSize < 1) {
          throw new UserInputError('Maximum group size must be at least 1', {
            code: 'INVALID_GROUP_SIZE'
          });
        }

        const tour = await Tour.findByIdAndUpdate(
          id,
          { $set: input },
          { new: true, runValidators: true }
        );

        if (!tour) {
          throw new UserInputError('Tour not found', {
            code: 'TOUR_NOT_FOUND'
          });
        }

        console.log('✅ Tour updated successfully:', tour.id);
        return tour;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        if (error.name === 'ValidationError') {
          const validationErrors = Object.values(error.errors).map((err: any) => err.message);
          throw new UserInputError(`Validation error: ${validationErrors.join(', ')}`, {
            code: 'VALIDATION_ERROR',
            errors: error.errors
          });
        }
        console.error('Error updating tour:', error);
        throw new ApolloError(`Failed to update tour: ${error.message}`, 'TOUR_UPDATE_ERROR');
      }
    },

    /**
     * Delete a tour
     */
    deleteTour: async (_: any, { id }: { id: string }, context: any): Promise<boolean> => {
      try {
        await requireAdmin(context, 'delete', 'tour');
        const tour = await Tour.findByIdAndDelete(id);

        if (!tour) {
          throw new UserInputError('Tour not found', {
            code: 'TOUR_NOT_FOUND'
          });
        }

        console.log('✅ Tour deleted successfully:', id);
        return true;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error deleting tour:', error);
        throw new ApolloError(`Failed to delete tour: ${error.message}`, 'TOUR_DELETE_ERROR');
      }
    }
  }
};