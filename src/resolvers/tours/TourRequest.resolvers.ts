import { TourRequest, TourRequestStatus, ITourRequest } from '../../models/tours/TourRequest.model';
import { Tour } from '../../models/tours/Tour.model';
import { ApolloError, UserInputError } from 'apollo-server';
import { sendEmailNotification, sendStatusUpdateNotification } from '../../middleware/emailNotification.middleware';
import { NotificationService } from '../../services/NotificationService';
import { NotificationType } from '../../models/Notification.model';
import { User } from '../../models/User.model';
import { requireAdmin } from '../admin/Admin.resolvers';

interface TourRequestFilter {
  status?: TourRequestStatus;
  userId?: string;
  tourId?: string;
  dateRange?: {
    start: string;
    end: string;
  };
}

interface CreateTourRequestInput {
  tourBookingDetails: {
    tourId: string;
    tourTitle: string;
    tourDate: string;
    tourTime: string;
    numberOfParticipants: number;
    totalPrice: number;
    meetingPoint: string;
    duration: string;
  };
  participantInfo: {
    fullName: string;
    email: string;
    phone: string;
    age?: number;
    specialNeeds?: string;
  };
  additionalParticipants?: Array<{
    fullName: string;
    email: string;
    phone: string;
    age?: number;
    specialNeeds?: string;
  }>;
  specialRequests?: string;
}

interface UpdateTourRequestStatusInput {
  status: TourRequestStatus;
  notes?: string;
  rejectionReason?: string;
}

export const tourRequestResolvers = {
  Query: {
    /**
     * Get single tour request by ID
     */
    tourRequest: async (_: any, { id }: { id: string }): Promise<ITourRequest | null> => {
      try {
        const request = await TourRequest.findById(id);
        
        if (!request) {
          throw new UserInputError('Tour booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching tour request:', error);
        throw new ApolloError(`Failed to fetch tour request: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Get all tour requests with filtering
     */
    tourRequests: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: TourRequestFilter; limit?: number; offset?: number },
      context: any
    ): Promise<ITourRequest[]> => {
      try {
        await requireAdmin(context, 'read', 'tourRequest');
        const query: any = {};

        if (filter) {
          if (filter.status) {
            query.status = filter.status;
          }
          if (filter.userId) {
            query.userId = filter.userId;
          }
          if (filter.tourId) {
            query['tourBookingDetails.tourId'] = filter.tourId;
          }
          if (filter.dateRange) {
            query['tourBookingDetails.tourDate'] = {
              $gte: filter.dateRange.start,
              $lte: filter.dateRange.end
            };
          }
        }

        const requests = await TourRequest.find(query)
          .sort({ createdAt: -1 })
          .limit(limit)
          .skip(offset);

        return requests;
      } catch (error: any) {
        console.error('Error fetching tour requests:', error);
        throw new ApolloError(`Failed to fetch tour requests: ${error.message}`, 'REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get user's tour requests
     */
    myTourRequests: async (
      _: any,
      { status, userId }: { status?: TourRequestStatus; userId?: string },
      context: any
    ): Promise<ITourRequest[]> => {
      try {
        const effectiveUserId = userId || context?.user?.id;
        
        if (!effectiveUserId) {
          return [];
        }

        const query: any = { userId: effectiveUserId };

        if (status) {
          query.status = status;
        }

        const requests = await TourRequest.find(query).sort({ createdAt: -1 });

        return requests;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching user tour requests:', error);
        throw new ApolloError(`Failed to fetch your tour bookings: ${error.message}`, 'USER_REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get tour request by request number
     */
    tourRequestByNumber: async (
      _: any,
      { requestNumber }: { requestNumber: string }
    ): Promise<ITourRequest | null> => {
      try {
        const request = await TourRequest.findOne({ requestNumber });

        if (!request) {
          throw new UserInputError('Tour booking not found with this request number', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching tour request by number:', error);
        throw new ApolloError(`Failed to fetch tour booking: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Check tour availability for specific date
     */
    checkTourAvailability: async (
      _: any,
      { tourId, tourDate }: { tourId: string; tourDate: string }
    ): Promise<{ available: boolean; availableSpots: number; conflictingRequests: ITourRequest[]; message: string }> => {
      try {
        const tour = await Tour.findById(tourId);

        if (!tour) {
          throw new UserInputError('Tour not found', {
            code: 'TOUR_NOT_FOUND'
          });
        }

        if (!tour.available) {
          return {
            available: false,
            availableSpots: 0,
            conflictingRequests: [],
            message: 'This tour is currently not available for booking.'
          };
        }

        // Find all bookings for this tour on this date
        const conflictingRequests = await TourRequest.find({
          'tourBookingDetails.tourId': tourId,
          'tourBookingDetails.tourDate': tourDate,
          status: { $in: [TourRequestStatus.PENDING, TourRequestStatus.CONFIRMED] }
        });

        // Calculate total booked participants
        const totalBookedParticipants = conflictingRequests.reduce(
          (sum: number, req: ITourRequest) => sum + req.tourBookingDetails.numberOfParticipants,
          0
        );

        const availableSpots = tour.maxGroupSize - totalBookedParticipants;
        const available = availableSpots > 0;

        return {
          available,
          availableSpots: Math.max(0, availableSpots),
          conflictingRequests,
          message: available
            ? `${availableSpots} spot(s) available for the selected date.`
            : 'Tour is fully booked for the selected date. Please choose another date.'
        };
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error checking tour availability:', error);
        throw new ApolloError(`Failed to check tour availability: ${error.message}`, 'AVAILABILITY_CHECK_ERROR');
      }
    }
  },

  Mutation: {
    /**
     * Create new tour booking request
     */
    createTourRequest: async (
      _: any,
      { input }: { input: CreateTourRequestInput },
      context?: any
    ): Promise<ITourRequest> => {
      try {
        // Verify tour exists
        const tour = await Tour.findById(input.tourBookingDetails.tourId);

        if (!tour) {
          throw new UserInputError('Tour not found', {
            code: 'TOUR_NOT_FOUND'
          });
        }

        if (!tour.available) {
          throw new UserInputError('This tour is not currently available for booking', {
            code: 'TOUR_UNAVAILABLE'
          });
        }

        // Check availability
        const conflictingRequests = await TourRequest.find({
          'tourBookingDetails.tourId': input.tourBookingDetails.tourId,
          'tourBookingDetails.tourDate': input.tourBookingDetails.tourDate,
          status: { $in: [TourRequestStatus.PENDING, TourRequestStatus.CONFIRMED] }
        });

        const totalBookedParticipants = conflictingRequests.reduce(
          (sum: number, req: ITourRequest) => sum + req.tourBookingDetails.numberOfParticipants,
          0
        );

        const availableSpots = tour.maxGroupSize - totalBookedParticipants;

        if (input.tourBookingDetails.numberOfParticipants > availableSpots) {
          throw new UserInputError(
            `Only ${availableSpots} spot(s) available for the selected date`,
            {
              code: 'INSUFFICIENT_SPOTS',
              availableSpots
            }
          );
        }

        // Create the booking request
        const requestData: any = {
          ...input,
          status: TourRequestStatus.PENDING
        };

        if (context?.user?.id) {
          requestData.userId = context.user.id;
        }

        const request = new TourRequest(requestData);
        await request.save();

        console.log('✅ Tour booking request created:', request.requestNumber);

        // Create in-app notification for admin
        NotificationService.notifyAdmins({
          title: 'New Tour Booking',
          message: `New booking ${request.requestNumber} from ${request.participantInfo.fullName} for ${request.tourBookingDetails.tourTitle}`,
          type: NotificationType.NEW_REQUEST,
          link: `/admin/tour-requests`,
          service: 'tours'
        });

        // Create in-app notification for user if authenticated
        if (request.userId) {
          NotificationService.create({
            userId: request.userId,
            title: 'Tour Booking Received',
            message: `Your booking for ${request.tourBookingDetails.tourTitle} has been received.`,
            type: NotificationType.INFO,
            link: `/dashboard/bookings`,
            service: 'tours'
          });
        }

        console.log('📧 Sending email notifications...');

        // Prepare email details
        const emailDetails = {
          requestId: request.id.toString(),
          requestNumber: request.requestNumber,
          tourTitle: request.tourBookingDetails.tourTitle,
          tourDate: new Date(request.tourBookingDetails.tourDate).toLocaleDateString(),
          tourTime: request.tourBookingDetails.tourTime,
          numberOfParticipants: request.tourBookingDetails.numberOfParticipants,
          totalPrice: request.tourBookingDetails.totalPrice.toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD'
          }),
          meetingPoint: request.tourBookingDetails.meetingPoint,
          duration: request.tourBookingDetails.duration,
          customerName: request.participantInfo.fullName,
          customerEmail: request.participantInfo.email,
          customerPhone: request.participantInfo.phone,
          age: request.participantInfo.age || 'Not provided',
          specialNeeds: request.participantInfo.specialNeeds || 'None',
          specialRequests: request.specialRequests || '',
          notes: request.notes || '',
          status: '⏳ Pending Review'
        };

        // Send email notifications in background
        const contextForEmail = {
          user: {
            id: request.userId || `guest-${request._id}`,
            email: request.participantInfo.email,
            name: request.participantInfo.fullName
          }
        };

        sendEmailNotification(
          contextForEmail,
          'tour',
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
        console.error('Error creating tour request:', error);
        throw new ApolloError(`Failed to create tour booking: ${error.message}`, 'REQUEST_CREATE_ERROR');
      }
    },

    /**
     * Update tour request status (admin only)
     */
    updateTourRequestStatus: async (
      _: any,
      { id, input }: { id: string; input: UpdateTourRequestStatusInput },
      context: any
    ): Promise<ITourRequest> => {
      try {
        await requireAdmin(context, 'update', 'tourRequest');
        const request = await TourRequest.findById(id);

        if (!request) {
          throw new UserInputError('Tour booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        const updateData: any = {
          status: input.status,
          notes: input.notes
        };

        if (input.status === TourRequestStatus.CONFIRMED) {
          updateData.confirmedAt = new Date();
        } else if (input.status === TourRequestStatus.REJECTED) {
          updateData.rejectedAt = new Date();
          updateData.rejectionReason = input.rejectionReason;
        } else if (input.status === TourRequestStatus.COMPLETED) {
          updateData.completedAt = new Date();
        }

        const updatedRequest = await TourRequest.findByIdAndUpdate(
          id,
          { $set: updateData },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to update booking status', 'REQUEST_UPDATE_ERROR');
        }

        console.log('✅ Tour booking status updated:', updatedRequest.requestNumber, input.status);

        // Send status update notifications if status changed
        if (request.status !== input.status) {
          // Create in-app notification for user
          if (updatedRequest.userId) {
            NotificationService.create({
              userId: updatedRequest.userId,
              title: `Tour Booking ${input.status.charAt(0) + input.status.slice(1).toLowerCase()}`,
              message: `Your tour booking ${updatedRequest.requestNumber} for ${updatedRequest.tourBookingDetails.tourTitle} has been ${input.status.toLowerCase()}.`,
              type: input.status === TourRequestStatus.CONFIRMED ? NotificationType.SUCCESS : 
                    input.status === TourRequestStatus.REJECTED ? NotificationType.ERROR : NotificationType.INFO,
              link: `/universal_user/bookings`,
              service: 'tours'
            });
          }

          // Also notify admins about the status change for record keeping/sync
          NotificationService.notifyAdmins({
            title: `Tour Request ${input.status.charAt(0) + input.status.slice(1).toLowerCase()}`,
            message: `Tour request ${updatedRequest.requestNumber} has been ${input.status.toLowerCase()} by ${context.user.firstName || 'an admin'}.`,
            type: input.status === TourRequestStatus.CONFIRMED ? NotificationType.SUCCESS : 
                  input.status === TourRequestStatus.REJECTED ? NotificationType.ERROR : NotificationType.INFO,
            link: `/admin/tour-requests`,
            service: 'tours'
          });

          sendStatusUpdateNotification(
            updatedRequest.participantInfo.email,
            updatedRequest.participantInfo.fullName,
            updatedRequest.id.toString(),
            'tour',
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
        console.error('Error updating tour request status:', error);
        throw new ApolloError(`Failed to update booking status: ${error.message}`, 'STATUS_UPDATE_ERROR');
      }
    },

    /**
     * Cancel tour booking request
     */
    cancelTourRequest: async (
      _: any,
      { id, reason }: { id: string; reason?: string },
      context?: any
    ): Promise<ITourRequest> => {
      try {
        const request = await TourRequest.findById(id);

        if (!request) {
          throw new UserInputError('Tour booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (context?.user?.id && request.userId !== context.user.id) {
          throw new UserInputError('You can only cancel your own bookings', {
            code: 'UNAUTHORIZED'
          });
        }

        if (request.status !== TourRequestStatus.PENDING) {
          throw new UserInputError('Only pending bookings can be cancelled', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await TourRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: TourRequestStatus.CANCELLED,
              notes: reason || 'Cancelled by participant'
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to cancel booking', 'REQUEST_CANCEL_ERROR');
        }

        console.log('✅ Tour booking cancelled:', updatedRequest.requestNumber);

        // Notify admins about the cancellation
        NotificationService.notifyAdmins({
          title: 'Tour Booking Cancelled',
          message: `Booking ${updatedRequest.requestNumber} for ${updatedRequest.tourBookingDetails.tourTitle} has been cancelled by the user.`,
          type: NotificationType.INFO,
          link: '/admin/tour-requests',
          service: 'tours'
        });

        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error cancelling tour request:', error);
        throw new ApolloError(`Failed to cancel booking: ${error.message}`, 'REQUEST_CANCEL_ERROR');
      }
    },

    /**
     * Complete tour request (admin only)
     */
    completeTourRequest: async (
      _: any,
      { id, notes }: { id: string; notes?: string },
      context: any
    ): Promise<ITourRequest> => {
      try {
        await requireAdmin(context, 'update', 'tourRequest');
        const request = await TourRequest.findById(id);

        if (!request) {
          throw new UserInputError('Tour booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== TourRequestStatus.CONFIRMED) {
          throw new UserInputError('Only confirmed bookings can be marked as completed', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await TourRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: TourRequestStatus.COMPLETED,
              completedAt: new Date(),
              notes: notes || request.notes
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to complete booking', 'REQUEST_COMPLETE_ERROR');
        }

        console.log('✅ Tour booking completed:', updatedRequest.requestNumber);

        // Notify user about completion
        if (updatedRequest.userId) {
          NotificationService.create({
            userId: updatedRequest.userId,
            title: 'Tour Completed 🎉',
            message: `Your tour "${updatedRequest.tourBookingDetails.tourTitle}" has been marked as completed. We hope you enjoyed it!`,
            type: NotificationType.SUCCESS,
            link: '/dashboard/bookings',
            service: 'tours'
          });
        }

        // Notify admins
        NotificationService.notifyAdmins({
          title: 'Tour Marked Completed',
          message: `Tour booking ${updatedRequest.requestNumber} has been marked as completed.`,
          type: NotificationType.SUCCESS,
          link: '/admin/tour-requests',
          service: 'tours'
        });

        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error completing tour request:', error);
        throw new ApolloError(`Failed to complete booking: ${error.message}`, 'REQUEST_COMPLETE_ERROR');
      }
    }
  }
};