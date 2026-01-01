import mongoose, { Document, Schema } from 'mongoose';

export enum PropertyRequestStatus {
  INQUIRY = 'INQUIRY',
  VIEWING_SCHEDULED = 'VIEWING_SCHEDULED',
  VIEWING_COMPLETED = 'VIEWING_COMPLETED',
  OFFER_SUBMITTED = 'OFFER_SUBMITTED',
  OFFER_ACCEPTED = 'OFFER_ACCEPTED',
  OFFER_REJECTED = 'OFFER_REJECTED',
  UNDER_NEGOTIATION = 'UNDER_NEGOTIATION',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  CONTRACT_SIGNED = 'CONTRACT_SIGNED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REJECTED = 'REJECTED'
}

export interface IBuyerInfo {
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
  currentAddress?: string;
  employmentStatus?: string;
  annualIncome?: number;
  preApproved?: boolean;
}

export interface IPropertyInquiryDetails {
  propertyId: string;
  propertyTitle: string;
  propertyType: string;
  listingType: string;
  inquiryType: string;
  interestedPrice?: number;
  proposedPrice?: number;
  preferredMoveInDate?: string;
  leaseDuration?: number;
  numberOfOccupants?: number;
  hasChildren?: boolean;
  hasPets?: boolean;
  petDetails?: string;
}

export interface IViewingAppointment {
  date: string;
  time: string;
  duration: number;
  status: string;
  notes?: string;
  confirmedAt?: Date;
}

export interface IFinancialInfo {
  preApprovalLetter?: boolean;
  preApprovalAmount?: number;
  downPaymentAmount?: number;
  mortgagePreApproved?: boolean;
  financingType?: string;
  bankName?: string;
  loanOfficerName?: string;
  loanOfficerContact?: string;
}

export interface IOfferDetails {
  offerAmount?: number;
  earnestMoney?: number;
  closingDate?: string;
  contingencies?: string[];
  additionalTerms?: string;
  offerExpiryDate?: string;
  submittedAt?: Date;
}

export interface IDocumentInfo {
  idVerification?: boolean;
  proofOfIncome?: boolean;
  creditReport?: boolean;
  employmentVerification?: boolean;
  bankStatements?: boolean;
  rentalHistory?: boolean;
  references?: string[];
}

export interface IPropertyRequest extends Document {
  userId?: string;
  propertyInquiryDetails: IPropertyInquiryDetails;
  buyerInfo: IBuyerInfo;
  viewingAppointments?: IViewingAppointment[];
  financialInfo?: IFinancialInfo;
  offerDetails?: IOfferDetails;
  documentInfo?: IDocumentInfo;
  specialRequirements?: string;
  status: PropertyRequestStatus;
  requestNumber: string;
  agentNotes?: string;
  internalNotes?: string;
  scheduledAt?: Date;
  viewedAt?: Date;
  offerSubmittedAt?: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
  completedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  contractSignedAt?: Date;
  rating?: number;
  review?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BuyerInfoSchema = new Schema({
  fullName: { 
    type: String, 
    required: [true, 'Buyer full name is required'],
    trim: true
  },
  email: { 
    type: String, 
    required: [true, 'Buyer email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address']
  },
  phone: { 
    type: String, 
    required: [true, 'Buyer phone is required'],
    trim: true
  },
  countryCode: { 
    type: String, 
    required: [true, 'Country code is required'],
    trim: true
  },
  currentAddress: { 
    type: String,
    trim: true
  },
  employmentStatus: { 
    type: String,
    trim: true
  },
  annualIncome: { 
    type: Number,
    min: [0, 'Annual income cannot be negative']
  },
  preApproved: { 
    type: Boolean,
    default: false
  }
}, { _id: false });

const PropertyInquiryDetailsSchema = new Schema({
  propertyId: { 
    type: String, 
    required: [true, 'Property ID is required'],
    trim: true
  },
  propertyTitle: { 
    type: String, 
    required: [true, 'Property title is required'],
    trim: true
  },
  propertyType: { 
    type: String, 
    required: [true, 'Property type is required'],
    trim: true
  },
  listingType: { 
    type: String, 
    required: [true, 'Listing type is required'],
    trim: true
  },
  inquiryType: { 
    type: String, 
    required: [true, 'Inquiry type is required'],
    enum: ['VIEWING_REQUEST', 'INFORMATION_REQUEST', 'OFFER_SUBMISSION', 'RENTAL_APPLICATION', 'GENERAL_INQUIRY'],
    trim: true
  },
  interestedPrice: { 
    type: Number,
    min: [0, 'Price cannot be negative']
  },
  proposedPrice: { 
    type: Number,
    min: [0, 'Proposed price cannot be negative']
  },
  preferredMoveInDate: { 
    type: String
  },
  leaseDuration: { 
    type: Number,
    min: [1, 'Lease duration must be at least 1 month']
  },
  numberOfOccupants: { 
    type: Number,
    min: [1, 'Must have at least 1 occupant']
  },
  hasChildren: { 
    type: Boolean,
    default: false
  },
  hasPets: { 
    type: Boolean,
    default: false
  },
  petDetails: { 
    type: String,
    trim: true
  }
}, { _id: false });

const ViewingAppointmentSchema = new Schema({
  date: { 
    type: String, 
    required: true
  },
  time: { 
    type: String, 
    required: true,
    trim: true
  },
  duration: { 
    type: Number,
    default: 30,
    min: [15, 'Viewing duration must be at least 15 minutes']
  },
  status: { 
    type: String,
    enum: ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'],
    default: 'PENDING'
  },
  notes: { 
    type: String,
    trim: true
  },
  confirmedAt: { 
    type: Date
  }
}, { _id: false });

const FinancialInfoSchema = new Schema({
  preApprovalLetter: { 
    type: Boolean,
    default: false
  },
  preApprovalAmount: { 
    type: Number,
    min: [0, 'Pre-approval amount cannot be negative']
  },
  downPaymentAmount: { 
    type: Number,
    min: [0, 'Down payment cannot be negative']
  },
  mortgagePreApproved: { 
    type: Boolean,
    default: false
  },
  financingType: { 
    type: String,
    enum: ['CONVENTIONAL', 'FHA', 'VA', 'USDA', 'CASH', 'OTHER'],
    trim: true
  },
  bankName: { 
    type: String,
    trim: true
  },
  loanOfficerName: { 
    type: String,
    trim: true
  },
  loanOfficerContact: { 
    type: String,
    trim: true
  }
}, { _id: false });

const OfferDetailsSchema = new Schema({
  offerAmount: { 
    type: Number,
    min: [0, 'Offer amount cannot be negative']
  },
  earnestMoney: { 
    type: Number,
    min: [0, 'Earnest money cannot be negative']
  },
  closingDate: { 
    type: String
  },
  contingencies: { 
    type: [String],
    default: []
  },
  additionalTerms: { 
    type: String,
    trim: true
  },
  offerExpiryDate: { 
    type: String
  },
  submittedAt: { 
    type: Date
  }
}, { _id: false });

const DocumentInfoSchema = new Schema({
  idVerification: { 
    type: Boolean,
    default: false
  },
  proofOfIncome: { 
    type: Boolean,
    default: false
  },
  creditReport: { 
    type: Boolean,
    default: false
  },
  employmentVerification: { 
    type: Boolean,
    default: false
  },
  bankStatements: { 
    type: Boolean,
    default: false
  },
  rentalHistory: { 
    type: Boolean,
    default: false
  },
  references: { 
    type: [String],
    default: []
  }
}, { _id: false });

const PropertyRequestSchema = new Schema({
  userId: { 
    type: String,
    trim: true
  },
  propertyInquiryDetails: { 
    type: PropertyInquiryDetailsSchema, 
    required: [true, 'Property inquiry details are required']
  },
  buyerInfo: { 
    type: BuyerInfoSchema, 
    required: [true, 'Buyer information is required']
  },
  viewingAppointments: { 
    type: [ViewingAppointmentSchema],
    default: []
  },
  financialInfo: { 
    type: FinancialInfoSchema
  },
  offerDetails: { 
    type: OfferDetailsSchema
  },
  documentInfo: { 
    type: DocumentInfoSchema
  },
  specialRequirements: { 
    type: String,
    trim: true,
    maxlength: [1000, 'Special requirements cannot exceed 1000 characters']
  },
  status: {
    type: String,
    enum: {
      values: Object.values(PropertyRequestStatus),
      message: 'Invalid status value'
    },
    default: PropertyRequestStatus.INQUIRY
  },
  requestNumber: {
    type: String,
    unique: true,
    trim: true
  },
  agentNotes: { 
    type: String,
    trim: true,
    maxlength: [2000, 'Agent notes cannot exceed 2000 characters']
  },
  internalNotes: { 
    type: String,
    trim: true,
    maxlength: [2000, 'Internal notes cannot exceed 2000 characters']
  },
  scheduledAt: { type: Date },
  viewedAt: { type: Date },
  offerSubmittedAt: { type: Date },
  approvedAt: { type: Date },
  rejectedAt: { type: Date },
  rejectionReason: { 
    type: String,
    trim: true
  },
  completedAt: { type: Date },
  cancelledAt: { type: Date },
  cancellationReason: { 
    type: String,
    trim: true
  },
  contractSignedAt: { type: Date },
  rating: { 
    type: Number,
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  review: { 
    type: String,
    trim: true,
    maxlength: [1000, 'Review cannot exceed 1000 characters']
  }
}, { 
  timestamps: true 
});

// Indexes for performance
PropertyRequestSchema.index({ userId: 1, status: 1 });
// PropertyRequestSchema.index({ requestNumber: 1 }); // Removed: duplicate of field-level unique: true
PropertyRequestSchema.index({ 'propertyInquiryDetails.propertyId': 1, status: 1 });
PropertyRequestSchema.index({ status: 1, createdAt: -1 });
PropertyRequestSchema.index({ 'viewingAppointments.date': 1, 'viewingAppointments.time': 1 });

// Pre-save middleware to auto-generate request number
PropertyRequestSchema.pre('save', function(next) {
  if (!this.requestNumber) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.requestNumber = `PRQ-${timestamp}-${random}`;
    console.log('✅ Generated property request number:', this.requestNumber);
  }
  next();
});

export const PropertyRequest = mongoose.model<IPropertyRequest>('PropertyRequest', PropertyRequestSchema);