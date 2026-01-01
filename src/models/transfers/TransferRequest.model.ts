import mongoose, { Document, Schema } from 'mongoose';

export enum TransferRequestStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  DRIVER_ASSIGNED = 'DRIVER_ASSIGNED',
  DRIVER_ARRIVED = 'DRIVER_ARRIVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED'
}

export interface IPassengerInfo {
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
}

export interface IPickupDetails {
  location: string;
  address: string;
  date: string;
  time: string;
  flightNumber?: string;
  terminalNumber?: string;
  additionalInfo?: string;
}

export interface IDropoffDetails {
  location: string;
  address: string;
  additionalInfo?: string;
}

export interface IAdditionalStop {
  location: string;
  address: string;
  waitTime?: number;
}

export interface ITransferBookingDetails {
  transferId: string;
  transferType: string;
  vehicleType: string;
  numberOfPassengers: number;
  numberOfLuggage: number;
  totalPrice: number;
  estimatedDuration: string;
  estimatedDistance: string;
}

export interface ISpecialRequirements {
  childSeats?: number;
  childSeatType?: string[];
  wheelchairSpace?: boolean;
  petCarrier?: boolean;
  extraLuggage?: boolean;
  meetAndGreet?: boolean;
  airportAssistance?: boolean;
}

export interface IPaymentInfo {
  method: string;
  status: string;
  transactionId?: string;
  paidAmount?: number;
  currency: string;
}

export interface IDriverAssignment {
  driverId?: string;
  driverName?: string;
  driverPhone?: string;
  vehiclePlate?: string;
  vehicleColor?: string;
  assignedAt?: Date;
}

export interface ITrackingInfo {
  currentLocation?: string;
  estimatedArrival?: string;
  status?: string;
  lastUpdated?: Date;
}

export interface ITransferRequest extends Document {
  userId?: string;
  transferBookingDetails: ITransferBookingDetails;
  passengerInfo: IPassengerInfo;
  pickupDetails: IPickupDetails;
  dropoffDetails: IDropoffDetails;
  additionalStops?: IAdditionalStop[];
  specialRequirements?: ISpecialRequirements;
  specialInstructions?: string;
  status: TransferRequestStatus;
  requestNumber: string;
  driverAssignment?: IDriverAssignment;
  trackingInfo?: ITrackingInfo;
  paymentInfo?: IPaymentInfo;
  confirmedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  rejectedAt?: Date;
  rejectionReason?: string;
  rating?: number;
  review?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PassengerInfoSchema = new Schema({
  fullName: { 
    type: String, 
    required: [true, 'Passenger full name is required'],
    trim: true
  },
  email: { 
    type: String, 
    required: [true, 'Passenger email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
  },
  phone: { 
    type: String, 
    required: [true, 'Passenger phone is required'],
    trim: true
  },
  countryCode: { 
    type: String, 
    required: [true, 'Country code is required'],
    trim: true
  }
}, { _id: false });

const PickupDetailsSchema = new Schema({
  location: { 
    type: String, 
    required: [true, 'Pickup location is required'],
    trim: true
  },
  address: { 
    type: String, 
    required: [true, 'Pickup address is required'],
    trim: true
  },
  date: { 
    type: String, 
    required: [true, 'Pickup date is required']
  },
  time: { 
    type: String, 
    required: [true, 'Pickup time is required'],
    trim: true
  },
  flightNumber: { 
    type: String,
    trim: true,
    uppercase: true
  },
  terminalNumber: { 
    type: String,
    trim: true
  },
  additionalInfo: { 
    type: String,
    trim: true
  }
}, { _id: false });

const DropoffDetailsSchema = new Schema({
  location: { 
    type: String, 
    required: [true, 'Dropoff location is required'],
    trim: true
  },
  address: { 
    type: String, 
    required: [true, 'Dropoff address is required'],
    trim: true
  },
  additionalInfo: { 
    type: String,
    trim: true
  }
}, { _id: false });

const AdditionalStopSchema = new Schema({
  location: { 
    type: String, 
    required: true,
    trim: true
  },
  address: { 
    type: String, 
    required: true,
    trim: true
  },
  waitTime: { 
    type: Number,
    default: 5,
    min: [0, 'Wait time cannot be negative']
  }
}, { _id: false });

const TransferBookingDetailsSchema = new Schema({
  transferId: { 
    type: String, 
    required: [true, 'Transfer ID is required'],
    trim: true
  },
  transferType: { 
    type: String, 
    required: [true, 'Transfer type is required'],
    trim: true
  },
  vehicleType: { 
    type: String, 
    required: [true, 'Vehicle type is required'],
    trim: true
  },
  numberOfPassengers: { 
    type: Number, 
    required: [true, 'Number of passengers is required'],
    min: [1, 'Must have at least 1 passenger']
  },
  numberOfLuggage: { 
    type: Number, 
    required: [true, 'Number of luggage is required'],
    min: [0, 'Number of luggage cannot be negative']
  },
  totalPrice: { 
    type: Number, 
    required: [true, 'Total price is required'],
    min: [0, 'Price cannot be negative']
  },
  estimatedDuration: { 
    type: String, 
    required: [true, 'Estimated duration is required'],
    trim: true
  },
  estimatedDistance: { 
    type: String, 
    required: [true, 'Estimated distance is required'],
    trim: true
  }
}, { _id: false });

const SpecialRequirementsSchema = new Schema({
  childSeats: { 
    type: Number,
    default: 0,
    min: [0, 'Number of child seats cannot be negative']
  },
  childSeatType: { 
    type: [String],
    default: []
  },
  wheelchairSpace: { 
    type: Boolean,
    default: false
  },
  petCarrier: { 
    type: Boolean,
    default: false
  },
  extraLuggage: { 
    type: Boolean,
    default: false
  },
  meetAndGreet: { 
    type: Boolean,
    default: false
  },
  airportAssistance: { 
    type: Boolean,
    default: false
  }
}, { _id: false });

const PaymentInfoSchema = new Schema({
  method: { 
    type: String, 
    required: true,
    enum: ['Credit Card', 'Debit Card', 'PayPal', 'Cash', 'Bank Transfer'],
    trim: true
  },
  status: { 
    type: String, 
    required: true,
    enum: ['Pending', 'Completed', 'Failed', 'Refunded'],
    default: 'Pending',
    trim: true
  },
  transactionId: { 
    type: String,
    trim: true
  },
  paidAmount: { 
    type: Number,
    min: [0, 'Paid amount cannot be negative']
  },
  currency: { 
    type: String, 
    required: true,
    default: 'USD',
    uppercase: true,
    trim: true
  }
}, { _id: false });

const DriverAssignmentSchema = new Schema({
  driverId: { type: String, trim: true },
  driverName: { type: String, trim: true },
  driverPhone: { type: String, trim: true },
  vehiclePlate: { type: String, trim: true, uppercase: true },
  vehicleColor: { type: String, trim: true },
  assignedAt: { type: Date }
}, { _id: false });

const TrackingInfoSchema = new Schema({
  currentLocation: { type: String, trim: true },
  estimatedArrival: { type: String, trim: true },
  status: { type: String, trim: true },
  lastUpdated: { type: Date }
}, { _id: false });

const TransferRequestSchema = new Schema({
  userId: { 
    type: String,
    trim: true
  },
  transferBookingDetails: { 
    type: TransferBookingDetailsSchema, 
    required: [true, 'Transfer booking details are required']
  },
  passengerInfo: { 
    type: PassengerInfoSchema, 
    required: [true, 'Passenger information is required']
  },
  pickupDetails: { 
    type: PickupDetailsSchema, 
    required: [true, 'Pickup details are required']
  },
  dropoffDetails: { 
    type: DropoffDetailsSchema, 
    required: [true, 'Dropoff details are required']
  },
  additionalStops: { 
    type: [AdditionalStopSchema],
    default: []
  },
  specialRequirements: { 
    type: SpecialRequirementsSchema
  },
  specialInstructions: { 
    type: String,
    trim: true,
    maxlength: [1000, 'Special instructions cannot exceed 1000 characters']
  },
  status: {
    type: String,
    enum: {
      values: Object.values(TransferRequestStatus),
      message: 'Invalid status value'
    },
    default: TransferRequestStatus.PENDING
  },
  requestNumber: {
    type: String,
    unique: true,
    trim: true
  },
  driverAssignment: { 
    type: DriverAssignmentSchema
  },
  trackingInfo: { 
    type: TrackingInfoSchema
  },
  paymentInfo: { 
    type: PaymentInfoSchema
  },
  confirmedAt: { type: Date },
  completedAt: { type: Date },
  cancelledAt: { type: Date },
  cancellationReason: { type: String, trim: true },
  rejectedAt: { type: Date },
  rejectionReason: { type: String, trim: true },
  rating: { 
    type: Number,
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  review: { 
    type: String,
    trim: true,
    maxlength: [1000, 'Review cannot exceed 1000 characters']
  },
  notes: { 
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  }
}, { 
  timestamps: true 
});

// Indexes for performance
TransferRequestSchema.index({ userId: 1, status: 1 });
// TransferRequestSchema.index({ requestNumber: 1 }); // Removed: duplicate of field-level unique: true
TransferRequestSchema.index({ 'transferBookingDetails.transferId': 1, status: 1 });
TransferRequestSchema.index({ status: 1, createdAt: -1 });
TransferRequestSchema.index({ 'pickupDetails.date': 1, 'pickupDetails.time': 1 });
TransferRequestSchema.index({ 'driverAssignment.driverId': 1 });

// Pre-save middleware to auto-generate request number
TransferRequestSchema.pre('save', function(next) {
  if (!this.requestNumber) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.requestNumber = `TXR-${timestamp}-${random}`;
    console.log('✅ Generated transfer request number:', this.requestNumber);
  }
  next();
});

export const TransferRequest = mongoose.model<ITransferRequest>('TransferRequest', TransferRequestSchema);