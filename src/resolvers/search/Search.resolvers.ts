import { User } from '../../models/User.model';
import { Hotel } from '../../models/hotels/Hotel.model';
import { Tour } from '../../models/tours/Tour.model';
import { Car } from '../../models/cars/Car.model';
import { Property } from '../../models/properties/Property.model';
import { Transfer } from '../../models/transfers/Transfer.model';
import { CarRequest } from '../../models/cars/CarRequest.model';
import { HotelRequest } from '../../models/hotels/HotelRequest.model';
import { TourRequest } from '../../models/tours/TourRequest.model';
import { TransferRequest } from '../../models/transfers/TransferRequest.model';
import { PropertyRequest } from '../../models/properties/PropertyRequest.model';

interface SearchResult {
  id: string;
  entity: string;
  label: string;
  description?: string;
  route: string;
  allowedRoles: string[];
  metadata?: any;
  score: number;
}

export const searchResolvers = {
  Query: {
    globalSearch: async (_: any, { query }: { query: string }, context: any) => {
      if (!query || query.length < 2) return [];

      const userRole = context.user?.role || 'PUBLIC';
      const userId = context.user?.id;
      const results: SearchResult[] = [];
      
      // Enhanced regex for partial matching
      const regex = new RegExp(query.split('').join('.*'), 'i');
      const exactRegex = new RegExp(query, 'i');
      
      const isStaff = ['AGENT', 'ADMIN'].includes(userRole);
      const isAdmin = userRole === 'ADMIN';

      // Calculate relevance score
      const calculateScore = (text: string, searchTerm: string): number => {
        const lowerText = text.toLowerCase();
        const lowerTerm = searchTerm.toLowerCase();
        
        if (lowerText === lowerTerm) return 100;
        if (lowerText.startsWith(lowerTerm)) return 90;
        if (lowerText.includes(lowerTerm)) return 70;
        return 50;
      };

      try {
        // PARALLEL DATABASE QUERIES
        const [hotels, tours, cars, props, transfers, users, carReqs, hotelReqs, tourReqs, transferReqs, propReqs] = await Promise.all([
          // Hotels - PUBLIC
          Hotel.find({ 
            $or: [
              { name: exactRegex }, 
              { city: exactRegex }, 
              { location: exactRegex },
              { description: exactRegex },
              { address: exactRegex }
            ] 
          }).select('name city location description _id pricePerNight').limit(10).lean(),
          
          // Tours - PUBLIC
          Tour.find({ 
            $or: [
              { title: exactRegex }, 
              { location: exactRegex },
              { description: exactRegex }
            ] 
          }).select('title location description _id price duration').limit(10).lean(),
          
          // Cars - PUBLIC
          Car.find({ 
            $or: [
              { brand: exactRegex }, 
              { model: exactRegex },
              { category: exactRegex }
            ] 
          }).select('brand model category _id pricePerDay').limit(10).lean(),
          
          // Properties - PUBLIC
          Property.find({
            $or: [
              { title: exactRegex },
              { type: exactRegex },
              { 'location.city': exactRegex }
            ]
          }).select('title type location _id').limit(10).lean(),
          
          // Transfers - PUBLIC
          Transfer.find({
            $or: [
              { type: exactRegex },
              { from: exactRegex },
              { to: exactRegex }
            ]
          }).select('type from to _id basePrice').limit(10).lean(),
          
          // Users - STAFF ONLY
          isStaff ? User.find({
            $or: [
              { email: exactRegex }, 
              { firstName: exactRegex }, 
              { lastName: exactRegex },
              { phoneNumber: exactRegex }
            ]
          }).select('firstName lastName email _id role phoneNumber').limit(10).lean() : Promise.resolve([]),
          
          // Car Requests - USER sees own, STAFF sees all
          isStaff 
            ? CarRequest.find({}).select('requestNumber status userId _id createdAt').limit(10).lean()
            : (userId ? CarRequest.find({ userId }).select('requestNumber status _id createdAt').limit(5).lean() : Promise.resolve([])),
          
          // Hotel Requests
          isStaff 
            ? HotelRequest.find({}).select('requestNumber status userId _id createdAt').limit(10).lean()
            : (userId ? HotelRequest.find({ userId }).select('requestNumber status _id createdAt').limit(5).lean() : Promise.resolve([])),
          
          // Tour Requests
          isStaff 
            ? TourRequest.find({}).select('requestNumber status userId _id createdAt').limit(10).lean()
            : (userId ? TourRequest.find({ userId }).select('requestNumber status _id createdAt').limit(5).lean() : Promise.resolve([])),
          
          // Transfer Requests
          isStaff 
            ? TransferRequest.find({}).select('requestNumber status userId _id createdAt').limit(10).lean()
            : (userId ? TransferRequest.find({ userId }).select('requestNumber status _id createdAt').limit(5).lean() : Promise.resolve([])),
          
          // Property Requests
          isStaff 
            ? PropertyRequest.find({}).select('requestNumber status userId _id createdAt').limit(10).lean()
            : (userId ? PropertyRequest.find({ userId }).select('requestNumber status _id createdAt').limit(5).lean() : Promise.resolve([]))
        ]);

        // Process Hotels
        hotels.forEach((hotel: any) => {
          const score = calculateScore(hotel.name, query);
          results.push({
            id: hotel._id.toString(),
            entity: 'HOTEL',
            label: hotel.name,
            description: `${hotel.city || ''} • $${hotel.pricePerNight || 'N/A'}/night`,
            route: `/hotels/${hotel._id}`,
            allowedRoles: ['USER', 'AGENT', 'ADMIN', 'PUBLIC'],
            metadata: { city: hotel.city, price: hotel.pricePerNight },
            score
          });
        });

        // Process Tours
        tours.forEach((tour: any) => {
          const score = calculateScore(tour.title, query);
          results.push({
            id: tour._id.toString(),
            entity: 'TOUR',
            label: tour.title,
            description: `${tour.location || ''} • ${tour.duration || 'N/A'} • $${tour.price || 'N/A'}`,
            route: `/tours/${tour._id}`,
            allowedRoles: ['USER', 'AGENT', 'ADMIN', 'PUBLIC'],
            metadata: { location: tour.location, duration: tour.duration },
            score
          });
        });

        // Process Cars
        cars.forEach((car: any) => {
          const label = `${car.brand} ${car.model}`;
          const score = calculateScore(label, query);
          results.push({
            id: car._id.toString(),
            entity: 'CAR',
            label,
            description: `${car.category || 'Car'} • $${car.pricePerDay || 'N/A'}/day`,
            route: `/cars/${car._id}`,
            allowedRoles: ['USER', 'AGENT', 'ADMIN', 'PUBLIC'],
            metadata: { category: car.category },
            score
          });
        });

        // Process Properties
        props.forEach((prop: any) => {
          const score = calculateScore(prop.title, query);
          results.push({
            id: prop._id.toString(),
            entity: 'PROPERTY',
            label: prop.title,
            description: `${prop.type || 'Property'} • ${prop.location?.city || ''}`,
            route: `/properties/${prop._id}`,
            allowedRoles: ['USER', 'AGENT', 'ADMIN', 'PUBLIC'],
            metadata: { type: prop.type },
            score
          });
        });

        // Process Transfers
        transfers.forEach((transfer: any) => {
          const score = calculateScore(transfer.type || '', query);
          results.push({
            id: transfer._id.toString(),
            entity: 'TRANSFER',
            label: `${transfer.type || 'Transfer'}`,
            description: `${transfer.from || ''} → ${transfer.to || ''} • $${transfer.basePrice || 'N/A'}`,
            route: `/transfers/${transfer._id}`,
            allowedRoles: ['USER', 'AGENT', 'ADMIN', 'PUBLIC'],
            metadata: { from: transfer.from, to: transfer.to },
            score
          });
        });

        // Process Users (STAFF ONLY)
        if (isStaff) {
          users.forEach((user: any) => {
            const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
            const label = fullName || user.email;
            const score = calculateScore(label, query);
            
            results.push({
              id: user._id.toString(),
              entity: 'USER',
              label,
              description: `${user.email} • ${user.role || 'USER'}`,
              route: isAdmin ? `/admin/users` : `/agent/users`,
              allowedRoles: ['AGENT', 'ADMIN'],
              metadata: { role: user.role, email: user.email },
              score
            });
          });
        }

        // Process Requests (USER sees own, STAFF sees all)
        const processRequests = (reqs: any[], type: string, adminRoute: string) => {
          reqs.forEach((req: any) => {
            results.push({
              id: req._id.toString(),
              entity: `${type.toUpperCase()}_REQUEST`,
              label: `${type} Request ${req.requestNumber || req._id.toString().slice(-6)}`,
              description: `Status: ${req.status || 'Pending'}`,
              route: isStaff ? `/admin/${adminRoute}` : `/dashboard`,
              allowedRoles: userId ? ['USER', 'AGENT', 'ADMIN'] : ['AGENT', 'ADMIN'],
              metadata: { status: req.status },
              score: 60
            });
          });
        };

        processRequests(carReqs, 'Car', 'car-requests');
        processRequests(hotelReqs, 'Hotel', 'hotel-requests');
        processRequests(tourReqs, 'Tour', 'tour-requests');
        processRequests(transferReqs, 'Transfer', 'transfer-request');
        processRequests(propReqs, 'Property', 'property-requests');

      } catch (err) {
        console.error('Global Search Error:', err);
      }

      // Sort by relevance score (descending)
      results.sort((a, b) => b.score - a.score);

      // Return top 30 results
      return results.slice(0, 30);
    }
  }
};
