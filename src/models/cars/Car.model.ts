//models/cars/Car.model.ts
import mongoose, { Schema, model, HydratedDocument } from 'mongoose';

export interface ICarSpecifications {
  engine?: string;
  horsepower?: string;
  fuelCapacity?: string;
  baggage?: string;
}

export interface ICar {
  brand: string;
  model: string;
  year: number;
  category: string;
  pricePerDay: number;
  rating: number;
  image: string;
  images: string[];
  seats: number;
  transmission: string;
  fuelType: string;
  features: string[];
  available: boolean;
  location: string;
  description?: string;
  specifications?: ICarSpecifications;
  createdAt: Date;
  updatedAt: Date;
  id: string; // Virtual
}

const CarSpecificationsSchema = new Schema<ICarSpecifications>({
  engine: { type: String, trim: true },
  horsepower: { type: String, trim: true },
  fuelCapacity: { type: String, trim: true },
  baggage: { type: String, trim: true },
});

const CarSchema = new Schema<ICar>(
  {
    brand: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    year: { type: Number, required: true, min: 1900, max: new Date().getFullYear() + 5 },
    category: {
      type: String,
      required: true,
      enum: ['Economy', 'Compact', 'SUV', 'Luxury', 'Sports', 'Electric', 'Hybrid'],
    },
    pricePerDay: { type: Number, required: true, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    image: {
      type: String,
      required: true,
      match: [/^https:\/\/res\.cloudinary\.com\/.*\.(jpg|jpeg|png|gif)$/, 'Main image must be a valid Cloudinary URL'],
    },
    images: [
      {
        type: String,
        match: [/^https:\/\/res\.cloudinary\.com\/.*\.(jpg|jpeg|png|gif)$/, 'Images must be valid Cloudinary URLs'],
      },
    ],
    seats: { type: Number, required: true, min: 1, max: 20 },
    transmission: {
      type: String,
      required: true,
      enum: ['Automatic', 'Manual'],
    },
    fuelType: {
      type: String,
      required: true,
      enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid'],
    },
    features: [{ type: String, trim: true }],
    available: { type: Boolean, default: true },
    location: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    specifications: { type: CarSpecificationsSchema },
  },
  {
    timestamps: true,
  }
);

// Virtual for 'id' (return _id as string for GraphQL)
CarSchema.virtual('id').get(function (this: any) {
  return this._id.toHexString();
});

// Include virtuals in JSON
CarSchema.set('toJSON', { virtuals: true });
CarSchema.set('toObject', { virtuals: true });

// Indexes
CarSchema.index({ brand: 1, model: 1 });
CarSchema.index({ category: 1, pricePerDay: 1 });
CarSchema.index({ location: 1, available: 1 });
CarSchema.index({ createdAt: -1 });

export type CarDocument = HydratedDocument<ICar>;

export const Car = model<ICar>('Car', CarSchema);