import mongoose, { Document, Schema } from 'mongoose';

export interface IVehicleDetails {
  make?: string;
  model?: string;
  year?: number;
  color?: string;
  licensePlate?: string;
}

export interface IDriverInfo {
  name: string;
  rating: number;
  experience: string;
  phone?: string;
  vehicleDetails?: IVehicleDetails;
}

export interface IPricingDetails {
  basePrice: number;
  perKmRate?: number;
  perMinuteRate?: number;
  surgeMultiplier?: number;
  taxPercentage?: number;
  totalPrice: number;
}

export interface ITransfer extends Document {
  type: string;
  vehicleType: string;
  from: string;
  to: string;
  duration: string;
  distance: string;
  price: number;
  pricingDetails?: IPricingDetails;
  maxPassengers: number;
  maxLuggage: number;
  image: string;
  images: string[];
  features: string[];
  available: boolean;
  description?: string;
  driver: IDriverInfo;
  instantConfirmation: boolean;
  cancellationPolicy: string;
  childSeatAvailable: boolean;
  wheelchairAccessible: boolean;
  petFriendly: boolean;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const VehicleDetailsSchema = new Schema({
  make: { type: String, trim: true },
  model: { type: String, trim: true },
  year: { type: Number },
  color: { type: String, trim: true },
  licensePlate: { type: String, trim: true, uppercase: true }
}, { _id: false });

const DriverInfoSchema = new Schema({
  name: { 
    type: String, 
    required: [true, 'Driver name is required'],
    trim: true
  },
  rating: { 
    type: Number, 
    required: [true, 'Driver rating is required'],
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  experience: { 
    type: String, 
    required: [true, 'Driver experience is required'],
    trim: true
  },
  phone: { 
    type: String,
    trim: true
  },
  vehicleDetails: { 
    type: VehicleDetailsSchema
  }
}, { _id: false });

const PricingDetailsSchema = new Schema({
  basePrice: { 
    type: Number, 
    required: true,
    min: [0, 'Base price cannot be negative']
  },
  perKmRate: { 
    type: Number,
    min: [0, 'Per km rate cannot be negative']
  },
  perMinuteRate: { 
    type: Number,
    min: [0, 'Per minute rate cannot be negative']
  },
  surgeMultiplier: { 
    type: Number,
    default: 1.0,
    min: [1, 'Surge multiplier cannot be less than 1']
  },
  taxPercentage: { 
    type: Number,
    default: 0,
    min: [0, 'Tax percentage cannot be negative']
  },
  totalPrice: { 
    type: Number, 
    required: true,
    min: [0, 'Total price cannot be negative']
  }
}, { _id: false });

const TransferSchema = new Schema({
  type: { 
    type: String, 
    required: [true, 'Transfer type is required'],
    enum: ['Airport Pickup', 'Airport Dropoff', 'City Transfer', 'Intercity Transfer', 'Point to Point'],
    trim: true
  },
  vehicleType: { 
    type: String, 
    required: [true, 'Vehicle type is required'],
    enum: ['Sedan', 'SUV', 'Van', 'Luxury Car', 'Bus', 'Minibus'],
    trim: true
  },
  from: { 
    type: String, 
    required: [true, 'Starting location is required'],
    trim: true
  },
  to: { 
    type: String, 
    required: [true, 'Destination is required'],
    trim: true
  },
  duration: { 
    type: String, 
    required: [true, 'Duration is required'],
    trim: true
  },
  distance: { 
    type: String, 
    required: [true, 'Distance is required'],
    trim: true
  },
  price: { 
    type: Number, 
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  pricingDetails: { 
    type: PricingDetailsSchema
  },
  maxPassengers: { 
    type: Number, 
    required: [true, 'Maximum passengers is required'],
    min: [1, 'Must accommodate at least 1 passenger']
  },
  maxLuggage: { 
    type: Number, 
    required: [true, 'Maximum luggage capacity is required'],
    default: 2,
    min: [0, 'Luggage capacity cannot be negative']
  },
  image: { 
    type: String, 
    required: [true, 'Main image is required']
  },
  images: { 
    type: [String], 
    default: [] 
  },
  features: { 
    type: [String], 
    required: [true, 'Transfer features are required']
  },
  available: { 
    type: Boolean, 
    default: true 
  },
  description: { 
    type: String,
    trim: true
  },
  driver: { 
    type: DriverInfoSchema, 
    required: [true, 'Driver information is required']
  },
  instantConfirmation: { 
    type: Boolean, 
    default: true 
  },
  cancellationPolicy: { 
    type: String, 
    required: [true, 'Cancellation policy is required'],
    default: 'Free cancellation up to 24 hours before pickup',
    trim: true
  },
  childSeatAvailable: { 
    type: Boolean, 
    default: false 
  },
  wheelchairAccessible: { 
    type: Boolean, 
    default: false 
  },
  petFriendly: { 
    type: Boolean, 
    default: false 
  },
  category: { 
    type: String, 
    required: [true, 'Transfer category is required'],
    trim: true
  }
}, { 
  timestamps: true 
});

// Indexes for performance
TransferSchema.index({ type: 1, vehicleType: 1 });
TransferSchema.index({ from: 'text', to: 'text' });
TransferSchema.index({ price: 1, available: 1 });
TransferSchema.index({ available: 1, instantConfirmation: 1 });
TransferSchema.index({ childSeatAvailable: 1, wheelchairAccessible: 1, petFriendly: 1 });

export const Transfer = mongoose.model<ITransfer>('Transfer', TransferSchema);