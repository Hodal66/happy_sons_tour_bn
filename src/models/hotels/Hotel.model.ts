import mongoose, { Document, Schema } from 'mongoose';

export interface IAmenities {
  wifi?: boolean;
  parking?: boolean;
  pool?: boolean;
  gym?: boolean;
  restaurant?: boolean;
  roomService?: boolean;
  spa?: boolean;
  airportShuttle?: boolean;
}

export interface IRoomDetails {
  bedType?: string;
  roomSize?: string;
  maxGuests?: number;
  bathrooms?: number;
}

export interface IHotel extends Document {
  name: string;
  location: string;
  city: string;
  country: string;
  address: string;
  category: string;
  pricePerNight: number;
  rating: number;
  image: string;
  images: string[];
  rooms: number;
  amenities: IAmenities;
  roomDetails: IRoomDetails;
  features: string[];
  available: boolean;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AmenitiesSchema = new Schema({
  wifi: { type: Boolean, default: false },
  parking: { type: Boolean, default: false },
  pool: { type: Boolean, default: false },
  gym: { type: Boolean, default: false },
  restaurant: { type: Boolean, default: false },
  roomService: { type: Boolean, default: false },
  spa: { type: Boolean, default: false },
  airportShuttle: { type: Boolean, default: false }
}, { _id: false });

const RoomDetailsSchema = new Schema({
  bedType: { type: String },
  roomSize: { type: String },
  maxGuests: { type: Number },
  bathrooms: { type: Number }
}, { _id: false });

const HotelSchema = new Schema({
  name: { 
    type: String, 
    required: [true, 'Hotel name is required'],
    trim: true 
  },
  location: { 
    type: String, 
    required: [true, 'Location is required'],
    trim: true 
  },
  city: { 
    type: String, 
    required: [true, 'City is required'],
    trim: true 
  },
  country: { 
    type: String, 
    required: [true, 'Country is required'],
    trim: true 
  },
  address: { 
    type: String, 
    required: [true, 'Address is required'],
    trim: true 
  },
  category: { 
    type: String, 
    required: [true, 'Category is required'],
    trim: true 
  },
  pricePerNight: { 
    type: Number, 
    required: [true, 'Price per night is required'],
    min: [0, 'Price cannot be negative']
  },
  rating: { 
    type: Number, 
    default: 0,
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  image: { 
    type: String, 
    required: [true, 'Main image is required']
  },
  images: { 
    type: [String], 
    default: [] 
  },
  rooms: { 
    type: Number, 
    required: [true, 'Number of rooms is required'],
    min: [1, 'Must have at least 1 room']
  },
  amenities: { 
    type: AmenitiesSchema, 
    required: true 
  },
  roomDetails: { 
    type: RoomDetailsSchema, 
    required: true 
  },
  features: { 
    type: [String], 
    default: [] 
  },
  available: { 
    type: Boolean, 
    default: true 
  },
  description: { 
    type: String 
  }
}, { 
  timestamps: true 
});

// Indexes for performance
HotelSchema.index({ name: 'text', city: 'text', location: 'text' });
HotelSchema.index({ category: 1, pricePerNight: 1 });
HotelSchema.index({ rating: -1 });
HotelSchema.index({ city: 1, available: 1 });

export const Hotel = mongoose.model<IHotel>('Hotel', HotelSchema);