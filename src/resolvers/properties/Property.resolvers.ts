import { Property, IProperty } from '../../models/properties/Property.model';
import { ApolloError, UserInputError } from 'apollo-server';
import { requireAdmin } from '../admin/Admin.resolvers';

interface FilterInput {
  type?: string;
  listingType?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  maxBedrooms?: number;
  minBathrooms?: number;
  maxBathrooms?: number;
  minArea?: number;
  maxArea?: number;
  city?: string;
  state?: string;
  neighborhood?: string;
  furnishingStatus?: string;
  petPolicy?: string;
  parkingSpaces?: number;
  available?: boolean;
  verifiedListing?: boolean;
}

interface PropertyInput {
  title: string;
  type: string;
  listingType: string;
  status?: string;
  description?: string;
  location: {
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    neighborhood?: string;
    coordinates?: {
      latitude?: number;
      longitude?: number;
    };
  };
  financials: {
    price: number;
    pricePerSqft?: number;
    propertyTax?: number;
    hoaFees?: number;
    maintenanceFee?: number;
    insurance?: number;
    downPaymentMin?: number;
    estimatedMortgage?: number;
  };
  details: {
    bedrooms: number;
    bathrooms: number;
    area: number;
    lotSize?: number;
    yearBuilt?: number;
    parkingSpaces?: number;
    floors?: number;
    floorNumber?: number;
    propertyAge?: number;
  };
  features: string[];
  amenities: string[];
  utilities: string[];
  image: string;
  images: string[];
  floorPlans?: string[];
  virtualTourUrl?: string;
  videoUrl?: string;
  furnishingStatus?: string;
  petPolicy?: string;
  smokingAllowed?: boolean;
  agent: {
    name: string;
    phone: string;
    email: string;
    licenseNumber?: string;
    experience?: string;
    rating?: number;
    profileImage?: string;
  };
  openHouses?: Array<{
    date: string;
    startTime: string;
    endTime: string;
    description?: string;
  }>;
  rating?: number;
  available?: boolean;
  verifiedListing?: boolean;
  category: string;
}

export const propertyResolvers = {
  Query: {
    /**
     * Get all properties with optional filtering
     */
    properties: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: FilterInput; limit?: number; offset?: number }
    ): Promise<IProperty[]> => {
      try {
        const query: any = {};

        if (filter) {
          if (filter.type) {
            query.type = filter.type;
          }
          if (filter.listingType) {
            query.listingType = filter.listingType;
          }
          if (filter.status) {
            query.status = filter.status;
          }
          if (filter.city) {
            query['location.city'] = { $regex: filter.city, $options: 'i' };
          }
          if (filter.state) {
            query['location.state'] = { $regex: filter.state, $options: 'i' };
          }
          if (filter.neighborhood) {
            query['location.neighborhood'] = { $regex: filter.neighborhood, $options: 'i' };
          }
          if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
            query['financials.price'] = {};
            if (filter.minPrice !== undefined) {
              query['financials.price'].$gte = filter.minPrice;
            }
            if (filter.maxPrice !== undefined) {
              query['financials.price'].$lte = filter.maxPrice;
            }
          }
          if (filter.minBedrooms !== undefined || filter.maxBedrooms !== undefined) {
            query['details.bedrooms'] = {};
            if (filter.minBedrooms !== undefined) {
              query['details.bedrooms'].$gte = filter.minBedrooms;
            }
            if (filter.maxBedrooms !== undefined) {
              query['details.bedrooms'].$lte = filter.maxBedrooms;
            }
          }
          if (filter.minBathrooms !== undefined || filter.maxBathrooms !== undefined) {
            query['details.bathrooms'] = {};
            if (filter.minBathrooms !== undefined) {
              query['details.bathrooms'].$gte = filter.minBathrooms;
            }
            if (filter.maxBathrooms !== undefined) {
              query['details.bathrooms'].$lte = filter.maxBathrooms;
            }
          }
          if (filter.minArea !== undefined || filter.maxArea !== undefined) {
            query['details.area'] = {};
            if (filter.minArea !== undefined) {
              query['details.area'].$gte = filter.minArea;
            }
            if (filter.maxArea !== undefined) {
              query['details.area'].$lte = filter.maxArea;
            }
          }
          if (filter.furnishingStatus) {
            query.furnishingStatus = filter.furnishingStatus;
          }
          if (filter.petPolicy) {
            query.petPolicy = { $regex: filter.petPolicy, $options: 'i' };
          }
          if (filter.parkingSpaces !== undefined) {
            query['details.parkingSpaces'] = { $gte: filter.parkingSpaces };
          }
          if (filter.available !== undefined) {
            query.available = filter.available;
          }
          if (filter.verifiedListing !== undefined) {
            query.verifiedListing = filter.verifiedListing;
          }
        }

        const properties = await Property.find(query)
          .limit(limit)
          .skip(offset)
          .sort({ createdAt: -1 });

        return properties;
      } catch (error: any) {
        console.error('Error fetching properties:', error);
        throw new ApolloError(`Failed to fetch properties: ${error.message}`, 'PROPERTIES_FETCH_ERROR');
      }
    },

    /**
     * Get single property by ID
     */
    property: async (_: any, { id }: { id: string }): Promise<IProperty | null> => {
      try {
        const property = await Property.findById(id);
        
        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        return property;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching property:', error);
        throw new ApolloError(`Failed to fetch property: ${error.message}`, 'PROPERTY_FETCH_ERROR');
      }
    },

    /**
     * Get all unique property types
     */
    propertyTypes: async (): Promise<string[]> => {
      try {
        const types = await Property.distinct('type');
        return types.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching property types:', error);
        throw new ApolloError(`Failed to fetch property types: ${error.message}`, 'TYPES_FETCH_ERROR');
      }
    },

    /**
     * Get all unique cities
     */
    propertyCities: async (): Promise<string[]> => {
      try {
        const cities = await Property.distinct('location.city');
        return cities.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching property cities:', error);
        throw new ApolloError(`Failed to fetch property cities: ${error.message}`, 'CITIES_FETCH_ERROR');
      }
    },

    /**
     * Get neighborhoods for a specific city
     */
    propertyNeighborhoods: async (_: any, { city }: { city: string }): Promise<string[]> => {
      try {
        const neighborhoods = await Property.distinct('location.neighborhood', {
          'location.city': { $regex: city, $options: 'i' }
        });
        return neighborhoods.filter(Boolean).sort();
      } catch (error: any) {
        console.error('Error fetching neighborhoods:', error);
        throw new ApolloError(`Failed to fetch neighborhoods: ${error.message}`, 'NEIGHBORHOODS_FETCH_ERROR');
      }
    },

    /**
     * Calculate mortgage payment
     */
    calculateMortgage: async (
      _: any,
      { price, downPayment, interestRate, years }: { price: number; downPayment: number; interestRate: number; years: number }
    ): Promise<any> => {
      try {
        const downPaymentAmount = (price * downPayment) / 100;
        const loanAmount = price - downPaymentAmount;
        const monthlyRate = interestRate / 100 / 12;
        const numberOfPayments = years * 12;

        // Calculate monthly payment using mortgage formula
        const monthlyPayment = loanAmount * 
          (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) / 
          (Math.pow(1 + monthlyRate, numberOfPayments) - 1);

        const totalPayment = monthlyPayment * numberOfPayments;
        const totalInterest = totalPayment - loanAmount;

        return {
          monthlyPayment: Math.round(monthlyPayment * 100) / 100,
          totalPayment: Math.round(totalPayment * 100) / 100,
          totalInterest: Math.round(totalInterest * 100) / 100,
          downPaymentAmount: Math.round(downPaymentAmount * 100) / 100,
          loanAmount: Math.round(loanAmount * 100) / 100
        };
      } catch (error: any) {
        console.error('Error calculating mortgage:', error);
        throw new ApolloError(`Failed to calculate mortgage: ${error.message}`, 'MORTGAGE_CALCULATION_ERROR');
      }
    }
  },

  Mutation: {
    /**
     * Create a new property
     */
    createProperty: async (_: any, { input }: { input: PropertyInput }, context: any): Promise<IProperty> => {
      try {
        await requireAdmin(context, 'create', 'property');
        // Validate required fields
        if (!input.title || !input.type || !input.location) {
          throw new UserInputError('Missing required fields', {
            code: 'MISSING_REQUIRED_FIELDS'
          });
        }

        // Validate price
        if (input.financials.price < 0) {
          throw new UserInputError('Price cannot be negative', {
            code: 'INVALID_PRICE'
          });
        }

        // Validate bedrooms and bathrooms
        if (input.details.bedrooms < 0 || input.details.bathrooms < 0) {
          throw new UserInputError('Bedrooms and bathrooms cannot be negative', {
            code: 'INVALID_ROOM_COUNT'
          });
        }

        // Validate area
        if (input.details.area < 1) {
          throw new UserInputError('Property area must be at least 1 sqft', {
            code: 'INVALID_AREA'
          });
        }

        // Calculate price per sqft if not provided
        if (!input.financials.pricePerSqft) {
          input.financials.pricePerSqft = Math.round(input.financials.price / input.details.area);
        }

        // Calculate property age if yearBuilt is provided
        if (input.details.yearBuilt && !input.details.propertyAge) {
          input.details.propertyAge = new Date().getFullYear() - input.details.yearBuilt;
        }

        const property = new Property(input);
        await property.save();

        console.log('✅ Property created successfully:', property.id);
        return property;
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
        console.error('Error creating property:', error);
        throw new ApolloError(`Failed to create property: ${error.message}`, 'PROPERTY_CREATE_ERROR');
      }
    },

    /**
     * Update an existing property
     */
    updateProperty: async (
      _: any,
      { id, input }: { id: string; input: PropertyInput },
      context: any
    ): Promise<IProperty> => {
      try {
        await requireAdmin(context, 'update', 'property');
        // Validate price
        if (input.financials?.price !== undefined && input.financials.price < 0) {
          throw new UserInputError('Price cannot be negative', {
            code: 'INVALID_PRICE'
          });
        }

        // Validate room counts
        if (input.details?.bedrooms !== undefined && input.details.bedrooms < 0) {
          throw new UserInputError('Bedrooms cannot be negative', {
            code: 'INVALID_BEDROOM_COUNT'
          });
        }

        if (input.details?.bathrooms !== undefined && input.details.bathrooms < 0) {
          throw new UserInputError('Bathrooms cannot be negative', {
            code: 'INVALID_BATHROOM_COUNT'
          });
        }

        // Calculate price per sqft if price or area changed
        if (input.financials?.price && input.details?.area) {
          input.financials.pricePerSqft = Math.round(input.financials.price / input.details.area);
        }

        // Calculate property age if yearBuilt changed
        if (input.details?.yearBuilt) {
          input.details.propertyAge = new Date().getFullYear() - input.details.yearBuilt;
        }

        const property = await Property.findByIdAndUpdate(
          id,
          { $set: input },
          { new: true, runValidators: true }
        );

        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        console.log('✅ Property updated successfully:', property.id);
        return property;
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
        console.error('Error updating property:', error);
        throw new ApolloError(`Failed to update property: ${error.message}`, 'PROPERTY_UPDATE_ERROR');
      }
    },

    /**
     * Delete a property
     */
    deleteProperty: async (_: any, { id }: { id: string }, context: any): Promise<boolean> => {
      try {
        await requireAdmin(context, 'delete', 'property');
        const property = await Property.findByIdAndDelete(id);

        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        console.log('✅ Property deleted successfully:', id);
        return true;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error deleting property:', error);
        throw new ApolloError(`Failed to delete property: ${error.message}`, 'PROPERTY_DELETE_ERROR');
      }
    },

    /**
     * Increment property views counter
     */
    incrementPropertyViews: async (_: any, { id }: { id: string }): Promise<IProperty> => {
      try {
        const property = await Property.findByIdAndUpdate(
          id,
          { $inc: { views: 1 } },
          { new: true }
        );

        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        return property;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error incrementing property views:', error);
        throw new ApolloError(`Failed to increment views: ${error.message}`, 'VIEW_INCREMENT_ERROR');
      }
    },

    /**
     * Toggle property favorite
     */
    togglePropertyFavorite: async (_: any, { id }: { id: string }): Promise<IProperty> => {
      try {
        const property = await Property.findByIdAndUpdate(
          id,
          { $inc: { favorites: 1 } },
          { new: true }
        );

        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        console.log('✅ Property favorite toggled:', property.id);
        return property;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error toggling property favorite:', error);
        throw new ApolloError(`Failed to toggle favorite: ${error.message}`, 'FAVORITE_TOGGLE_ERROR');
      }
    }
  }
};