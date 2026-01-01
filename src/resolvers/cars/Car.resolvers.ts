//resolvers/cars/Car.resolvers.ts

import { Car, ICar } from '../../models/cars/Car.model';
import cloudinary from '../../config/cloudinary';
import { ApolloError, UserInputError } from 'apollo-server';
import { requireAdmin } from '../admin/Admin.resolvers';

interface FilterInput {
  brand?: string;
  category?: string;
  location?: string;
  transmission?: string;
  fuelType?: string;
  available?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minSeats?: number;
}

interface QueryArgs {
  filter?: FilterInput;
  limit?: number;
  offset?: number;
}

interface Context {
  user?: { id: string; role: string };
}

const MAX_LIMIT = 100;
const validCategories = ['Economy', 'Compact', 'SUV', 'Luxury', 'Sports', 'Electric', 'Hybrid'];
const validTransmissions = ['Automatic', 'Manual'];
const validFuelTypes = ['Petrol', 'Diesel', 'Electric', 'Hybrid'];

const validateCarInput = (input: ICar) => {
  if (!input.brand || typeof input.brand !== 'string') {
    throw new UserInputError('Brand is required and must be a string');
  }
  if (!input.model || typeof input.model !== 'string') {
    throw new UserInputError('Model is required and must be a string');
  }
  if (!input.year || input.year < 1900 || input.year > new Date().getFullYear() + 5) {
    throw new UserInputError(`Year must be between 1900 and ${new Date().getFullYear() + 5}`);
  }
  if (!input.category || !validCategories.includes(input.category)) {
    throw new UserInputError(`Category must be one of: ${validCategories.join(', ')}`);
  }
  if (!input.pricePerDay || input.pricePerDay <= 0) {
    throw new UserInputError('Price per day must be a positive number');
  }
  if (!input.image || !/^https:\/\/res\.cloudinary\.com\/.*\.(jpg|jpeg|png|gif)$/.test(input.image)) {
    throw new UserInputError('Main image must be a valid Cloudinary URL');
  }
  if (input.images && input.images.some(img => !/^https:\/\/res\.cloudinary\.com\/.*\.(jpg|jpeg|png|gif)$/.test(img))) {
    throw new UserInputError('All images must be valid Cloudinary URLs');
  }
  if (!input.seats || input.seats <= 0 || input.seats > 20) {
    throw new UserInputError('Seats must be between 1 and 20');
  }
  if (!input.transmission || !validTransmissions.includes(input.transmission)) {
    throw new UserInputError(`Transmission must be one of: ${validTransmissions.join(', ')}`);
  }
  if (!input.fuelType || !validFuelTypes.includes(input.fuelType)) {
    throw new UserInputError(`Fuel type must be one of: ${validFuelTypes.join(', ')}`);
  }
  if (!input.location || typeof input.location !== 'string') {
    throw new UserInputError('Location is required and must be a string');
  }
  if (input.rating && (input.rating < 0 || input.rating > 5)) {
    throw new UserInputError('Rating must be between 0 and 5');
  }
};

export const carResolvers = {
  Query: {
    cars: async (_: any, { filter = {}, limit = 10, offset = 0 }: QueryArgs) => {
      try {
        if (limit > MAX_LIMIT) {
          throw new UserInputError(`Limit cannot exceed ${MAX_LIMIT}`);
        }
        const query: any = {};

        if (filter.brand) query.brand = { $regex: filter.brand, $options: 'i' };
        if (filter.category) query.category = filter.category;
        if (filter.location) query.location = { $regex: filter.location, $options: 'i' };
        if (filter.transmission) query.transmission = filter.transmission;
        if (filter.fuelType) query.fuelType = filter.fuelType;
        if (filter.available !== undefined) query.available = filter.available;

        if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
          query.pricePerDay = {};
          if (filter.minPrice !== undefined) query.pricePerDay.$gte = filter.minPrice;
          if (filter.maxPrice !== undefined) query.pricePerDay.$lte = filter.maxPrice;
        }

        if (filter.minRating !== undefined) {
          query.rating = { $gte: filter.minRating };
        }

        if (filter.minSeats !== undefined) {
          query.seats = { $gte: filter.minSeats };
        }

        return await Car.find(query)
          .sort({ createdAt: -1 })
          .limit(limit)
          .skip(offset);
      } catch (error) {
        throw new ApolloError('Failed to fetch cars', 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },

    car: async (_: any, { id }: { id: string }) => {
      try {
        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
          throw new UserInputError('Invalid car ID');
        }
        const car = await Car.findById(id);
        if (!car) {
          throw new UserInputError('Car not found');
        }
        return car;
      } catch (error) {
        throw new ApolloError('Failed to fetch car', 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },

    carCategories: async () => {
      try {
        return await Car.distinct('category');
      } catch (error) {
        throw new ApolloError('Failed to fetch categories', 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },

    carBrands: async () => {
      try {
        return await Car.distinct('brand');
      } catch (error) {
        throw new ApolloError('Failed to fetch brands', 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },
  },

  Mutation: {
    getSignedUploadUrls: async (_: any, { input }: { input: { num_files: number; folder?: string; resource_type?: string } }) => {
      try {
        const apiSecret = cloudinary.config().api_secret;
        if (!apiSecret || !cloudinary.config().api_key || !cloudinary.config().cloud_name) {
          throw new ApolloError('Cloudinary configuration is missing', 'CONFIG_ERROR');
        }
        const { num_files, folder = 'cars', resource_type = 'image' } = input;
        const urls: any[] = [];
        const baseUrl = `https://api.cloudinary.com/v1_1/${cloudinary.config().cloud_name}/${resource_type}/upload`;
        const expire_in = 3600;
        const upload_preset = 'car_upload_preset';

        for (let i = 0; i < num_files; i++) {
          const timestamp = Math.round(Date.now() / 1000);
          const params_to_sign = {
            timestamp,
            folder,
            upload_preset,
          };
          const signature = cloudinary.utils.api_sign_request(params_to_sign, apiSecret);
          urls.push({
            url: baseUrl,
            params: {
              api_key: cloudinary.config().api_key,
              timestamp,
              signature,
              folder,
              resource_type,
              upload_preset,
            },
          });
        }

        return { urls, expire_in };
      } catch (error) {
        throw new ApolloError('Failed to generate signed URLs', 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },

    createCar: async (_: any, { input }: { input: ICar }, context: Context) => {
      try {
        await requireAdmin(context, 'create', 'car');
        validateCarInput(input);
        const car = new Car(input);
        return await car.save();
      } catch (error: any) {
        if (error.extensions?.code === 'UNAUTHENTICATED' || error.extensions?.code === 'FORBIDDEN') {
          throw error;
        }
        console.error('Create car error:', error); // Log the error for debugging
        throw new ApolloError(`Failed to create car: ${error.message || 'Unknown error'}`, 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },

    updateCar: async (_: any, { id, input }: { id: string; input: ICar }, context: Context) => {
      try {
        await requireAdmin(context, 'update', 'car');
        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
          throw new UserInputError('Invalid car ID');
        }
        validateCarInput(input);
        const car = await Car.findByIdAndUpdate(id, input, { new: true });
        if (!car) {
          throw new UserInputError('Car not found');
        }
        return car;
      } catch (error: any) {
        if (error.extensions?.code === 'UNAUTHENTICATED' || error.extensions?.code === 'FORBIDDEN') {
          throw error;
        }
        throw new ApolloError('Failed to update car', 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },

    deleteCar: async (_: any, { id }: { id: string }, context: Context) => {
      try {
        await requireAdmin(context, 'delete', 'car');
        if (!id.match(/^[0-9a-fA-F]{24}$/)) {
          throw new UserInputError('Invalid car ID');
        }
        const car = await Car.findById(id);
        if (!car) {
          throw new UserInputError('Car not found');
        }
        await Car.findByIdAndDelete(id);
        return true; // Return Boolean to match schema
      } catch (error: any) {
        if (error.extensions?.code === 'UNAUTHENTICATED' || error.extensions?.code === 'FORBIDDEN') {
          throw error;
        }
        throw new ApolloError('Failed to delete car', 'INTERNAL_SERVER_ERROR', { originalError: error });
      }
    },
  },
};