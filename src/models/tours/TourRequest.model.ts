import mongoose, { Document, Schema } from 'mongoose';

export enum TourRequestStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  COMPLETED = 'COMPLETED'
}

export interface IParticipantInfo {
  fullName: string;
  email: string;
  phone: string;
  age?: number;
  specialNeeds?: string;
}

export interface ITourBookingDetails {
  tourId: string;
  tourTitle: string;
  tourDate: string;
  tourTime: string;
  numberOfParticipants: number;
  totalPrice: number;
  meetingPoint: string;
  duration: string;
}

export interface ITourRequest extends Document {
  userId?: string;
  tourBookingDetails: ITourBookingDetails;
  participantInfo: IParticipantInfo;
  additionalParticipants?: IParticipantInfo[];
  specialRequests?: string;
  status: TourRequestStatus;
  requestNumber: string;
  confirmedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  completedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ParticipantInfoSchema = new Schema({
  fullName: { 
    type: String, 
    required: [true, 'Participant full name is required'],
    trim: true
  },
  email: { 
    type: String, 
    required: [true, 'Participant email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
  },
  phone: { 
    type: String, 
    required: [true, 'Participant phone is required'],
    trim: true
  },
  age: { 
    type: Number,
    min: [1, 'Age must be at least 1'],
    max: [150, 'Age cannot exceed 150']
  },
  specialNeeds: { 
    type: String,
    trim: true
  }
}, { _id: false });

const TourBookingDetailsSchema = new Schema({
  tourId: { 
    type: String, 
    required: [true, 'Tour ID is required'],
    trim: true
  },
  tourTitle: { 
    type: String, 
    required: [true, 'Tour title is required'],
    trim: true
  },
  tourDate: { 
    type: String, 
    required: [true, 'Tour date is required']
  },
  tourTime: { 
    type: String, 
    required: [true, 'Tour time is required'],
    trim: true
  },
  numberOfParticipants: { 
    type: Number, 
    required: [true, 'Number of participants is required'],
    min: [1, 'Must have at least 1 participant']
  },
  totalPrice: { 
    type: Number, 
    required: [true, 'Total price is required'],
    min: [0, 'Price cannot be negative']
  },
  meetingPoint: { 
    type: String, 
    required: [true, 'Meeting point is required'],
    trim: true
  },
  duration: { 
    type: String, 
    required: [true, 'Tour duration is required'],
    trim: true
  }
}, { _id: false });

const TourRequestSchema = new Schema({
  userId: { 
    type: String,
    trim: true
  },
  tourBookingDetails: { 
    type: TourBookingDetailsSchema, 
    required: [true, 'Tour booking details are required']
  },
  participantInfo: { 
    type: ParticipantInfoSchema, 
    required: [true, 'Primary participant information is required']
  },
  additionalParticipants: { 
    type: [ParticipantInfoSchema],
    default: []
  },
  specialRequests: { 
    type: String,
    trim: true,
    maxlength: [1000, 'Special requests cannot exceed 1000 characters']
  },
  status: {
    type: String,
    enum: {
      values: Object.values(TourRequestStatus),
      message: 'Invalid status value'
    },
    default: TourRequestStatus.PENDING
  },
  requestNumber: {
    type: String,
    unique: true,
    trim: true
  },
  confirmedAt: { 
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

// Indexes for performance
TourRequestSchema.index({ userId: 1, status: 1 });
// TourRequestSchema.index({ requestNumber: 1 }); // Removed: duplicate of field-level unique: true
TourRequestSchema.index({ 'tourBookingDetails.tourId': 1, status: 1 });
TourRequestSchema.index({ status: 1, createdAt: -1 });
TourRequestSchema.index({ 'tourBookingDetails.tourDate': 1 });

// Pre-save middleware to auto-generate request number
TourRequestSchema.pre('save', function(next) {
  if (!this.requestNumber) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.requestNumber = `TRQ-${timestamp}-${random}`;
    console.log('✅ Generated tour request number:', this.requestNumber);
  }
  next();
});

export const TourRequest = mongoose.model<ITourRequest>('TourRequest', TourRequestSchema);