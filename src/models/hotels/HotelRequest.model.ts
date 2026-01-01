import mongoose, { Document, Schema } from 'mongoose';

export enum HotelRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED'
}

export interface IEmergencyContact {
  name?: string;
  phone?: string;
}

export interface IGuestInfo {
  fullName: string;
  email: string;
  phone: string;
  idNumber: string;
  emergencyContact?: IEmergencyContact;
}

export interface IHotelBookingDetails {
  hotelId: string;
  hotelName: string;
  checkInDate: string;
  checkOutDate: string;
  checkInTime: string;
  checkOutTime: string;
  roomType: string;
  numberOfRooms: number;
  numberOfGuests: number;
  totalNights: number;
  totalPrice: number;
}

export interface IHotelRequest extends Document {
  userId?: string;
  hotelBookingDetails: IHotelBookingDetails;
  guestInfo: IGuestInfo;
  specialRequests?: string;
  status: HotelRequestStatus;
  requestNumber: string;
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  completedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const EmergencyContactSchema = new Schema({
  name: { type: String },
  phone: { type: String }
}, { _id: false });

const GuestInfoSchema = new Schema({
  fullName: { 
    type: String, 
    required: [true, 'Guest full name is required'],
    trim: true
  },
  email: { 
    type: String, 
    required: [true, 'Guest email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
  },
  phone: { 
    type: String, 
    required: [true, 'Guest phone number is required'],
    trim: true
  },
  idNumber: { 
    type: String, 
    required: [true, 'Guest ID/Passport number is required'],
    trim: true
  },
  emergencyContact: { 
    type: EmergencyContactSchema 
  }
}, { _id: false });

const HotelBookingDetailsSchema = new Schema({
  hotelId: { 
    type: String, 
    required: [true, 'Hotel ID is required'],
    trim: true
  },
  hotelName: { 
    type: String, 
    required: [true, 'Hotel name is required'],
    trim: true
  },
  checkInDate: { 
    type: String, 
    required: [true, 'Check-in date is required']
  },
  checkOutDate: { 
    type: String, 
    required: [true, 'Check-out date is required']
  },
  checkInTime: { 
    type: String, 
    required: [true, 'Check-in time is required'],
    default: '14:00'
  },
  checkOutTime: { 
    type: String, 
    required: [true, 'Check-out time is required'],
    default: '11:00'
  },
  roomType: { 
    type: String, 
    required: [true, 'Room type is required'],
    trim: true
  },
  numberOfRooms: { 
    type: Number, 
    required: [true, 'Number of rooms is required'],
    min: [1, 'Must book at least 1 room']
  },
  numberOfGuests: { 
    type: Number, 
    required: [true, 'Number of guests is required'],
    min: [1, 'Must have at least 1 guest']
  },
  totalNights: { 
    type: Number, 
    required: [true, 'Total nights is required'],
    min: [1, 'Must book at least 1 night']
  },
  totalPrice: { 
    type: Number, 
    required: [true, 'Total price is required'],
    min: [0, 'Total price cannot be negative']
  }
}, { _id: false });

const HotelRequestSchema = new Schema({
  userId: { 
    type: String,
    trim: true
  },
  hotelBookingDetails: { 
    type: HotelBookingDetailsSchema, 
    required: [true, 'Hotel booking details are required']
  },
  guestInfo: { 
    type: GuestInfoSchema, 
    required: [true, 'Guest information is required']
  },
  specialRequests: { 
    type: String,
    trim: true,
    maxlength: [500, 'Special requests cannot exceed 500 characters']
  },
  status: {
    type: String,
    enum: {
      values: Object.values(HotelRequestStatus),
      message: 'Invalid status value'
    },
    default: HotelRequestStatus.PENDING
  },
  requestNumber: {
    type: String,
    unique: true,
    trim: true
    // ❌ REMOVED: required: true (this was causing the error)
    // ✅ Will be auto-generated in pre-save hook
  },
  approvedAt: { 
    type: Date 
  },
  rejectedAt: { 
    type: Date 
  },
  rejectionReason: { 
    type: String,
    trim: true
  },
  completedAt: { 
    type: Date 
  },
  notes: { 
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  }
}, { 
  timestamps: true 
});

// Indexes for better query performance
HotelRequestSchema.index({ userId: 1, status: 1 });
// HotelRequestSchema.index({ requestNumber: 1 }); // Removed: duplicate of field-level unique: true
HotelRequestSchema.index({ 'hotelBookingDetails.hotelId': 1, status: 1 });
HotelRequestSchema.index({ status: 1, createdAt: -1 });
HotelRequestSchema.index({ 'hotelBookingDetails.checkInDate': 1, 'hotelBookingDetails.checkOutDate': 1 });

// ✅ FIXED: Pre-save middleware to auto-generate request number
HotelRequestSchema.pre('save', function(next) {
  // Always generate requestNumber if it doesn't exist
  if (!this.requestNumber) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.requestNumber = `HRQ-${timestamp}-${random}`;
    console.log('✅ Generated request number:', this.requestNumber);
  }
  next();
});

// Virtual to calculate booking duration
HotelRequestSchema.virtual('bookingDuration').get(function() {
  return this.hotelBookingDetails.totalNights;
});

export const HotelRequest = mongoose.model<IHotelRequest>('HotelRequest', HotelRequestSchema);