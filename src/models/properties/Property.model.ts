import mongoose, { Document, Schema } from 'mongoose';

export interface ICoordinates {
  latitude?: number;
  longitude?: number;
}

export interface IPropertyLocation {
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  neighborhood?: string;
  coordinates?: ICoordinates;
}

export interface IPropertyFinancials {
  price: number;
  pricePerSqft?: number;
  propertyTax?: number;
  hoaFees?: number;
  maintenanceFee?: number;
  insurance?: number;
  downPaymentMin?: number;
  estimatedMortgage?: number;
}

export interface IPropertyDetails {
  bedrooms: number;
  bathrooms: number;
  area: number;
  lotSize?: number;
  yearBuilt?: number;
  parkingSpaces?: number;
  floors?: number;
  floorNumber?: number;
  propertyAge?: number;
}

export interface IAgentInfo {
  name: string;
  phone: string;
  email: string;
  licenseNumber?: string;
  experience?: string;
  rating?: number;
  profileImage?: string;
}

export interface IOpenHouse {
  date: string;
  startTime: string;
  endTime: string;
  description?: string;
}

export enum PropertyStatus {
  AVAILABLE = 'AVAILABLE',
  PENDING = 'PENDING',
  SOLD = 'SOLD',
  RENTED = 'RENTED',
  OFF_MARKET = 'OFF_MARKET'
}

export enum ListingType {
  SALE = 'SALE',
  RENT = 'RENT',
  LEASE = 'LEASE'
}

export enum FurnishingStatus {
  FURNISHED = 'FURNISHED',
  SEMI_FURNISHED = 'SEMI_FURNISHED',
  UNFURNISHED = 'UNFURNISHED'
}

export interface IProperty extends Document {
  title: string;
  type: string;
  listingType: ListingType;
  status: PropertyStatus;
  description?: string;
  location: IPropertyLocation;
  financials: IPropertyFinancials;
  details: IPropertyDetails;
  features: string[];
  amenities: string[];
  utilities: string[];
  image: string;
  images: string[];
  floorPlans?: string[];
  virtualTourUrl?: string;
  videoUrl?: string;
  furnishingStatus?: FurnishingStatus;
  petPolicy?: string;
  smokingAllowed: boolean;
  agent: IAgentInfo;
  openHouses?: IOpenHouse[];
  rating: number;
  views: number;
  favorites: number;
  available: boolean;
  verifiedListing: boolean;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const CoordinatesSchema = new Schema({
  latitude: { type: Number },
  longitude: { type: Number }
}, { _id: false });

const PropertyLocationSchema = new Schema({
  address: { 
    type: String, 
    required: [true, 'Property address is required'],
    trim: true
  },
  city: { 
    type: String, 
    required: [true, 'City is required'],
    trim: true
  },
  state: { 
    type: String, 
    required: [true, 'State is required'],
    trim: true
  },
  zipCode: { 
    type: String, 
    required: [true, 'Zip code is required'],
    trim: true
  },
  country: { 
    type: String, 
    required: [true, 'Country is required'],
    trim: true,
    default: 'USA'
  },
  neighborhood: { 
    type: String,
    trim: true
  },
  coordinates: { 
    type: CoordinatesSchema
  }
}, { _id: false });

const PropertyFinancialsSchema = new Schema({
  price: { 
    type: Number, 
    required: [true, 'Property price is required'],
    min: [0, 'Price cannot be negative']
  },
  pricePerSqft: { 
    type: Number,
    min: [0, 'Price per sqft cannot be negative']
  },
  propertyTax: { 
    type: Number,
    min: [0, 'Property tax cannot be negative']
  },
  hoaFees: { 
    type: Number,
    min: [0, 'HOA fees cannot be negative']
  },
  maintenanceFee: { 
    type: Number,
    min: [0, 'Maintenance fee cannot be negative']
  },
  insurance: { 
    type: Number,
    min: [0, 'Insurance cannot be negative']
  },
  downPaymentMin: { 
    type: Number,
    min: [0, 'Down payment cannot be negative']
  },
  estimatedMortgage: { 
    type: Number,
    min: [0, 'Estimated mortgage cannot be negative']
  }
}, { _id: false });

const PropertyDetailsSchema = new Schema({
  bedrooms: { 
    type: Number, 
    required: [true, 'Number of bedrooms is required'],
    min: [0, 'Bedrooms cannot be negative']
  },
  bathrooms: { 
    type: Number, 
    required: [true, 'Number of bathrooms is required'],
    min: [0, 'Bathrooms cannot be negative']
  },
  area: { 
    type: Number, 
    required: [true, 'Property area is required'],
    min: [1, 'Area must be at least 1 sqft']
  },
  lotSize: { 
    type: Number,
    min: [0, 'Lot size cannot be negative']
  },
  yearBuilt: { 
    type: Number,
    min: [1800, 'Year built must be after 1800'],
    max: [new Date().getFullYear() + 2, 'Year built cannot be in the far future']
  },
  parkingSpaces: { 
    type: Number,
    default: 0,
    min: [0, 'Parking spaces cannot be negative']
  },
  floors: { 
    type: Number,
    min: [1, 'Must have at least 1 floor']
  },
  floorNumber: { 
    type: Number,
    min: [0, 'Floor number cannot be negative']
  },
  propertyAge: { 
    type: Number,
    min: [0, 'Property age cannot be negative']
  }
}, { _id: false });

const AgentInfoSchema = new Schema({
  name: { 
    type: String, 
    required: [true, 'Agent name is required'],
    trim: true
  },
  phone: { 
    type: String, 
    required: [true, 'Agent phone is required'],
    trim: true
  },
  email: { 
    type: String, 
    required: [true, 'Agent email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  licenseNumber: { 
    type: String,
    trim: true
  },
  experience: { 
    type: String,
    trim: true
  },
  rating: { 
    type: Number,
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  profileImage: { 
    type: String
  }
}, { _id: false });

const OpenHouseSchema = new Schema({
  date: { 
    type: String, 
    required: true
  },
  startTime: { 
    type: String, 
    required: true,
    trim: true
  },
  endTime: { 
    type: String, 
    required: true,
    trim: true
  },
  description: { 
    type: String,
    trim: true
  }
}, { _id: false });

const PropertySchema = new Schema({
  title: { 
    type: String, 
    required: [true, 'Property title is required'],
    trim: true
  },
  type: { 
    type: String, 
    required: [true, 'Property type is required'],
    enum: ['Apartment', 'House', 'Villa', 'Condo', 'Studio', 'Townhouse', 'Loft', 'Penthouse', 'Land', 'Commercial'],
    trim: true
  },
  listingType: { 
    type: String, 
    required: [true, 'Listing type is required'],
    enum: Object.values(ListingType),
    default: ListingType.SALE
  },
  status: { 
    type: String, 
    enum: Object.values(PropertyStatus),
    default: PropertyStatus.AVAILABLE
  },
  description: { 
    type: String,
    trim: true
  },
  location: { 
    type: PropertyLocationSchema, 
    required: [true, 'Property location is required']
  },
  financials: { 
    type: PropertyFinancialsSchema, 
    required: [true, 'Property financials are required']
  },
  details: { 
    type: PropertyDetailsSchema, 
    required: [true, 'Property details are required']
  },
  features: { 
    type: [String], 
    required: [true, 'Property features are required']
  },
  amenities: { 
    type: [String], 
    default: []
  },
  utilities: { 
    type: [String], 
    default: []
  },
  image: { 
    type: String, 
    required: [true, 'Main property image is required']
  },
  images: { 
    type: [String], 
    default: []
  },
  floorPlans: { 
    type: [String], 
    default: []
  },
  virtualTourUrl: { 
    type: String
  },
  videoUrl: { 
    type: String
  },
  furnishingStatus: { 
    type: String,
    enum: Object.values(FurnishingStatus)
  },
  petPolicy: { 
    type: String,
    trim: true
  },
  smokingAllowed: { 
    type: Boolean, 
    default: false
  },
  agent: { 
    type: AgentInfoSchema, 
    required: [true, 'Agent information is required']
  },
  openHouses: { 
    type: [OpenHouseSchema],
    default: []
  },
  rating: { 
    type: Number, 
    default: 0,
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  views: { 
    type: Number, 
    default: 0,
    min: [0, 'Views cannot be negative']
  },
  favorites: { 
    type: Number, 
    default: 0,
    min: [0, 'Favorites cannot be negative']
  },
  available: { 
    type: Boolean, 
    default: true
  },
  verifiedListing: { 
    type: Boolean, 
    default: false
  },
  category: { 
    type: String, 
    required: [true, 'Property category is required'],
    trim: true
  }
}, { 
  timestamps: true 
});

// Indexes for performance
PropertySchema.index({ 'location.city': 1, 'location.state': 1 });
PropertySchema.index({ type: 1, listingType: 1, status: 1 });
PropertySchema.index({ 'financials.price': 1 });
PropertySchema.index({ 'details.bedrooms': 1, 'details.bathrooms': 1 });
PropertySchema.index({ available: 1, verifiedListing: 1 });
PropertySchema.index({ title: 'text', description: 'text', 'location.neighborhood': 'text' });

export const Property = mongoose.model<IProperty>('Property', PropertySchema);