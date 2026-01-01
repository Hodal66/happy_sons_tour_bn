import mongoose, { Document, Schema } from 'mongoose';

export interface ITourGuide {
  name: string;
  rating: number;
  specialties: string[];
}

export interface IItineraryItem {
  time: string;
  activity: string;
  description: string;
}

export interface ITour extends Document {
  title: string;
  type: string;
  duration: string;
  price: number;
  rating: number;
  location: string;
  maxGroupSize: number;
  difficulty: string;
  image: string;
  images: string[];
  highlights: string[];
  included: string[];
  excluded: string[];
  available: boolean;
  description?: string;
  itinerary: IItineraryItem[];
  guide: ITourGuide;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const TourGuideSchema = new Schema({
  name: { 
    type: String, 
    required: [true, 'Guide name is required'],
    trim: true
  },
  rating: { 
    type: Number, 
    required: [true, 'Guide rating is required'],
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  specialties: { 
    type: [String], 
    required: [true, 'Guide specialties are required']
  }
}, { _id: false });

const ItineraryItemSchema = new Schema({
  time: { 
    type: String, 
    required: [true, 'Itinerary time is required'],
    trim: true
  },
  activity: { 
    type: String, 
    required: [true, 'Activity name is required'],
    trim: true
  },
  description: { 
    type: String, 
    required: [true, 'Activity description is required'],
    trim: true
  }
}, { _id: false });

const TourSchema = new Schema({
  title: { 
    type: String, 
    required: [true, 'Tour title is required'],
    trim: true
  },
  type: { 
    type: String, 
    required: [true, 'Tour type is required'],
    trim: true
  },
  duration: { 
    type: String, 
    required: [true, 'Tour duration is required'],
    trim: true
  },
  price: { 
    type: Number, 
    required: [true, 'Tour price is required'],
    min: [0, 'Price cannot be negative']
  },
  rating: { 
    type: Number, 
    default: 0,
    min: [0, 'Rating cannot be less than 0'],
    max: [5, 'Rating cannot be more than 5']
  },
  location: { 
    type: String, 
    required: [true, 'Location is required'],
    trim: true
  },
  maxGroupSize: { 
    type: Number, 
    required: [true, 'Maximum group size is required'],
    min: [1, 'Group size must be at least 1']
  },
  difficulty: { 
    type: String, 
    required: [true, 'Difficulty level is required'],
    enum: ['Easy', 'Moderate', 'Hard', 'Challenging'],
    trim: true
  },
  image: { 
    type: String, 
    required: [true, 'Main image is required']
  },
  images: { 
    type: [String], 
    default: [] 
  },
  highlights: { 
    type: [String], 
    required: [true, 'Tour highlights are required']
  },
  included: { 
    type: [String], 
    default: [] 
  },
  excluded: { 
    type: [String], 
    default: [] 
  },
  available: { 
    type: Boolean, 
    default: true 
  },
  description: { 
    type: String,
    trim: true
  },
  itinerary: { 
    type: [ItineraryItemSchema], 
    required: [true, 'Tour itinerary is required']
  },
  guide: { 
    type: TourGuideSchema, 
    required: [true, 'Tour guide information is required']
  },
  category: { 
    type: String, 
    required: [true, 'Tour category is required'],
    trim: true
  }
}, { 
  timestamps: true 
});

// Indexes for performance
TourSchema.index({ title: 'text', location: 'text', type: 'text' });
TourSchema.index({ type: 1, price: 1 });
TourSchema.index({ rating: -1 });
TourSchema.index({ location: 1, available: 1 });
TourSchema.index({ difficulty: 1, category: 1 });

export const Tour = mongoose.model<ITour>('Tour', TourSchema);