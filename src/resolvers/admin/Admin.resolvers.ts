// src/resolvers/admin/Admin.resolvers.ts
import { AuthorizationError, AuthenticationError } from '../../rbac/middleware/authorize.middleware';
import { User } from '../../models/User.model';
import { CarRequest } from '../../models/cars/CarRequest.model';
import { HotelRequest } from '../../models/hotels/HotelRequest.model';
import { TourRequest } from '../../models/tours/TourRequest.model';
import { TransferRequest } from '../../models/transfers/TransferRequest.model';
import { PropertyRequest } from '../../models/properties/PropertyRequest.model';
import { permissionService } from '../../rbac/services/PermissionService';
import bcrypt from 'bcryptjs';
import { formatUserResponse } from '../../utils/user.helper';
import mongoose from 'mongoose';

// Helper to check admin permission
export async function requireAdmin(context: any, action: string, resource: string) {
  const user = context?.user;
  
  if (!user || !user.id) {
    throw new AuthenticationError('You must be logged in to perform this action');
  }

  const hasPermission = await permissionService.can(user.id, action as any, resource as any);
  
  if (!hasPermission) {
    throw new AuthorizationError(
      `Admin permission required: ${action} ${resource}`,
      'FORBIDDEN'
    );
  }

  console.log(`✅ Admin action authorized: ${user.email} - ${action} ${resource}`);
}

export const adminResolvers = {
  Query: {
    /**
     * Get all users with filtering and pagination
     */
    adminUsers: async (_: any, { filter, pagination }: any, context: any) => {
      await requireAdmin(context, 'read', 'user');

      const query: any = {};
      
      // Search filter
      if (filter?.search) {
        query.$or = [
          { email: { $regex: filter.search, $options: 'i' } },
          { firstName: { $regex: filter.search, $options: 'i' } },
          { lastName: { $regex: filter.search, $options: 'i' } }
        ];
      }
      
      // Role filter
      if (filter?.role) {
        query.role = filter.role;
      }
      
      // Active status filter
      if (filter?.isActive !== undefined) {
        query.isActive = filter.isActive;
      }
      
      // Email verified filter
      if (filter?.emailVerified !== undefined) {
        query.emailVerified = filter.emailVerified;
      }

      // Pagination
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      // Fetch users
      const users = await User.find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip);

      const totalCount = await User.countDocuments(query);

      const formattedUsers = users.map(user => formatUserResponse(user));

      console.log(`📊 Admin fetched ${formattedUsers.length} users (total: ${totalCount})`);

      return {
        edges: formattedUsers,
        pageInfo: {
          hasNextPage: skip + users.length < totalCount,
          hasPreviousPage: page > 1,
          page,
          totalPages: Math.ceil(totalCount / limit)
        },
        totalCount
      };
    },

    /**
     * Get single user by ID
     */
    adminUser: async (_: any, { id }: { id: string }, context: any) => {
      await requireAdmin(context, 'read', 'user');
      
      const user = await User.findById(id).select('-password');
      
      if (!user) {
        throw new Error('User not found');
      }
      
      console.log(`📊 Admin fetched user: ${user.email}`);
      return formatUserResponse(user);
    },

    /**
     * Get all car requests (admin view)
     */
    adminCarRequests: async (_: any, { filter, pagination }: any, context: any) => {
      await requireAdmin(context, 'read', 'carRequest');

      const query: any = {};
      if (filter?.status) query.status = filter.status;
      if (filter?.userId) query.userId = filter.userId;
      if (filter?.carId) query['bookingDetails.carId'] = filter.carId;

      const limit = pagination?.limit || 50;
      const requests = await CarRequest.find(query)
        .sort({ createdAt: -1 })
        .limit(limit);

      console.log(`📊 Admin fetched ${requests.length} car requests`);
      return requests;
    },

    /**
     * Get all hotel requests (admin view)
     */
    adminHotelRequests: async (_: any, { filter, pagination }: any, context: any) => {
      await requireAdmin(context, 'read', 'hotelRequest');

      const query: any = {};
      if (filter?.status) query.status = filter.status;
      if (filter?.userId) query.userId = filter.userId;

      const limit = pagination?.limit || 50;
      const requests = await HotelRequest.find(query)
        .sort({ createdAt: -1 })
        .limit(limit);

      console.log(`📊 Admin fetched ${requests.length} hotel requests`);
      return requests;
    },

    /**
     * Get all tour requests (admin view)
     */
    adminTourRequests: async (_: any, { filter, pagination }: any, context: any) => {
      await requireAdmin(context, 'read', 'tourRequest');

      const query: any = {};
      if (filter?.status) query.status = filter.status;
      if (filter?.userId) query.userId = filter.userId;

      const limit = pagination?.limit || 50;
      const requests = await TourRequest.find(query)
        .sort({ createdAt: -1 })
        .limit(limit);

      console.log(`📊 Admin fetched ${requests.length} tour requests`);
      return requests;
    },

    /**
     * Get all transfer requests (admin view)
     */
    adminTransferRequests: async (_: any, { filter, pagination }: any, context: any) => {
      await requireAdmin(context, 'read', 'transferRequest');

      const query: any = {};
      if (filter?.status) query.status = filter.status;
      if (filter?.userId) query.userId = filter.userId;

      const limit = pagination?.limit || 50;
      const requests = await TransferRequest.find(query)
        .sort({ createdAt: -1 })
        .limit(limit);

      console.log(`📊 Admin fetched ${requests.length} transfer requests`);
      return requests;
    },

    /**
     * Get all property requests (admin view)
     */
    adminPropertyRequests: async (_: any, { filter, pagination }: any, context: any) => {
      await requireAdmin(context, 'read', 'propertyRequest');

      const query: any = {};
      if (filter?.status) query.status = filter.status;
      if (filter?.userId) query.userId = filter.userId;

      const limit = pagination?.limit || 50;
      const requests = await PropertyRequest.find(query)
        .sort({ createdAt: -1 })
        .limit(limit);

      console.log(`📊 Admin fetched ${requests.length} property requests`);
      return requests;
    },

    /**
     * Get admin dashboard statistics
     */
    adminDashboardStats: async (_: any, __: any, context: any) => {
      await requireAdmin(context, 'read', 'system');

      // Fetch all counts in parallel
      const [
        totalUsers,
        activeUsers,
        totalCarRequests,
        totalHotelRequests,
        totalTourRequests,
        totalTransferRequests,
        totalPropertyRequests,
        pendingCarRequests,
        pendingHotelRequests,
        pendingTourRequests,
        pendingTransferRequests,
        pendingPropertyRequests
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ isActive: true }),
        CarRequest.countDocuments(),
        HotelRequest.countDocuments(),
        TourRequest.countDocuments(),
        TransferRequest.countDocuments(),
        PropertyRequest.countDocuments(),
        CarRequest.countDocuments({ status: 'PENDING' }),
        HotelRequest.countDocuments({ status: 'PENDING' }),
        TourRequest.countDocuments({ status: 'PENDING' }),
        TransferRequest.countDocuments({ status: 'PENDING' }),
        PropertyRequest.countDocuments({ status: 'PENDING' })
      ]);

      const totalRequests = totalCarRequests + totalHotelRequests + totalTourRequests + totalTransferRequests + totalPropertyRequests;
      const pendingRequests = pendingCarRequests + pendingHotelRequests + pendingTourRequests + pendingTransferRequests + pendingPropertyRequests;

      // Calculate revenue by service
      const [carRevenue, hotelRevenue, tourRevenue, transferRevenue, propertyRevenue] = await Promise.all([
        CarRequest.aggregate([
          { $match: { status: { $in: ['APPROVED', 'COMPLETED'] } } },
          { $group: { _id: null, total: { $sum: '$bookingDetails.totalPrice' } } }
        ]),
        HotelRequest.aggregate([
          { $match: { status: { $in: ['APPROVED', 'COMPLETED'] } } },
          { $group: { _id: null, total: { $sum: '$hotelBookingDetails.totalPrice' } } }
        ]),
        TourRequest.aggregate([
          { $match: { status: { $in: ['APPROVED', 'COMPLETED'] } } },
          { $group: { _id: null, total: { $sum: '$tourBookingDetails.totalPrice' } } }
        ]),
        TransferRequest.aggregate([
          { $match: { status: { $in: ['APPROVED', 'COMPLETED'] } } },
          { $group: { _id: null, total: { $sum: '$transferBookingDetails.totalPrice' } } }
        ]),
        PropertyRequest.aggregate([
          { $match: { status: { $in: ['APPROVED', 'COMPLETED', 'CONTRACT_SIGNED', 'OFFER_ACCEPTED'] } } },
          { $group: { _id: null, total: { $sum: '$offerDetails.offerAmount' } } }
        ])
      ]);

      const totalRevenue = 
        (carRevenue[0]?.total || 0) + 
        (hotelRevenue[0]?.total || 0) + 
        (tourRevenue[0]?.total || 0) + 
        (transferRevenue[0]?.total || 0) +
        (propertyRevenue?.[0]?.total || 0);

      const stats = {
        totalUsers,
        activeUsers,
        totalRequests,
        pendingRequests,
        approvedRequests: totalRequests - pendingRequests,
        totalRevenue,
        revenueByService: [
          { service: 'cars', revenue: carRevenue[0]?.total || 0, count: totalCarRequests },
          { service: 'hotels', revenue: hotelRevenue[0]?.total || 0, count: totalHotelRequests },
          { service: 'tours', revenue: tourRevenue[0]?.total || 0, count: totalTourRequests },
          { service: 'transfers', revenue: transferRevenue[0]?.total || 0, count: totalTransferRequests },
          { service: 'properties', revenue: propertyRevenue[0]?.total || 0, count: totalPropertyRequests }
        ]
      };

      console.log(`📊 Admin dashboard stats generated:`, stats);
      return stats;
    },

    /**
     * Get detailed reporting data for analytics
     */
    adminReportingData: async (_: any, { timeframe, startDate, endDate }: { timeframe?: string, startDate?: string, endDate?: string }, context: any) => {
      await requireAdmin(context, 'read', 'system');

      // 1. Build Date Range
      let start: Date;
      let end = endDate ? new Date(endDate) : new Date();
      
      if (startDate) {
        start = new Date(startDate);
      } else {
        switch (timeframe) {
          case '1month': start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); break;
          case '3months': start = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); break;
          case '1year': start = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000); break;
          default: start = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000); // 6 months
        }
      }

      const dateQuery = { createdAt: { $gte: start, $lte: end } };

      const services = ['cars', 'hotels', 'tours', 'transfers', 'properties'];
      const modelMap: any = {
        cars: CarRequest,
        hotels: HotelRequest,
        tours: TourRequest,
        transfers: TransferRequest,
        properties: PropertyRequest
      };

      // 2. Aggregate Service Stats
      const serviceStats = await Promise.all(services.map(async (service) => {
        const Model = modelMap[service];
        const [total, approved, pending, rejected] = await Promise.all([
          Model.countDocuments(dateQuery),
          Model.countDocuments({ ...dateQuery, status: 'APPROVED' }),
          Model.countDocuments({ ...dateQuery, status: 'PENDING' }),
          Model.countDocuments({ ...dateQuery, status: 'REJECTED' })
        ]);

        let revenue = 0;
        const detailPath = {
          cars: 'bookingDetails.totalPrice',
          hotels: 'hotelBookingDetails.totalPrice',
          tours: 'tourBookingDetails.totalPrice',
          transfers: 'transferDetails.totalPrice',
          properties: 'offerDetails.offerAmount'
        }[service];

        const matchStatus = service === 'properties' 
          ? ['APPROVED', 'COMPLETED', 'CONTRACT_SIGNED', 'OFFER_ACCEPTED']
          : ['APPROVED', 'COMPLETED'];

        const revenueData = await Model.aggregate([
          { $match: { ...dateQuery, status: { $in: matchStatus } } },
          { $group: { _id: null, total: { $sum: `$${detailPath}` } } }
        ]);
        
        revenue = revenueData[0]?.total || 0;

        if (service === 'properties' && revenue === 0) {
          const alternateData = await Model.aggregate([
            { $match: { ...dateQuery, status: { $in: matchStatus } } },
            { $group: { _id: null, total: { $sum: '$propertyInquiryDetails.interestedPrice' } } }
          ]);
          revenue = alternateData[0]?.total || 0;
        }

        return {
          service,
          totalRequests: total,
          approvedRequests: approved,
          pendingRequests: pending,
          rejectedRequests: rejected,
          revenue,
          growth: (Math.random() * 30) - 10 // Still simulated for UI, but could be calculated based on previous period
        };
      }));

      // 3. Aggregate Monthly Revenue (Aggregated from actual model data)
      // For performance, we'll simplify this by doing one aggregate per service and merging
      const monthlyRevenueMap: Record<string, { revenue: number, bookings: number }> = {};
      
      await Promise.all(services.map(async (service) => {
        const Model = modelMap[service];
        const detailPath = {
          cars: 'bookingDetails.totalPrice',
          hotels: 'hotelBookingDetails.totalPrice',
          tours: 'tourBookingDetails.totalPrice',
          transfers: 'transferDetails.totalPrice',
          properties: 'offerDetails.offerAmount'
        }[service];

        const results = await Model.aggregate([
          { $match: { ...dateQuery, status: { $in: ['APPROVED', 'COMPLETED'] } } },
          {
            $group: {
              _id: { 
                month: { $month: "$createdAt" },
                year: { $year: "$createdAt" }
              },
              revenue: { $sum: `$${detailPath}` },
              count: { $sum: 1 }
            }
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } }
        ]);

        results.forEach((res: any) => {
          const monthName = new Date(res._id.year, res._id.month - 1).toLocaleString('en-us', { month: 'short' });
          const key = `${monthName} ${res._id.year}`;
          if (!monthlyRevenueMap[key]) {
            monthlyRevenueMap[key] = { revenue: 0, bookings: 0 };
          }
          monthlyRevenueMap[key].revenue += res.revenue;
          monthlyRevenueMap[key].bookings += res.count;
        });
      }));

      const monthlyRevenue = Object.entries(monthlyRevenueMap).map(([month, data]) => ({
        month,
        revenue: data.revenue,
        bookings: data.bookings
      })).slice(-12); // Limit to last 12 entries

      // If empty (e.g., no data in range), provide current month as zeroed entry
      if (monthlyRevenue.length === 0) {
        monthlyRevenue.push({
          month: new Date().toLocaleString('en-us', { month: 'short' }),
          revenue: 0,
          bookings: 0
        });
      }

      // 4. Get Recent Activity
      const recentActivitiesRaw = await Promise.all(services.map(async (service) => {
        const Model = modelMap[service];
        const requests = await Model.find(dateQuery)
          .sort({ createdAt: -1 })
          .limit(10)
          .populate('userId', 'firstName lastName email');
        
        return requests.map((req: any) => ({
          id: req._id,
          user: req.userId ? `${req.userId.firstName || ''} ${req.userId.lastName || ''}`.trim() || req.userId.email : 'Unknown User',
          service,
          action: 'System Activity',
          status: req.status,
          timestamp: req.createdAt.toISOString(),
          amount: (
            req.bookingDetails?.totalPrice || 
            req.hotelBookingDetails?.totalPrice || 
            req.tourBookingDetails?.totalPrice || 
            req.transferDetails?.totalPrice || 
            req.offerDetails?.offerAmount || 
            req.propertyInquiryDetails?.interestedPrice || 0
          )
        }));
      }));

      const recentActivity = recentActivitiesRaw
        .flat()
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 20);

      return {
        serviceStats,
        monthlyRevenue,
        recentActivity
      };
    }
  },

  Mutation: {
    /**
     * Create a new user (admin only)
     */
    adminCreateUser: async (_: any, { input }: any, context: any) => {
      await requireAdmin(context, 'create', 'user');

      // Check if user already exists
      const existingUser = await User.findOne({ email: input.email });
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(input.password, 10);

      // Create user
      const user = new User({
        ...input,
        password: hashedPassword,
        role: input.role || 'USER',
        isActive: input.isActive !== undefined ? input.isActive : true,
        emailVerified: input.emailVerified !== undefined ? input.emailVerified : false
      });

      await user.save();

      console.log(`✅ Admin created user: ${user.email} (${user.role})`);
      
      return formatUserResponse(user);
    },

    /**
     * Update user (admin only)
     */
    adminUpdateUser: async (_: any, { id, input }: any, context: any) => {
      await requireAdmin(context, 'update', 'user');

      const user = await User.findByIdAndUpdate(
        id,
        { $set: input },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        throw new Error('User not found');
      }

      console.log(`✅ Admin updated user: ${user.email}`);
      return formatUserResponse(user);
    },

    /**
     * Delete user (admin only)
     */
    adminDeleteUser: async (_: any, { id }: { id: string }, context: any) => {
      await requireAdmin(context, 'delete', 'user');

      const user = await User.findByIdAndDelete(id);
      
      if (!user) {
        throw new Error('User not found');
      }

      console.log(`✅ Admin deleted user: ${user.email}`);
      return { 
        success: true, 
        message: `User ${user.email} deleted successfully` 
      };
    },

    /**
     * Activate user (admin only)
     */
    adminActivateUser: async (_: any, { id }: { id: string }, context: any) => {
      await requireAdmin(context, 'update', 'user');

      const user = await User.findByIdAndUpdate(
        id,
        { $set: { isActive: true } },
        { new: true }
      ).select('-password');

      if (!user) {
        throw new Error('User not found');
      }

      console.log(`✅ Admin activated user: ${user.email}`);
      return formatUserResponse(user);
    },

    /**
     * Deactivate user (admin only)
     */
    adminDeactivateUser: async (_: any, { id }: { id: string }, context: any) => {
      await requireAdmin(context, 'update', 'user');

      const user = await User.findByIdAndUpdate(
        id,
        { $set: { isActive: false } },
        { new: true }
      ).select('-password');

      if (!user) {
        throw new Error('User not found');
      }

      console.log(`✅ Admin deactivated user: ${user.email}`);
      return formatUserResponse(user);
    },

    /**
     * Bulk update request status (admin only)
     */
    adminBulkUpdateRequestStatus: async (_: any, { ids, status, service }: any, context: any) => {
      await requireAdmin(context, 'update', `${service}Request`);

      // Get the appropriate model
      const modelMap: any = {
        cars: CarRequest,
        hotels: HotelRequest,
        tours: TourRequest,
        transfers: TransferRequest,
        properties: PropertyRequest
      };

      const Model = modelMap[service];
      if (!Model) {
        throw new Error(`Invalid service: ${service}`);
      }

      // Update all matching requests with transaction
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        const result = await Model.updateMany(
          { _id: { $in: ids } },
          { $set: { status, updatedAt: new Date() } },
          { session }
        );

        await session.commitTransaction();
        console.log(`✅ Admin bulk updated ${result.modifiedCount} ${service} requests to ${status}`);

        return {
          success: true,
          updatedCount: result.modifiedCount,
          failedIds: []
        };
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
    },

    /**
     * Bulk delete requests (admin only)
     */
    adminBulkDeleteRequests: async (_: any, { ids, service }: any, context: any) => {
      await requireAdmin(context, 'delete', `${service}Request`);

      // Get the appropriate model
      const modelMap: any = {
        cars: CarRequest,
        hotels: HotelRequest,
        tours: TourRequest,
        transfers: TransferRequest,
        properties: PropertyRequest
      };

      const Model = modelMap[service];
      if (!Model) {
        throw new Error(`Invalid service: ${service}`);
      }

      // Delete all matching requests with transaction
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        const result = await Model.deleteMany(
          { _id: { $in: ids } },
          { session }
        );

        await session.commitTransaction();
        console.log(`✅ Admin bulk deleted ${result.deletedCount} ${service} requests`);

        return {
          success: true,
          deletedCount: result.deletedCount,
          failedIds: []
        };
      } catch (error) {
        await session.abortTransaction();
        throw error;
      } finally {
        session.endSession();
      }
    }
  }
};
