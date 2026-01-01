import { Hotel, IHotel } from '../../models/hotels/Hotel.model';
import cloudinary from '../../config/cloudinary';
import { ApolloError, UserInputError } from 'apollo-server';
import { requireAdmin } from '../admin/Admin.resolvers';

interface FilterInput {
  name?: string;
  category?: string;
  location?: string;
  city?: string;
  country?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  available?: boolean;
  minRooms?: number;
}

interface HotelInput {
  name: string;
  location: string;
  city: string;
  country: string;
  address: string;
  category: string;
  pricePerNight: number;
  rating?: number;
  image: string;
  images: string[];
  rooms: number;
  amenities: {
    wifi?: boolean;
    parking?: boolean;
    pool?: boolean;
    gym?: boolean;
    restaurant?: boolean;
    roomService?: boolean;
    spa?: boolean;
    airportShuttle?: boolean;
  };
  roomDetails: {
    bedType?: string;
    roomSize?: string;
    maxGuests?: number;
    bathrooms?: number;
  };
  features: string[];
  available?: boolean;
  description?: string;
}

interface SignedUploadUrlsInput {
  num_files: number;
  folder?: string;
  resource_type?: string;
  allowed_formats?: string[];
  max_file_size?: number;
}

export const hotelResolvers = {
  Query: {
    hotels: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: FilterInput; limit?: number; offset?: number }
    ): Promise<IHotel[]> => {
      try {
        const query: any = {};

        if (filter) {
          if (filter.name) {
            query.$text = { $search: filter.name };
          }
          if (filter.category) {
            query.category = filter.category;
          }
          if (filter.location) {
            query.location = { $regex: filter.location, $options: 'i' };
          }
          if (filter.city) {
            query.city = { $regex: filter.city, $options: 'i' };
          }
          if (filter.country) {
            query.country = { $regex: filter.country, $options: 'i' };
          }
          if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
            query.pricePerNight = {};
            if (filter.minPrice !== undefined) {
              query.pricePerNight.$gte = filter.minPrice;
            }
            if (filter.maxPrice !== undefined) {
              query.pricePerNight.$lte = filter.maxPrice;
            }
          }
          if (filter.minRating !== undefined) {
            query.rating = { $gte: filter.minRating };
          }
          if (filter.available !== undefined) {
            query.available = filter.available;
          }
          if (filter.minRooms !== undefined) {
            query.rooms = { $gte: filter.minRooms };
          }
        }

        const hotels = await Hotel.find(query)
          .limit(limit)
          .skip(offset)
          .sort({ createdAt: -1 });

        return hotels;
      } catch (error: any) {
        console.error('Error fetching hotels:', error);
        throw new ApolloError(`Failed to fetch hotels: ${error.message}`, 'HOTELS_FETCH_ERROR');
      }
    },

    hotel: async (_: any, { id }: { id: string }): Promise<IHotel | null> => {
      try {
        const hotel = await Hotel.findById(id);
        
        if (!hotel) {
          throw new UserInputError('Hotel not found', {
            code: 'HOTEL_NOT_FOUND'
          });
        }

        return hotel;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching hotel:', error);
        throw new ApolloError(`Failed to fetch hotel: ${error.message}`, 'HOTEL_FETCH_ERROR');
      }
    },

    hotelCategories: async (): Promise<string[]> => {
      try {
        const categories = await Hotel.distinct('category');
        return categories.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching hotel categories:', error);
        throw new ApolloError(`Failed to fetch hotel categories: ${error.message}`, 'CATEGORIES_FETCH_ERROR');
      }
    },

    hotelCities: async (): Promise<string[]> => {
      try {
        const cities = await Hotel.distinct('city');
        return cities.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching hotel cities:', error);
        throw new ApolloError(`Failed to fetch hotel cities: ${error.message}`, 'CITIES_FETCH_ERROR');
      }
    }
  },

  Mutation: {
    getSignedUploadUrls: async (
      _: any,
      { input }: { input: SignedUploadUrlsInput },
      context: any
    ): Promise<{ urls: any[]; expire_in: number }> => {
      try {
        await requireAdmin(context, 'create', 'hotel');
        const {
          num_files,
          folder = 'hotels',
          resource_type = 'image',
          allowed_formats = ['jpg', 'jpeg', 'png', 'gif'],
          max_file_size = 5242880
        } = input;

        if (num_files < 1 || num_files > 10) {
          throw new UserInputError('Number of files must be between 1 and 10', {
            code: 'INVALID_FILE_COUNT'
          });
        }

        if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
          throw new ApolloError('Cloudinary configuration is missing', 'CLOUDINARY_CONFIG_ERROR');
        }

        const timestamp = Math.round(Date.now() / 1000);
        const urls = [];

        for (let i = 0; i < num_files; i++) {
          const params: any = {
            timestamp,
            folder,
            resource_type,
          };

          const signature = cloudinary.utils.api_sign_request(
            params,
            process.env.CLOUDINARY_API_SECRET
          );

          urls.push({
            url: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${resource_type}/upload`,
            params: {
              api_key: process.env.CLOUDINARY_API_KEY,
              timestamp,
              signature,
              folder,
              resource_type
            }
          });
        }

        return {
          urls,
          expire_in: 3600
        };
      } catch (error: any) {
        if (error instanceof UserInputError || error instanceof ApolloError) {
          throw error;
        }
        console.error('Error generating signed upload URLs:', error);
        throw new ApolloError(`Failed to generate signed upload URLs: ${error.message}`, 'UPLOAD_URL_ERROR');
      }
    },

    createHotel: async (_: any, { input }: { input: HotelInput }, context: any): Promise<IHotel> => {
      try {
        await requireAdmin(context, 'create', 'hotel');
        if (!input.name || !input.location || !input.city || !input.country) {
          throw new UserInputError('Missing required fields', {
            code: 'MISSING_REQUIRED_FIELDS'
          });
        }

        if (input.pricePerNight < 0) {
          throw new UserInputError('Price per night cannot be negative', {
            code: 'INVALID_PRICE'
          });
        }

        if (input.rating !== undefined && (input.rating < 0 || input.rating > 5)) {
          throw new UserInputError('Rating must be between 0 and 5', {
            code: 'INVALID_RATING'
          });
        }

        if (input.rooms < 1) {
          throw new UserInputError('Must have at least 1 room', {
            code: 'INVALID_ROOM_COUNT'
          });
        }

        const hotel = new Hotel(input);
        await hotel.save();

        console.log('Hotel created successfully:', hotel.id);
        return hotel;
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
        console.error('Error creating hotel:', error);
        throw new ApolloError(`Failed to create hotel: ${error.message}`, 'HOTEL_CREATE_ERROR');
      }
    },

    updateHotel: async (
      _: any,
      { id, input }: { id: string; input: HotelInput },
      context: any
    ): Promise<IHotel> => {
      try {
        await requireAdmin(context, 'update', 'hotel');
        if (input.pricePerNight !== undefined && input.pricePerNight < 0) {
          throw new UserInputError('Price per night cannot be negative', {
            code: 'INVALID_PRICE'
          });
        }

        if (input.rating !== undefined && (input.rating < 0 || input.rating > 5)) {
          throw new UserInputError('Rating must be between 0 and 5', {
            code: 'INVALID_RATING'
          });
        }

        if (input.rooms !== undefined && input.rooms < 1) {
          throw new UserInputError('Must have at least 1 room', {
            code: 'INVALID_ROOM_COUNT'
          });
        }

        const hotel = await Hotel.findByIdAndUpdate(
          id,
          { $set: input },
          { new: true, runValidators: true }
        );

        if (!hotel) {
          throw new UserInputError('Hotel not found', {
            code: 'HOTEL_NOT_FOUND'
          });
        }

        console.log('Hotel updated successfully:', hotel.id);
        return hotel;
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
        console.error('Error updating hotel:', error);
        throw new ApolloError(`Failed to update hotel: ${error.message}`, 'HOTEL_UPDATE_ERROR');
      }
    },

    deleteHotel: async (_: any, { id }: { id: string }, context: any): Promise<boolean> => {
      try {
        await requireAdmin(context, 'delete', 'hotel');
        const hotel = await Hotel.findByIdAndDelete(id);

        if (!hotel) {
          throw new UserInputError('Hotel not found', {
            code: 'HOTEL_NOT_FOUND'
          });
        }

        console.log('Hotel deleted successfully:', id);
        return true;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error deleting hotel:', error);
        throw new ApolloError(`Failed to delete hotel: ${error.message}`, 'HOTEL_DELETE_ERROR');
      }
    }
  }
};