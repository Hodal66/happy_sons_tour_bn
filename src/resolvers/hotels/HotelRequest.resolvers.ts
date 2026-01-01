import { HotelRequest, HotelRequestStatus, IHotelRequest } from '../../models/hotels/HotelRequest.model';
import { Hotel } from '../../models/hotels/Hotel.model';
import { ApolloError, UserInputError } from 'apollo-server';
import { sendEmailNotification, sendStatusUpdateNotification } from '../../middleware/emailNotification.middleware';
import { NotificationService } from '../../services/NotificationService';
import { NotificationType } from '../../models/Notification.model';
import { User } from '../../models/User.model';
import { requireAdmin } from '../admin/Admin.resolvers';

interface HotelRequestFilter {
  status?: HotelRequestStatus;
  userId?: string;
  hotelId?: string;
  dateRange?: {
    start: string;
    end: string;
  };
}

interface CreateHotelRequestInput {
  hotelBookingDetails: {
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
  };
  guestInfo: {
    fullName: string;
    email: string;
    phone: string;
    idNumber: string;
    emergencyContact?: {
      name?: string;
      phone?: string;
    };
  };
  specialRequests?: string;
}

interface UpdateHotelRequestStatusInput {
  status: HotelRequestStatus;
  notes?: string;
  rejectionReason?: string;
}

export const hotelRequestResolvers = {
  Query: {
    /**
     * Get a single hotel booking request by ID
     */
    hotelRequest: async (_: any, { id }: { id: string }): Promise<IHotelRequest | null> => {
      try {
        const request = await HotelRequest.findById(id);
        
        if (!request) {
          throw new UserInputError('Hotel booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching hotel request:', error);
        throw new ApolloError(`Failed to fetch hotel booking request: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Get all hotel booking requests with filtering
     */
    hotelRequests: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: HotelRequestFilter; limit?: number; offset?: number },
      context: any
    ): Promise<IHotelRequest[]> => {
      try {
        await requireAdmin(context, 'read', 'hotelRequest');
        const query: any = {};

        if (filter) {
          if (filter.status) {
            query.status = filter.status;
          }
          if (filter.userId) {
            query.userId = filter.userId;
          }
          if (filter.hotelId) {
            query['hotelBookingDetails.hotelId'] = filter.hotelId;
          }
          if (filter.dateRange) {
            query.$or = [
              {
                'hotelBookingDetails.checkInDate': {
                  $gte: filter.dateRange.start,
                  $lte: filter.dateRange.end
                }
              },
              {
                'hotelBookingDetails.checkOutDate': {
                  $gte: filter.dateRange.start,
                  $lte: filter.dateRange.end
                }
              }
            ];
          }
        }

        const requests = await HotelRequest.find(query)
          .sort({ createdAt: -1 })
          .limit(limit)
          .skip(offset);

        return requests;
      } catch (error: any) {
        console.error('Error fetching hotel requests:', error);
        throw new ApolloError(`Failed to fetch hotel booking requests: ${error.message}`, 'REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get current user's hotel booking requests
     */
    myHotelRequests: async (
      _: any,
      { status, userId }: { status?: HotelRequestStatus; userId?: string },
      context: any
    ): Promise<IHotelRequest[]> => {
      try {
        const effectiveUserId = userId || context?.user?.id;
        
        if (!effectiveUserId) {
          return [];
        }

        const query: any = { userId: effectiveUserId };

        if (status) {
          query.status = status;
        }

        const requests = await HotelRequest.find(query).sort({ createdAt: -1 });

        return requests;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching user hotel requests:', error);
        throw new ApolloError(`Failed to fetch your hotel bookings: ${error.message}`, 'USER_REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get hotel booking request by request number
     */
    hotelRequestByNumber: async (
      _: any,
      { requestNumber }: { requestNumber: string }
    ): Promise<IHotelRequest | null> => {
      try {
        const request = await HotelRequest.findOne({ requestNumber });

        if (!request) {
          throw new UserInputError('Hotel booking not found with this request number', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching hotel request by number:', error);
        throw new ApolloError(`Failed to fetch hotel booking: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Check hotel room availability for specific dates
     */
    checkHotelAvailability: async (
      _: any,
      { hotelId, startDate, endDate }: { hotelId: string; startDate: string; endDate: string }
    ): Promise<{ available: boolean; availableRooms: number; conflictingRequests: IHotelRequest[]; message: string }> => {
      try {
        const hotel = await Hotel.findById(hotelId);

        if (!hotel) {
          throw new UserInputError('Hotel not found', {
            code: 'HOTEL_NOT_FOUND'
          });
        }

        if (!hotel.available) {
          return {
            available: false,
            availableRooms: 0,
            conflictingRequests: [],
            message: 'This hotel is currently not accepting bookings.'
          };
        }

        // Find all conflicting bookings
        const conflictingRequests = await HotelRequest.find({
          'hotelBookingDetails.hotelId': hotelId,
          status: { $in: [HotelRequestStatus.PENDING, HotelRequestStatus.APPROVED] },
          $or: [
            {
              $and: [
                { 'hotelBookingDetails.checkInDate': { $lte: startDate } },
                { 'hotelBookingDetails.checkOutDate': { $gte: startDate } }
              ]
            },
            {
              $and: [
                { 'hotelBookingDetails.checkInDate': { $lte: endDate } },
                { 'hotelBookingDetails.checkOutDate': { $gte: endDate } }
              ]
            },
            {
              $and: [
                { 'hotelBookingDetails.checkInDate': { $gte: startDate } },
                { 'hotelBookingDetails.checkOutDate': { $lte: endDate } }
              ]
            }
          ]
        });

        // Calculate total booked rooms
        const totalBookedRooms = conflictingRequests.reduce(
          (sum: number, req: IHotelRequest) => sum + req.hotelBookingDetails.numberOfRooms,
          0
        );

        const availableRooms = hotel.rooms - totalBookedRooms;
        const available = availableRooms > 0;

        return {
          available,
          availableRooms: Math.max(0, availableRooms),
          conflictingRequests,
          message: available
            ? `${availableRooms} room(s) available for your selected dates.`
            : 'No rooms available for the selected dates. Please choose different dates.'
        };
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error checking hotel availability:', error);
        throw new ApolloError(`Failed to check hotel availability: ${error.message}`, 'AVAILABILITY_CHECK_ERROR');
      }
    }
  },

  Mutation: {
    /**
     * Create a new hotel booking request
     */
    createHotelRequest: async (
      _: any,
      { input }: { input: CreateHotelRequestInput },
      context?: any
    ): Promise<IHotelRequest> => {
      try {
        // Verify hotel exists
        const hotel = await Hotel.findById(input.hotelBookingDetails.hotelId);

        if (!hotel) {
          throw new UserInputError('Hotel not found. Please select a valid hotel.', {
            code: 'HOTEL_NOT_FOUND'
          });
        }

        if (!hotel.available) {
          throw new UserInputError('This hotel is not currently accepting bookings.', {
            code: 'HOTEL_UNAVAILABLE'
          });
        }

        // Check room availability
        const conflictingRequests = await HotelRequest.find({
          'hotelBookingDetails.hotelId': input.hotelBookingDetails.hotelId,
          status: { $in: [HotelRequestStatus.PENDING, HotelRequestStatus.APPROVED] },
          $or: [
            {
              $and: [
                { 'hotelBookingDetails.checkInDate': { $lte: input.hotelBookingDetails.checkInDate } },
                { 'hotelBookingDetails.checkOutDate': { $gte: input.hotelBookingDetails.checkInDate } }
              ]
            },
            {
              $and: [
                { 'hotelBookingDetails.checkInDate': { $lte: input.hotelBookingDetails.checkOutDate } },
                { 'hotelBookingDetails.checkOutDate': { $gte: input.hotelBookingDetails.checkOutDate } }
              ]
            },
            {
              $and: [
                { 'hotelBookingDetails.checkInDate': { $gte: input.hotelBookingDetails.checkInDate } },
                { 'hotelBookingDetails.checkOutDate': { $lte: input.hotelBookingDetails.checkOutDate } }
              ]
            }
          ]
        });

        const totalBookedRooms = conflictingRequests.reduce(
          (sum: number, req: IHotelRequest) => sum + req.hotelBookingDetails.numberOfRooms,
          0
        );

        const availableRooms = hotel.rooms - totalBookedRooms;

        if (input.hotelBookingDetails.numberOfRooms > availableRooms) {
          throw new UserInputError(
            `Only ${availableRooms} room(s) available for your selected dates. Please adjust your booking.`,
            {
              code: 'INSUFFICIENT_ROOMS',
              availableRooms
            }
          );
        }

        // Create the booking request
        const requestData: any = {
          ...input,
          status: HotelRequestStatus.PENDING
        };

        if (context?.user?.id) {
          requestData.userId = context.user.id;
        }

        const request = new HotelRequest(requestData);
        await request.save();

        console.log('✅ Hotel booking request created:', request.requestNumber);

        // Create in-app notification for admin
        NotificationService.notifyAdmins({
          title: 'New Hotel Booking',
          message: `New booking ${request.requestNumber} from ${request.guestInfo.fullName} for ${request.hotelBookingDetails.hotelName}`,
          type: NotificationType.NEW_REQUEST,
          link: `/admin/hotel-requests`,
          service: 'hotels'
        });

        // Create in-app notification for user if authenticated
        if (request.userId) {
          NotificationService.create({
            userId: request.userId,
            title: 'Hotel Booking Received',
            message: `Your booking for ${request.hotelBookingDetails.hotelName} has been received.`,
            type: NotificationType.INFO,
            link: `/dashboard/bookings`,
            service: 'hotels'
          });
        }

        console.log('📧 Sending email notifications...');

        // Prepare email details
        const emailDetails = {
          requestId: request.id.toString(),
          requestNumber: request.requestNumber,
          hotelName: request.hotelBookingDetails.hotelName,
          checkInDate: new Date(request.hotelBookingDetails.checkInDate).toLocaleDateString(),
          checkOutDate: new Date(request.hotelBookingDetails.checkOutDate).toLocaleDateString(),
          checkInTime: request.hotelBookingDetails.checkInTime,
          checkOutTime: request.hotelBookingDetails.checkOutTime,
          roomType: request.hotelBookingDetails.roomType,
          numberOfRooms: request.hotelBookingDetails.numberOfRooms,
          numberOfGuests: request.hotelBookingDetails.numberOfGuests,
          totalNights: request.hotelBookingDetails.totalNights,
          totalPrice: request.hotelBookingDetails.totalPrice.toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD'
          }),
          customerName: request.guestInfo.fullName,
          customerEmail: request.guestInfo.email,
          customerPhone: request.guestInfo.phone,
          idNumber: request.guestInfo.idNumber,
          emergencyContact: request.guestInfo.emergencyContact ? 
            `${request.guestInfo.emergencyContact.name} - ${request.guestInfo.emergencyContact.phone}` : 
            'Not provided',
          specialRequests: request.specialRequests || '',
          notes: request.notes || '',
          status: '⏳ Pending Review'
        };

        // Send email notifications in background
        const contextForEmail = {
          user: {
            id: request.userId || `guest-${request._id}`,
            email: request.guestInfo.email,
            name: request.guestInfo.fullName
          }
        };

        sendEmailNotification(
          contextForEmail,
          'hotel',
          request.id.toString(),
          emailDetails
        ).catch(error => {
          console.error('Background email error:', error.message);
        });

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        if (error.name === 'ValidationError') {
          const validationErrors = Object.values(error.errors).map((err: any) => err.message);
          throw new UserInputError(`Validation error: ${validationErrors.join(', ')}`, {
            code: 'VALIDATION_ERROR',
            errors: error.errors
          });
        }
        console.error('Error creating hotel request:', error);
        throw new ApolloError(`Failed to create hotel booking: ${error.message}`, 'REQUEST_CREATE_ERROR');
      }
    },

    /**
     * Update hotel booking request status (admin only)
     */
    updateHotelRequestStatus: async (
      _: any,
      { id, input }: { id: string; input: UpdateHotelRequestStatusInput },
      context: any
    ): Promise<IHotelRequest> => {
      try {
        await requireAdmin(context, 'update', 'hotelRequest');
        const request = await HotelRequest.findById(id);

        if (!request) {
          throw new UserInputError('Hotel booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        const updateData: any = {
          status: input.status,
          notes: input.notes
        };

        if (input.status === HotelRequestStatus.APPROVED) {
          updateData.approvedAt = new Date();
        } else if (input.status === HotelRequestStatus.REJECTED) {
          updateData.rejectedAt = new Date();
          updateData.rejectionReason = input.rejectionReason;
        } else if (input.status === HotelRequestStatus.COMPLETED) {
          updateData.completedAt = new Date();
        }

        const updatedRequest = await HotelRequest.findByIdAndUpdate(
          id,
          { $set: updateData },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to update booking status', 'REQUEST_UPDATE_ERROR');
        }

        console.log('✅ Hotel booking status updated:', updatedRequest.requestNumber, input.status);

        // Send status update email if status changed
        if (request.status !== input.status) {
          // Create in-app notification for user
          if (updatedRequest.userId) {
            NotificationService.create({
              userId: updatedRequest.userId,
              title: 'Hotel Booking Updated',
              message: `Your hotel booking ${updatedRequest.requestNumber} status has been updated to ${input.status}`,
              type: input.status === HotelRequestStatus.APPROVED ? NotificationType.SUCCESS : NotificationType.INFO,
              link: `/dashboard/bookings`,
              service: 'hotels'
            });
          }

          sendStatusUpdateNotification(
            updatedRequest.guestInfo.email,
            updatedRequest.guestInfo.fullName,
            updatedRequest.id.toString(),
            'hotel',
            request.status,
            input.status,
            input.notes || ''
          ).catch(error => {
            console.error('Background status email error:', error.message);
          });
        }

        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error updating hotel request status:', error);
        throw new ApolloError(`Failed to update booking status: ${error.message}`, 'STATUS_UPDATE_ERROR');
      }
    },

    /**
     * Cancel hotel booking request (user can cancel their own pending requests)
     */
    cancelHotelRequest: async (
      _: any,
      { id, reason }: { id: string; reason?: string },
      context?: any
    ): Promise<IHotelRequest> => {
      try {
        const request = await HotelRequest.findById(id);

        if (!request) {
          throw new UserInputError('Hotel booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (context?.user?.id && request.userId !== context.user.id) {
          throw new UserInputError('You can only cancel your own bookings', {
            code: 'UNAUTHORIZED'
          });
        }

        if (request.status !== HotelRequestStatus.PENDING) {
          throw new UserInputError('Only pending bookings can be cancelled', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await HotelRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: HotelRequestStatus.CANCELLED,
              notes: reason || 'Cancelled by guest'
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to cancel booking', 'REQUEST_CANCEL_ERROR');
        }

        console.log('✅ Hotel booking cancelled:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error cancelling hotel request:', error);
        throw new ApolloError(`Failed to cancel booking: ${error.message}`, 'REQUEST_CANCEL_ERROR');
      }
    },

    /**
     * Complete hotel booking request (admin only - marks stay as completed)
     */
    completeHotelRequest: async (
      _: any,
      { id, notes }: { id: string; notes?: string },
      context: any
    ): Promise<IHotelRequest> => {
      try {
        await requireAdmin(context, 'update', 'hotelRequest');
        const request = await HotelRequest.findById(id);

        if (!request) {
          throw new UserInputError('Hotel booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== HotelRequestStatus.APPROVED) {
          throw new UserInputError('Only approved bookings can be marked as completed', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await HotelRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: HotelRequestStatus.COMPLETED,
              completedAt: new Date(),
              notes: notes || request.notes
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to complete booking', 'REQUEST_COMPLETE_ERROR');
        }

        console.log('✅ Hotel booking completed:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error completing hotel request:', error);
        throw new ApolloError(`Failed to complete booking: ${error.message}`, 'REQUEST_COMPLETE_ERROR');
      }
    }
  }
};