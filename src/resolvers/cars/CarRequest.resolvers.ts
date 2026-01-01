import { CarRequest, CarRequestStatus, ICarRequest } from '../../models/cars/CarRequest.model';
import { Car } from '../../models/cars/Car.model';
import { ApolloError, UserInputError } from 'apollo-server';
import { sendEmailNotification, sendStatusUpdateNotification } from '../../middleware/emailNotification.middleware';
import { NotificationService } from '../../services/NotificationService';
import { NotificationType } from '../../models/Notification.model';
import { User } from '../../models/User.model';
import { requireAdmin } from '../admin/Admin.resolvers';

// Helper function to check car availability
const checkCarAvailabilityHelper = async (carId: string, startDate: string, endDate: string, excludeRequestId?: string) => {
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new UserInputError('Invalid date format', { code: 'INVALID_DATE_FORMAT' });
    }

    const query: any = {
      'bookingDetails.carId': carId,
      status: { $in: [CarRequestStatus.PENDING, CarRequestStatus.APPROVED] },
      $or: [
        {
          'bookingDetails.pickupDate': { $lte: endDate },
          'bookingDetails.dropoffDate': { $gte: startDate }
        }
      ]
    };

    if (excludeRequestId) {
      query._id = { $ne: excludeRequestId };
    }

    const conflictingRequests = await CarRequest.find(query);

    return {
      available: conflictingRequests.length === 0,
      conflictingRequests,
      message: conflictingRequests.length === 0 
        ? 'Car is available for the selected dates' 
        : `Car has ${conflictingRequests.length} conflicting booking(s)`
    };
  } catch (error) {
    console.error('Availability check error:', error);
    throw error instanceof UserInputError ? error : new ApolloError('Failed to check car availability', 'INTERNAL_SERVER_ERROR');
  }
};

// Helper to transform Mongoose document to GraphQL response
const transformCarRequest = (carRequest: any) => {
  const customerInfo = carRequest.customerInfo || {};
  const bookingDetails = carRequest.bookingDetails || {};
  
  return {
    id: carRequest._id?.toString() || '',
    userId: carRequest.userId || null,
    bookingDetails: {
      carId: bookingDetails.carId || '',
      carName: bookingDetails.carName || '',
      pickupDate: bookingDetails.pickupDate || '',
      dropoffDate: bookingDetails.dropoffDate || '',
      pickupTime: bookingDetails.pickupTime || '',
      dropoffTime: bookingDetails.dropoffTime || '',
      pickupLocation: bookingDetails.pickupLocation || '',
      totalDays: bookingDetails.totalDays || 0,
      totalPrice: bookingDetails.totalPrice || 0
    },
    customerInfo: {
      fullName: customerInfo.fullName || '',
      email: customerInfo.email || '',
      phone: customerInfo.phone || '',
      driverLicense: customerInfo.driverLicense || '',
      emergencyContact: customerInfo.emergencyContact || null
    },
    specialRequests: carRequest.specialRequests || null,
    status: typeof carRequest.status === 'string' ? carRequest.status.toUpperCase() : (carRequest.status || CarRequestStatus.PENDING),
    requestNumber: carRequest.requestNumber || '',
    createdAt: carRequest.createdAt ? carRequest.createdAt.toISOString() : new Date().toISOString(),
    updatedAt: carRequest.updatedAt ? carRequest.updatedAt.toISOString() : new Date().toISOString(),
    approvedAt: carRequest.approvedAt ? carRequest.approvedAt.toISOString() : null,
    rejectedAt: carRequest.rejectedAt ? carRequest.rejectedAt.toISOString() : null,
    rejectionReason: carRequest.rejectionReason || null,
    completedAt: carRequest.completedAt ? carRequest.completedAt.toISOString() : null,
    notes: carRequest.notes || null,
    user: null
  };
};

export const carRequestResolvers = {
  Query: {
    carRequest: async (_: any, { id }: { id: string }) => {
      try {
        const carRequest = await CarRequest.findById(id);
        if (!carRequest) {
          throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
        }
        return transformCarRequest(carRequest);
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Get car request error:', error);
        throw new ApolloError('Failed to fetch car request', 'INTERNAL_SERVER_ERROR');
      }
    },

    carRequests: async (_: any, { filter = {}, limit = 10, offset = 0 }: any, context: any) => {
      try {
        await requireAdmin(context, 'read', 'carRequest');
        const query: any = {};

        if (filter.status) query.status = filter.status;
        if (filter.userId) query.userId = filter.userId;
        if (filter.carId) query['bookingDetails.carId'] = filter.carId;
        if (filter.dateRange) {
          const { start, end } = filter.dateRange;
          if (!start || !end) {
            throw new UserInputError('Invalid date range', { code: 'INVALID_DATE_RANGE' });
          }
          query.$or = [
            { 'bookingDetails.pickupDate': { $gte: start, $lte: end } },
            { 'bookingDetails.dropoffDate': { $gte: start, $lte: end } }
          ];
        }

        const requests = await CarRequest.find(query)
          .sort({ createdAt: -1 })
          .limit(Math.min(limit, 100))
          .skip(offset);

        return requests.map(transformCarRequest);
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Get car requests error:', error);
        throw new ApolloError('Failed to fetch car requests', 'INTERNAL_SERVER_ERROR');
      }
    },

    myCarRequests: async (_: any, { status, userId }: { status?: CarRequestStatus; userId?: string }, context: any) => {
      try {
        const effectiveUserId = userId || context?.user?.id;
        
        if (!effectiveUserId) {
          return [];
        }

        const query: any = { userId: effectiveUserId };
        if (status) query.status = status;

        const requests = await CarRequest.find(query).sort({ createdAt: -1 });
        return requests.map(transformCarRequest);
      } catch (error) {
        console.error('Get user car requests error:', error);
        throw new ApolloError('Failed to fetch car requests', 'INTERNAL_SERVER_ERROR');
      }
    },

    carRequestByNumber: async (_: any, { requestNumber }: { requestNumber: string }) => {
      try {
        const carRequest = await CarRequest.findOne({ requestNumber });
        if (!carRequest) {
          throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
        }
        return transformCarRequest(carRequest);
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Get car request by number error:', error);
        throw new ApolloError('Failed to fetch car request', 'INTERNAL_SERVER_ERROR');
      }
    },

    checkCarAvailability: async (_: any, { carId, startDate, endDate }: { carId: string; startDate: string; endDate: string }) => {
      try {
        const car = await Car.findById(carId);
        if (!car) {
          throw new UserInputError('Car not found', { code: 'CAR_NOT_FOUND' });
        }

        if (!car.available) {
          return {
            available: false,
            conflictingRequests: [],
            message: 'Car is currently not available for booking'
          };
        }

        const availability = await checkCarAvailabilityHelper(carId, startDate, endDate);
        
        return {
          available: availability.available,
          conflictingRequests: availability.conflictingRequests.map(transformCarRequest),
          message: availability.message
        };
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Check car availability error:', error);
        throw new ApolloError('Failed to check car availability', 'INTERNAL_SERVER_ERROR');
      }
    }
  },

  Mutation: {
    createCarRequest: async (_: any, { input }: { input: any }, context: any) => {
      try {
        // Validate required fields
        if (!input.bookingDetails || !input.customerInfo) {
          throw new UserInputError('Booking details and customer info are required', { code: 'INVALID_INPUT' });
        }

        // Verify car exists and is available
        const car = await Car.findById(input.bookingDetails.carId);
        if (!car) {
          throw new UserInputError('Car not found', { code: 'CAR_NOT_FOUND' });
        }

        if (!car.available) {
          throw new UserInputError('Car is not available for booking', { code: 'CAR_UNAVAILABLE' });
        }

        // Check availability - Validate pickup/dropoff dates
        const pickupDate = new Date(input.bookingDetails.pickupDate);
        const dropoffDate = new Date(input.bookingDetails.dropoffDate);
        
        if (isNaN(pickupDate.getTime()) || isNaN(dropoffDate.getTime())) {
          throw new UserInputError('Invalid date format', { code: 'INVALID_DATE_FORMAT' });
        }

        if (dropoffDate <= pickupDate) {
          throw new UserInputError('Dropoff date must be after pickup date', { code: 'INVALID_DATE_RANGE' });
        }

        const availability = await checkCarAvailabilityHelper(
          input.bookingDetails.carId,
          input.bookingDetails.pickupDate,
          input.bookingDetails.dropoffDate
        );

        if (!availability.available) {
          throw new UserInputError(`Car is not available for the selected dates: ${availability.message}`, {
            code: 'DATE_UNAVAILABLE'
          });
        }

        // Extract userId from context if user is authenticated
        const userId = context?.user?.id || input.userId || null;
        
        console.log(`🔐 Creating car request for ${userId ? 'authenticated user' : 'guest'}: ${userId || 'N/A'}`);

        // Create the car request
        const carRequest = new CarRequest({
          ...input,
          userId, // Assign the userId from context or input
          status: CarRequestStatus.PENDING,
          requestNumber: `CR-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
          createdAt: new Date(),
          updatedAt: new Date()
        });

        const savedCarRequest = await carRequest.save();

        console.log(`✅ Car request created: ${savedCarRequest.requestNumber}`);

        // Create in-app notification for admin
        NotificationService.notifyAdmins({
          title: 'New Car Request',
          message: `New request ${savedCarRequest.requestNumber} from ${savedCarRequest.customerInfo.fullName} for ${savedCarRequest.bookingDetails.carName}`,
          type: NotificationType.NEW_REQUEST,
          link: `/admin/car-requests`,
          service: 'cars'
        });

        // Create in-app notification for user if authenticated
        if (savedCarRequest.userId) {
          NotificationService.create({
            userId: savedCarRequest.userId,
            title: 'Car Request Received',
            message: `Your request ${savedCarRequest.requestNumber} for ${savedCarRequest.bookingDetails.carName} has been received.`,
            type: NotificationType.INFO,
            link: `/dashboard/bookings`,
            service: 'cars'
          });
        }

        console.log(`📧 Sending email notifications...`);

        // Prepare email details
        const emailDetails = {
          requestId: savedCarRequest.id.toString(),
          requestNumber: savedCarRequest.requestNumber,
          carName: savedCarRequest.bookingDetails.carName,
          pickupDate: new Date(savedCarRequest.bookingDetails.pickupDate).toLocaleDateString(),
          dropoffDate: new Date(savedCarRequest.bookingDetails.dropoffDate).toLocaleDateString(),
          pickupTime: savedCarRequest.bookingDetails.pickupTime,
          dropoffTime: savedCarRequest.bookingDetails.dropoffTime,
          pickupLocation: savedCarRequest.bookingDetails.pickupLocation,
          totalDays: savedCarRequest.bookingDetails.totalDays,
          totalPrice: savedCarRequest.bookingDetails.totalPrice.toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD'
          }),
          customerName: savedCarRequest.customerInfo.fullName,
          customerEmail: savedCarRequest.customerInfo.email,
          customerPhone: savedCarRequest.customerInfo.phone,
          driverLicense: savedCarRequest.customerInfo.driverLicense,
          emergencyContact: savedCarRequest.customerInfo.emergencyContact ? 
            `${savedCarRequest.customerInfo.emergencyContact.name} - ${savedCarRequest.customerInfo.emergencyContact.phone}` : 
            'Not provided',
          specialRequests: savedCarRequest.specialRequests || '',
          notes: savedCarRequest.notes || '',
          status: '⏳ Pending Review'
        };

        // Send email notifications in background
        const contextForEmail = {
          user: {
            id: savedCarRequest.userId || `guest-${savedCarRequest._id}`,
            email: savedCarRequest.customerInfo.email,
            name: savedCarRequest.customerInfo.fullName
          }
        };

        sendEmailNotification(
          contextForEmail,
          'car',
          savedCarRequest.id.toString(),
          emailDetails
        ).catch(error => {
          console.error('Background email error:', error.message);
        });

        return transformCarRequest(savedCarRequest);
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Create car request error:', error);
        throw new ApolloError('Failed to create car request', 'INTERNAL_SERVER_ERROR');
      }
    },

    updateCarRequestStatus: async (_: any, { id, input }: { id: string; input: any }, context: any) => {
      try {
        await requireAdmin(context, 'update', 'carRequest');
        const carRequest = await CarRequest.findById(id);
        if (!carRequest) {
          throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
        }

        const previousStatus = carRequest.status;

        // Update fields
        carRequest.status = input.status;
        if (input.notes) carRequest.notes = input.notes;
        if (input.rejectionReason && input.status === CarRequestStatus.REJECTED) {
          carRequest.rejectionReason = input.rejectionReason;
          carRequest.rejectedAt = new Date();
        }
        if (input.status === CarRequestStatus.APPROVED) {
          carRequest.approvedAt = new Date();
        }
        if (input.status === CarRequestStatus.COMPLETED) {
          carRequest.completedAt = new Date();
        }
        carRequest.updatedAt = new Date();

        const savedCarRequest = await carRequest.save();

        console.log(`✅ Car request ${savedCarRequest.requestNumber} status updated: ${previousStatus} → ${input.status}`);

        // Send status update email if status changed
        if (previousStatus !== input.status) {
          // Create in-app notification for user
          if (savedCarRequest.userId) {
            NotificationService.create({
              userId: savedCarRequest.userId,
              title: 'Request Status Updated',
              message: `Your car request ${savedCarRequest.requestNumber} status has been updated to ${input.status}`,
              type: input.status === CarRequestStatus.APPROVED ? NotificationType.SUCCESS : NotificationType.INFO,
              link: `/dashboard/bookings`,
              service: 'cars'
            });
          }

          sendStatusUpdateNotification(
            savedCarRequest.customerInfo.email,
            savedCarRequest.customerInfo.fullName,
            savedCarRequest.id.toString(),
            'car',
            previousStatus,
            input.status,
            input.notes || ''
          ).catch(error => {
            console.error('Background status email error:', error.message);
          });
        }

        return transformCarRequest(savedCarRequest);
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Update car request status error:', error);
        throw new ApolloError('Failed to update car request status', 'INTERNAL_SERVER_ERROR');
      }
    },

    cancelCarRequest: async (_: any, { id, reason }: { id: string; reason?: string }) => {
      try {
        const carRequest = await CarRequest.findById(id);
        if (!carRequest) {
          throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
        }

        if (carRequest.status !== CarRequestStatus.PENDING) {
          throw new UserInputError('Can only cancel pending requests', { code: 'INVALID_STATUS' });
        }

        const previousStatus = carRequest.status;

        carRequest.status = CarRequestStatus.CANCELLED;
        if (reason) carRequest.notes = reason;
        carRequest.updatedAt = new Date();

        const savedCarRequest = await carRequest.save();

        console.log(`✅ Car request ${savedCarRequest.requestNumber} cancelled`);

        // Send status update email
        sendStatusUpdateNotification(
          savedCarRequest.customerInfo.email,
          savedCarRequest.customerInfo.fullName,
          savedCarRequest.id.toString(),
          'car',
          previousStatus,
          CarRequestStatus.CANCELLED,
          reason || ''
        ).catch(error => {
          console.error('Background cancellation email error:', error.message);
        });

        return transformCarRequest(savedCarRequest);
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Cancel car request error:', error);
        throw new ApolloError('Failed to cancel car request', 'INTERNAL_SERVER_ERROR');
      }
    },

    completeCarRequest: async (_: any, { id, notes }: { id: string; notes?: string }, context: any) => {
      try {
        await requireAdmin(context, 'update', 'carRequest');
        const carRequest = await CarRequest.findById(id);
        if (!carRequest) {
          throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
        }

        if (carRequest.status !== CarRequestStatus.APPROVED) {
          throw new UserInputError('Can only complete approved requests', { code: 'INVALID_STATUS' });
        }

        const previousStatus = carRequest.status;

        carRequest.status = CarRequestStatus.COMPLETED;
        carRequest.completedAt = new Date();
        if (notes) carRequest.notes = notes;
        carRequest.updatedAt = new Date();

        const savedCarRequest = await carRequest.save();

        console.log(`✅ Car request ${savedCarRequest.requestNumber} completed`);

        // Send status update email
        sendStatusUpdateNotification(
          savedCarRequest.customerInfo.email,
          savedCarRequest.customerInfo.fullName,
          savedCarRequest.id.toString(),
          'car',
          previousStatus,
          CarRequestStatus.COMPLETED,
          notes || ''
        ).catch(error => {
          console.error('Background completion email error:', error.message);
        });

        return transformCarRequest(savedCarRequest);
      } catch (error) {
        if (error instanceof UserInputError) throw error;
        console.error('Complete car request error:', error);
        throw new ApolloError('Failed to complete car request', 'INTERNAL_SERVER_ERROR');
      }
    }
  },

  CarRequest: {
    user: async (parent: any) => {
      if (!parent.userId) return null;
      try {
        return await User.findById(parent.userId);
      } catch (error) {
        console.error('Error fetching user for car request:', error);
        return null;
      }
    }
  }
};


// import { CarRequest, CarRequestStatus, ICarRequest } from '../../models/cars/CarRequest.model';
// import { Car } from '../../models/cars/Car.model';
// import { ApolloError, UserInputError } from 'apollo-server';
// import { sendEmailNotification, sendStatusUpdateNotification } from '../../middleware/emailNotification.middleware';

// // Configuration for email recipients
// const EMAIL_CONFIG = {
//   USER_EMAIL: 'mhthodol@gmail.com',
//   ADMIN_EMAIL: 'happysonstour@gmail.com',
//   ADDITIONAL_ADMINS: [] as string[]
// };

// // Helper function to check car availability
// const checkCarAvailabilityHelper = async (carId: string, startDate: string, endDate: string, excludeRequestId?: string) => {
//   try {
//     const start = new Date(startDate);
//     const end = new Date(endDate);

//     if (isNaN(start.getTime()) || isNaN(end.getTime())) {
//       throw new UserInputError('Invalid date format', { code: 'INVALID_DATE_FORMAT' });
//     }

//     const query: any = {
//       'bookingDetails.carId': carId,
//       status: { $in: [CarRequestStatus.PENDING, CarRequestStatus.APPROVED] },
//       $or: [
//         {
//           'bookingDetails.pickupDate': { $lte: endDate },
//           'bookingDetails.dropoffDate': { $gte: startDate }
//         }
//       ]
//     };

//     if (excludeRequestId) {
//       query._id = { $ne: excludeRequestId };
//     }

//     const conflictingRequests = await CarRequest.find(query);

//     return {
//       available: conflictingRequests.length === 0,
//       conflictingRequests,
//       message: conflictingRequests.length === 0 
//         ? 'Car is available for the selected dates' 
//         : `Car has ${conflictingRequests.length} conflicting booking(s)`
//     };
//   } catch (error) {
//     console.error('Availability check error:', error);
//     throw error instanceof UserInputError ? error : new ApolloError('Failed to check car availability', 'INTERNAL_SERVER_ERROR');
//   }
// };

// // Helper function to send email notifications
// const sendCarRequestEmails = async (
//   carRequest: ICarRequest, 
//   action: 'created' | 'status_updated',
//   oldStatus?: string
// ) => {
//   try {
//     const { customerInfo, bookingDetails, status, requestNumber, _id, notes, specialRequests } = carRequest;
    
//     // Type assertion for _id
//     const requestId = (_id as any).toString();
    
//     // Ensure dates are valid before formatting
//     const pickupDate = new Date(bookingDetails.pickupDate);
//     const dropoffDate = new Date(bookingDetails.dropoffDate);
    
//     const baseDetails = {
//       requestId,
//       requestNumber,
//       type: 'car',
//       carName: bookingDetails.carName,
//       pickupDate: isNaN(pickupDate.getTime()) ? bookingDetails.pickupDate : pickupDate.toLocaleDateString('en-US', {
//         weekday: 'long',
//         year: 'numeric',
//         month: 'long',
//         day: 'numeric'
//       }),
//       dropoffDate: isNaN(dropoffDate.getTime()) ? bookingDetails.dropoffDate : dropoffDate.toLocaleDateString('en-US', {
//         weekday: 'long',
//         year: 'numeric',
//         month: 'long',
//         day: 'numeric'
//       }),
//       pickupTime: bookingDetails.pickupTime,
//       dropoffTime: bookingDetails.dropoffTime,
//       pickupLocation: bookingDetails.pickupLocation,
//       totalDays: bookingDetails.totalDays,
//       totalPrice: bookingDetails.totalPrice.toLocaleString('en-US', {
//         style: 'currency',
//         currency: 'USD'
//       }),
//       customerName: customerInfo.fullName,
//       customerEmail: customerInfo.email,
//       customerPhone: customerInfo.phone,
//       driverLicense: customerInfo.driverLicense,
//       emergencyContact: customerInfo.emergencyContact ? 
//         `${customerInfo.emergencyContact.name} - ${customerInfo.emergencyContact.phone || 'Not provided'}` : 
//         'Not provided',
//       submittedAt: new Date().toLocaleString('en-US', {
//         weekday: 'long',
//         year: 'numeric',
//         month: 'long',
//         day: 'numeric',
//         hour: '2-digit',
//         minute: '2-digit'
//       })
//     };

//     if (action === 'created') {
//       const context = {
//         user: {
//           id: carRequest.userId || `guest-${requestId}`,
//           email: customerInfo.email,
//           firstName: customerInfo.fullName.split(' ')[0],
//           lastName: customerInfo.fullName.split(' ').slice(1).join(' ') || '',
//           role: carRequest.userId ? 'user' : 'guest'
//         }
//       };

//       const userDetails = {
//         ...baseDetails,
//         status: 'Received',
//         specialRequests: specialRequests || '',
//         notes: notes || '',
//         action: 'confirmation'
//       };

//       await sendEmailNotification(
//         context,
//         'car',
//         requestId,
//         {
//           ...userDetails,
//           recipientType: 'user',
//           recipientEmail: customerInfo.email
//         }
//       );
      
//       console.log(`📧 Confirmation email queued for user: ${customerInfo.email}`);
      
//       // Send to admin
//       const adminDetails = {
//         ...baseDetails,
//         status: '⏳ Pending Review',
//         specialRequests: specialRequests || 'None',
//         notes: notes || 'No additional notes',
//         action: 'notification',
//         adminNotes: `New car request submitted by ${customerInfo.fullName}`
//       };

//       await sendEmailNotification(
//         { user: { id: 'admin', email: EMAIL_CONFIG.ADMIN_EMAIL, firstName: 'Admin', lastName: '', role: 'admin' } },
//         'car',
//         requestId,
//         {
//           ...adminDetails,
//           recipientType: 'admin',
//           recipientEmail: 'happysonstour@gmail.com'
//         }
//       );
      
//       console.log(`📧 Notification email queued for admin: ${EMAIL_CONFIG.ADMIN_EMAIL}`);
//     } 
//     else if (action === 'status_updated' && oldStatus) {
//       const statusUpdateDetails = {
//         ...baseDetails,
//         oldStatus: formatStatusForDisplay(oldStatus),
//         newStatus: formatStatusForDisplay(status),
//         notes: notes || '',
//         specialRequests: specialRequests || ''
//       };

//       // Send to user
//       await sendStatusUpdateNotification(
//         customerInfo.email,
//         customerInfo.fullName,
//         requestId,
//         'car',
//         oldStatus,
//         status,
//         notes || ''
//       );
      
//       console.log(`📧 Status update email queued for user: ${customerInfo.email}`);
//     }
//   } catch (emailError: any) {
//     console.error('❌ Non-critical email error (request still processed):', emailError.message || emailError);
//   }
// };

// // Helper function to format status for display
// const formatStatusForDisplay = (status: string): string => {
//   const statusMap: Record<string, string> = {
//     'pending': '⏳ Pending Review',
//     'approved': '✅ Approved',
//     'rejected': '❌ Rejected',
//     'cancelled': '🚫 Cancelled',
//     'completed': '🏁 Completed'
//   };
  
//   return statusMap[status.toLowerCase()] || status.charAt(0).toUpperCase() + status.slice(1);
// };

// // Helper to transform Mongoose document to GraphQL response
// const transformCarRequest = (carRequest: ICarRequest) => {
//   // Use type assertion for _id
//   const id = (carRequest._id as any)?.toString() || '';
  
//   // Handle potential null/undefined values
//   const customerInfo = carRequest.customerInfo || {} as any;
//   const bookingDetails = carRequest.bookingDetails || {} as any;
  
//   return {
//     id,
//     userId: carRequest.userId || null,
//     bookingDetails: {
//       carId: bookingDetails.carId || '',
//       carName: bookingDetails.carName || '',
//       pickupDate: bookingDetails.pickupDate || '',
//       dropoffDate: bookingDetails.dropoffDate || '',
//       pickupTime: bookingDetails.pickupTime || '',
//       dropoffTime: bookingDetails.dropoffTime || '',
//       pickupLocation: bookingDetails.pickupLocation || '',
//       totalDays: bookingDetails.totalDays || 0,
//       totalPrice: bookingDetails.totalPrice || 0
//     },
//     customerInfo: {
//       fullName: customerInfo.fullName || '',
//       email: customerInfo.email || '',
//       phone: customerInfo.phone || '',
//       driverLicense: customerInfo.driverLicense || '',
//       emergencyContact: customerInfo.emergencyContact || null
//     },
//     specialRequests: carRequest.specialRequests || null,
//     status: carRequest.status || CarRequestStatus.PENDING,
//     requestNumber: carRequest.requestNumber || '',
//     createdAt: carRequest.createdAt ? carRequest.createdAt.toISOString() : new Date().toISOString(),
//     updatedAt: carRequest.updatedAt ? carRequest.updatedAt.toISOString() : new Date().toISOString(),
//     approvedAt: carRequest.approvedAt ? carRequest.approvedAt.toISOString() : null,
//     rejectedAt: carRequest.rejectedAt ? carRequest.rejectedAt.toISOString() : null,
//     rejectionReason: carRequest.rejectionReason || null,
//     completedAt: carRequest.completedAt ? carRequest.completedAt.toISOString() : null,
//     notes: carRequest.notes || null,
//     user: null
//   };
// };

// export const carRequestResolvers = {
//   Query: {
//     carRequest: async (_: any, { id }: { id: string }) => {
//       try {
//         const carRequest = await CarRequest.findById(id);
//         if (!carRequest) {
//           throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
//         }
//         return transformCarRequest(carRequest);
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Get car request error:', error);
//         throw new ApolloError('Failed to fetch car request', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     carRequests: async (_: any, { filter = {}, limit = 10, offset = 0 }: any) => {
//       try {
//         const query: any = {};

//         if (filter.status) query.status = filter.status;
//         if (filter.userId) query.userId = filter.userId;
//         if (filter.carId) query['bookingDetails.carId'] = filter.carId;
//         if (filter.dateRange) {
//           const { start, end } = filter.dateRange;
//           if (!start || !end) {
//             throw new UserInputError('Invalid date range', { code: 'INVALID_DATE_RANGE' });
//           }
//           query.$or = [
//             { 'bookingDetails.pickupDate': { $gte: start, $lte: end } },
//             { 'bookingDetails.dropoffDate': { $gte: start, $lte: end } }
//           ];
//         }

//         const requests = await CarRequest.find(query)
//           .sort({ createdAt: -1 })
//           .limit(Math.min(limit, 100))
//           .skip(offset);

//         return requests.map(transformCarRequest);
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Get car requests error:', error);
//         throw new ApolloError('Failed to fetch car requests', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     myCarRequests: async (_: any, { status, userId }: { status?: CarRequestStatus; userId?: string }) => {
//       try {
//         const query: any = {};
//         if (userId) query.userId = userId;
//         if (status) query.status = status;

//         const requests = await CarRequest.find(query).sort({ createdAt: -1 });
//         return requests.map(transformCarRequest);
//       } catch (error) {
//         console.error('Get user car requests error:', error);
//         throw new ApolloError('Failed to fetch car requests', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     carRequestByNumber: async (_: any, { requestNumber }: { requestNumber: string }) => {
//       try {
//         const carRequest = await CarRequest.findOne({ requestNumber });
//         if (!carRequest) {
//           throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
//         }
//         return transformCarRequest(carRequest);
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Get car request by number error:', error);
//         throw new ApolloError('Failed to fetch car request', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     checkCarAvailability: async (_: any, { carId, startDate, endDate }: { carId: string; startDate: string; endDate: string }) => {
//       try {
//         const car = await Car.findById(carId);
//         if (!car) {
//           throw new UserInputError('Car not found', { code: 'CAR_NOT_FOUND' });
//         }

//         if (!car.available) {
//           return {
//             available: false,
//             conflictingRequests: [],
//             message: 'Car is currently not available for booking'
//           };
//         }

//         const availability = await checkCarAvailabilityHelper(carId, startDate, endDate);
        
//         return {
//           available: availability.available,
//           conflictingRequests: availability.conflictingRequests.map(transformCarRequest),
//           message: availability.message
//         };
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Check car availability error:', error);
//         throw new ApolloError('Failed to check car availability', 'INTERNAL_SERVER_ERROR');
//       }
//     }
//   },

//   Mutation: {
//     createCarRequest: async (_: any, { input }: { input: any }, context: any) => {
//       try {
//         // Validate required fields
//         if (!input.bookingDetails || !input.customerInfo) {
//           throw new UserInputError('Booking details and customer info are required', { code: 'INVALID_INPUT' });
//         }

//         // For testing: Use test email
//         const testUserEmail = EMAIL_CONFIG.USER_EMAIL;
//         console.log(`🧪 Using test user email: ${testUserEmail}`);
        
//         const inputWithTestEmail = {
//           ...input,
//           customerInfo: {
//             ...input.customerInfo,
//             email: testUserEmail
//           }
//         };

//         // Verify car exists and is available
//         const car = await Car.findById(inputWithTestEmail.bookingDetails.carId);
//         if (!car) {
//           throw new UserInputError('Car not found', { code: 'CAR_NOT_FOUND' });
//         }

//         if (!car.available) {
//           throw new UserInputError('Car is not available for booking', { code: 'CAR_UNAVAILABLE' });
//         }

//         // Check availability - Validate pickup/dropoff dates
//         const pickupDate = new Date(inputWithTestEmail.bookingDetails.pickupDate);
//         const dropoffDate = new Date(inputWithTestEmail.bookingDetails.dropoffDate);
        
//         if (isNaN(pickupDate.getTime()) || isNaN(dropoffDate.getTime())) {
//           throw new UserInputError('Invalid date format', { code: 'INVALID_DATE_FORMAT' });
//         }

//         if (dropoffDate <= pickupDate) {
//           throw new UserInputError('Dropoff date must be after pickup date', { code: 'INVALID_DATE_RANGE' });
//         }

//         const availability = await checkCarAvailabilityHelper(
//           inputWithTestEmail.bookingDetails.carId,
//           inputWithTestEmail.bookingDetails.pickupDate,
//           inputWithTestEmail.bookingDetails.dropoffDate
//         );

//         if (!availability.available) {
//           throw new UserInputError(`Car is not available for the selected dates: ${availability.message}`, {
//             code: 'DATE_UNAVAILABLE'
//           });
//         }

//         // Create the car request
//         const carRequest = new CarRequest({
//           ...inputWithTestEmail,
//           status: CarRequestStatus.PENDING,
//           requestNumber: `CR-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
//           createdAt: new Date(),
//           updatedAt: new Date()
//         });

//         const savedCarRequest = await carRequest.save();

//         console.log(`✅ Car request created: ${savedCarRequest.requestNumber}`);
//         console.log(`📧 Test emails to: User=${testUserEmail}, Admin=${EMAIL_CONFIG.ADMIN_EMAIL}`);

//         // Send email notifications
//         sendCarRequestEmails(savedCarRequest, 'created')
//           .catch(error => {
//             console.error('Background email error:', error.message);
//           });

//         // Create a plain object with the modified email
//         const responseData = {
//           ...savedCarRequest.toObject(),
//           customerInfo: {
//             ...savedCarRequest.customerInfo,
//             email: input.customerInfo.email // Return original email
//           }
//         };

//         // Transform to GraphQL response
//         return transformCarRequest(responseData as unknown as ICarRequest);
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Create car request error:', error);
//         throw new ApolloError('Failed to create car request', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     updateCarRequestStatus: async (_: any, { id, input }: { id: string; input: any }) => {
//       try {
//         const carRequest = await CarRequest.findById(id);
//         if (!carRequest) {
//           throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
//         }

//         const previousStatus = carRequest.status;

//         // Update fields
//         carRequest.status = input.status;
//         if (input.notes) carRequest.notes = input.notes;
//         if (input.rejectionReason && input.status === CarRequestStatus.REJECTED) {
//           carRequest.rejectionReason = input.rejectionReason;
//           carRequest.rejectedAt = new Date();
//         }
//         if (input.status === CarRequestStatus.APPROVED) {
//           carRequest.approvedAt = new Date();
//         }
//         if (input.status === CarRequestStatus.COMPLETED) {
//           carRequest.completedAt = new Date();
//         }
//         carRequest.updatedAt = new Date();

//         const savedCarRequest = await carRequest.save();

//         console.log(`✅ Car request ${savedCarRequest.requestNumber} status updated: ${previousStatus} → ${input.status}`);

//         // Send status update email
//         if (previousStatus !== input.status) {
//           sendCarRequestEmails(savedCarRequest, 'status_updated', previousStatus)
//             .catch(error => {
//               console.error('Background status email error:', error.message);
//             });
//         }

//         return transformCarRequest(savedCarRequest);
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Update car request status error:', error);
//         throw new ApolloError('Failed to update car request status', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     cancelCarRequest: async (_: any, { id, reason }: { id: string; reason?: string }) => {
//       try {
//         const carRequest = await CarRequest.findById(id);
//         if (!carRequest) {
//           throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
//         }

//         if (carRequest.status !== CarRequestStatus.PENDING) {
//           throw new UserInputError('Can only cancel pending requests', { code: 'INVALID_STATUS' });
//         }

//         const previousStatus = carRequest.status;

//         carRequest.status = CarRequestStatus.CANCELLED;
//         if (reason) carRequest.notes = reason;
//         carRequest.updatedAt = new Date();

//         const savedCarRequest = await carRequest.save();

//         console.log(`✅ Car request ${savedCarRequest.requestNumber} cancelled`);

//         // Send status update email
//         sendCarRequestEmails(savedCarRequest, 'status_updated', previousStatus)
//           .catch(error => {
//             console.error('Background cancellation email error:', error.message);
//           });

//         return transformCarRequest(savedCarRequest);
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Cancel car request error:', error);
//         throw new ApolloError('Failed to cancel car request', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     completeCarRequest: async (_: any, { id, notes }: { id: string; notes?: string }) => {
//       try {
//         const carRequest = await CarRequest.findById(id);
//         if (!carRequest) {
//           throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
//         }

//         if (carRequest.status !== CarRequestStatus.APPROVED) {
//           throw new UserInputError('Can only complete approved requests', { code: 'INVALID_STATUS' });
//         }

//         const previousStatus = carRequest.status;

//         carRequest.status = CarRequestStatus.COMPLETED;
//         carRequest.completedAt = new Date();
//         if (notes) carRequest.notes = notes;
//         carRequest.updatedAt = new Date();

//         const savedCarRequest = await carRequest.save();

//         console.log(`✅ Car request ${savedCarRequest.requestNumber} completed`);

//         // Send status update email
//         sendCarRequestEmails(savedCarRequest, 'status_updated', previousStatus)
//           .catch(error => {
//             console.error('Background completion email error:', error.message);
//           });

//         return transformCarRequest(savedCarRequest);
//       } catch (error) {
//         if (error instanceof UserInputError) throw error;
//         console.error('Complete car request error:', error);
//         throw new ApolloError('Failed to complete car request', 'INTERNAL_SERVER_ERROR');
//       }
//     },

//     testCarRequestEmailNotification: async (_: any, { requestId }: { requestId: string }) => {
//       try {
//         const carRequest = await CarRequest.findById(requestId);
//         if (!carRequest) {
//           throw new UserInputError('Car request not found', { code: 'CAR_REQUEST_NOT_FOUND' });
//         }

//         console.log(`🧪 Testing email notifications for request: ${carRequest.requestNumber}`);
        
//         // Send test emails
//         await sendCarRequestEmails(carRequest, 'created');
        
//         return {
//           success: true,
//           message: 'Test email notifications sent successfully',
//           userEmail: carRequest.customerInfo.email,
//           adminEmails: [EMAIL_CONFIG.ADMIN_EMAIL, ...EMAIL_CONFIG.ADDITIONAL_ADMINS]
//         };
//       } catch (error) {
//         console.error('Test email notification error:', error);
//         return {
//           success: false,
//           message: 'Failed to send test email notifications',
//           userEmail: '',
//           adminEmails: []
//         };
//       }
//     }
//   },

//   CarRequest: {
//     user: async (parent: any) => {
//       return null; // Placeholder for user relation
//     }
//   }
// };


