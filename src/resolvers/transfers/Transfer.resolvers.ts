import { Transfer, ITransfer } from '../../models/transfers/Transfer.model';
import { ApolloError, UserInputError } from 'apollo-server';
import { requireAdmin } from '../admin/Admin.resolvers';

interface FilterInput {
  type?: string;
  vehicleType?: string;
  minPrice?: number;
  maxPrice?: number;
  from?: string;
  to?: string;
  available?: boolean;
  minPassengers?: number;
  childSeatAvailable?: boolean;
  wheelchairAccessible?: boolean;
  petFriendly?: boolean;
  instantConfirmation?: boolean;
}

interface TransferInput {
  type: string;
  vehicleType: string;
  from: string;
  to: string;
  duration: string;
  distance: string;
  price: number;
  pricingDetails?: {
    basePrice: number;
    perKmRate?: number;
    perMinuteRate?: number;
    surgeMultiplier?: number;
    taxPercentage?: number;
    totalPrice: number;
  };
  maxPassengers: number;
  maxLuggage: number;
  image: string;
  images: string[];
  features: string[];
  available?: boolean;
  description?: string;
  driver: {
    name: string;
    rating: number;
    experience: string;
    phone?: string;
    vehicleDetails?: {
      make?: string;
      model?: string;
      year?: number;
      color?: string;
      licensePlate?: string;
    };
  };
  instantConfirmation?: boolean;
  cancellationPolicy: string;
  childSeatAvailable?: boolean;
  wheelchairAccessible?: boolean;
  petFriendly?: boolean;
  category: string;
}

export const transferResolvers = {
  Query: {
    /**
     * Get all transfers with optional filtering
     */
    transfers: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: FilterInput; limit?: number; offset?: number }
    ): Promise<ITransfer[]> => {
      try {
        const query: any = {};

        if (filter) {
          if (filter.type) {
            query.type = filter.type;
          }
          if (filter.vehicleType) {
            query.vehicleType = filter.vehicleType;
          }
          if (filter.from) {
            query.from = { $regex: filter.from, $options: 'i' };
          }
          if (filter.to) {
            query.to = { $regex: filter.to, $options: 'i' };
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
          if (filter.available !== undefined) {
            query.available = filter.available;
          }
          if (filter.minPassengers !== undefined) {
            query.maxPassengers = { $gte: filter.minPassengers };
          }
          if (filter.childSeatAvailable !== undefined) {
            query.childSeatAvailable = filter.childSeatAvailable;
          }
          if (filter.wheelchairAccessible !== undefined) {
            query.wheelchairAccessible = filter.wheelchairAccessible;
          }
          if (filter.petFriendly !== undefined) {
            query.petFriendly = filter.petFriendly;
          }
          if (filter.instantConfirmation !== undefined) {
            query.instantConfirmation = filter.instantConfirmation;
          }
        }

        const transfers = await Transfer.find(query)
          .limit(limit)
          .skip(offset)
          .sort({ createdAt: -1 });

        return transfers;
      } catch (error: any) {
        console.error('Error fetching transfers:', error);
        throw new ApolloError(`Failed to fetch transfers: ${error.message}`, 'TRANSFERS_FETCH_ERROR');
      }
    },

    /**
     * Get single transfer by ID
     */
    transfer: async (_: any, { id }: { id: string }): Promise<ITransfer | null> => {
      try {
        const transfer = await Transfer.findById(id);
        
        if (!transfer) {
          throw new UserInputError('Transfer not found', {
            code: 'TRANSFER_NOT_FOUND'
          });
        }

        return transfer;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching transfer:', error);
        throw new ApolloError(`Failed to fetch transfer: ${error.message}`, 'TRANSFER_FETCH_ERROR');
      }
    },

    /**
     * Get all unique transfer types
     */
    transferTypes: async (): Promise<string[]> => {
      try {
        const types = await Transfer.distinct('type');
        return types.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching transfer types:', error);
        throw new ApolloError(`Failed to fetch transfer types: ${error.message}`, 'TYPES_FETCH_ERROR');
      }
    },

    /**
     * Get all unique vehicle types
     */
    transferVehicleTypes: async (): Promise<string[]> => {
      try {
        const vehicleTypes = await Transfer.distinct('vehicleType');
        return vehicleTypes.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching vehicle types:', error);
        throw new ApolloError(`Failed to fetch vehicle types: ${error.message}`, 'VEHICLE_TYPES_FETCH_ERROR');
      }
    },

    /**
     * Get all unique locations
     */
    transferLocations: async (): Promise<string[]> => {
      try {
        const fromLocations = await Transfer.distinct('from');
        const toLocations = await Transfer.distinct('to');
        const allLocations = [...new Set([...fromLocations, ...toLocations])];
        return allLocations.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching transfer locations:', error);
        throw new ApolloError(`Failed to fetch transfer locations: ${error.message}`, 'LOCATIONS_FETCH_ERROR');
      }
    },

    /**
     * Calculate transfer price based on route and vehicle
     */
    calculateTransferPrice: async (
      _: any,
      { from, to, vehicleType }: { from: string; to: string; vehicleType: string }
    ): Promise<any> => {
      try {
        // Find matching transfer or similar one
        const transfer = await Transfer.findOne({
          $or: [
            { from: { $regex: from, $options: 'i' }, to: { $regex: to, $options: 'i' }, vehicleType },
            { vehicleType }
          ]
        });

        if (!transfer) {
          // Return default pricing if no match found
          return {
            basePrice: 50,
            perKmRate: 1.5,
            perMinuteRate: 0.5,
            surgeMultiplier: 1.0,
            taxPercentage: 10,
            totalPrice: 55
          };
        }

        return transfer.pricingDetails || {
          basePrice: transfer.price,
          perKmRate: 1.5,
          perMinuteRate: 0.5,
          surgeMultiplier: 1.0,
          taxPercentage: 10,
          totalPrice: transfer.price * 1.1
        };
      } catch (error: any) {
        console.error('Error calculating transfer price:', error);
        throw new ApolloError(`Failed to calculate price: ${error.message}`, 'PRICE_CALCULATION_ERROR');
      }
    }
  },

  Mutation: {
    /**
     * Create a new transfer
     */
    createTransfer: async (_: any, { input }: { input: TransferInput }, context: any): Promise<ITransfer> => {
      try {
        await requireAdmin(context, 'create', 'transfer');
        // Validate required fields
        if (!input.from || !input.to || !input.type) {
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

        // Validate passenger capacity
        if (input.maxPassengers < 1) {
          throw new UserInputError('Must accommodate at least 1 passenger', {
            code: 'INVALID_PASSENGER_COUNT'
          });
        }

        // Validate driver rating
        if (input.driver.rating < 0 || input.driver.rating > 5) {
          throw new UserInputError('Driver rating must be between 0 and 5', {
            code: 'INVALID_DRIVER_RATING'
          });
        }

        const transfer = new Transfer(input);
        await transfer.save();

        console.log('✅ Transfer created successfully:', transfer.id);
        return transfer;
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
        console.error('Error creating transfer:', error);
        throw new ApolloError(`Failed to create transfer: ${error.message}`, 'TRANSFER_CREATE_ERROR');
      }
    },

    /**
     * Update an existing transfer
     */
    updateTransfer: async (
      _: any,
      { id, input }: { id: string; input: TransferInput },
      context: any
    ): Promise<ITransfer> => {
      try {
        await requireAdmin(context, 'update', 'transfer');
        // Validate price
        if (input.price !== undefined && input.price < 0) {
          throw new UserInputError('Price cannot be negative', {
            code: 'INVALID_PRICE'
          });
        }

        // Validate passenger capacity
        if (input.maxPassengers !== undefined && input.maxPassengers < 1) {
          throw new UserInputError('Must accommodate at least 1 passenger', {
            code: 'INVALID_PASSENGER_COUNT'
          });
        }

        // Validate driver rating
        if (input.driver?.rating !== undefined && (input.driver.rating < 0 || input.driver.rating > 5)) {
          throw new UserInputError('Driver rating must be between 0 and 5', {
            code: 'INVALID_DRIVER_RATING'
          });
        }

        const transfer = await Transfer.findByIdAndUpdate(
          id,
          { $set: input },
          { new: true, runValidators: true }
        );

        if (!transfer) {
          throw new UserInputError('Transfer not found', {
            code: 'TRANSFER_NOT_FOUND'
          });
        }

        console.log('✅ Transfer updated successfully:', transfer.id);
        return transfer;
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
        console.error('Error updating transfer:', error);
        throw new ApolloError(`Failed to update transfer: ${error.message}`, 'TRANSFER_UPDATE_ERROR');
      }
    },

    /**
     * Delete a transfer
     */
    deleteTransfer: async (_: any, { id }: { id: string }, context: any): Promise<boolean> => {
      try {
        await requireAdmin(context, 'delete', 'transfer');
        const transfer = await Transfer.findByIdAndDelete(id);

        if (!transfer) {
          throw new UserInputError('Transfer not found', {
            code: 'TRANSFER_NOT_FOUND'
          });
        }

        console.log('✅ Transfer deleted successfully:', id);
        return true;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error deleting transfer:', error);
        throw new ApolloError(`Failed to delete transfer: ${error.message}`, 'TRANSFER_DELETE_ERROR');
      }
    }
  }
};