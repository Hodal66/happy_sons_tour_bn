import { Schema, model, Document } from 'mongoose';

export enum CarRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED'
}

interface EmergencyContact {
  name: string;
  phone: string | null;
}

interface CustomerInfo {
  fullName: string;
  email: string;
  phone: string;
  driverLicense: string;
  emergencyContact?: EmergencyContact;
}

interface BookingDetails {
  carId: string;
  carName: string;
  pickupDate: string;
  dropoffDate: string;
  pickupTime: string;
  dropoffTime: string;
  pickupLocation: string;
  totalDays: number;
  totalPrice: number;
}

export interface ICarRequest extends Document {
  userId?: string;
  bookingDetails: BookingDetails;
  customerInfo: CustomerInfo;
  specialRequests?: string;
  previousStatus?: string;
  status: CarRequestStatus;
  requestNumber: string;
  createdAt: Date;
  updatedAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  completedAt?: Date;
  notes?: string;
}

const emergencyContactSchema = new Schema<EmergencyContact>({
  name: { type: String, required: true },
  phone: { type: String, required: false }
});

const customerInfoSchema = new Schema<CustomerInfo>({
  fullName: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  driverLicense: { type: String, required: true },
  emergencyContact: { type: emergencyContactSchema, required: false }
});

const bookingDetailsSchema = new Schema<BookingDetails>({
  carId: { type: String, required: true },
  carName: { type: String, required: true },
  pickupDate: { type: String, required: true },
  dropoffDate: { type: String, required: true },
  pickupTime: { type: String, required: true },
  dropoffTime: { type: String, required: true },
  pickupLocation: { type: String, required: true },
  totalDays: { type: Number, required: true },
  totalPrice: { type: Number, required: true }
});

const carRequestSchema = new Schema<ICarRequest>({
  userId: { type: String, required: false },
  bookingDetails: { type: bookingDetailsSchema, required: true },
  customerInfo: { type: customerInfoSchema, required: true },
  specialRequests: { type: String, required: false },
  status: { 
    type: String, 
    enum: Object.values(CarRequestStatus), 
    required: true,
    default: CarRequestStatus.PENDING 
  },
  requestNumber: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date, required: false },
  rejectedAt: { type: Date, required: false },
  rejectionReason: { type: String, required: false },
  completedAt: { type: Date, required: false },
  notes: { type: String, required: false }
});

// Update updatedAt on save
carRequestSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export const CarRequest = model<ICarRequest>('CarRequest', carRequestSchema);