import { TransferRequest, TransferRequestStatus, ITransferRequest } from '../../models/transfers/TransferRequest.model';
import { Transfer } from '../../models/transfers/Transfer.model';
import { ApolloError, UserInputError } from 'apollo-server';
import { sendEmailNotification, sendStatusUpdateNotification } from '../../middleware/emailNotification.middleware';
import { NotificationService } from '../../services/NotificationService';
import { NotificationType } from '../../models/Notification.model';
import { User } from '../../models/User.model';
import { requireAdmin } from '../admin/Admin.resolvers';

interface TransferRequestFilter {
  status?: TransferRequestStatus;
  userId?: string;
  transferId?: string;
  dateRange?: {
    start: string;
    end: string;
  };
  pickupLocation?: string;
}

interface CreateTransferRequestInput {
  transferBookingDetails: {
    transferId: string;
    transferType: string;
    vehicleType: string;
    numberOfPassengers: number;
    numberOfLuggage: number;
    totalPrice: number;
    estimatedDuration: string;
    estimatedDistance: string;
  };
  passengerInfo: {
    fullName: string;
    email: string;
    phone: string;
    countryCode: string;
  };
  pickupDetails: {
    location: string;
    address: string;
    date: string;
    time: string;
    flightNumber?: string;
    terminalNumber?: string;
    additionalInfo?: string;
  };
  dropoffDetails: {
    location: string;
    address: string;
    additionalInfo?: string;
  };
  additionalStops?: Array<{
    location: string;
    address: string;
    waitTime?: number;
  }>;
  specialRequirements?: {
    childSeats?: number;
    childSeatType?: string[];
    wheelchairSpace?: boolean;
    petCarrier?: boolean;
    extraLuggage?: boolean;
    meetAndGreet?: boolean;
    airportAssistance?: boolean;
  };
  specialInstructions?: string;
  paymentInfo?: {
    method: string;
    status: string;
    transactionId?: string;
    paidAmount?: number;
    currency: string;
  };
}

interface UpdateTransferRequestStatusInput {
  status: TransferRequestStatus;
  notes?: string;
  rejectionReason?: string;
  cancellationReason?: string;
}

interface AssignDriverInput {
  driverId: string;
  driverName: string;
  driverPhone: string;
  vehiclePlate: string;
  vehicleColor: string;
}

interface UpdateTrackingInput {
  currentLocation: string;
  estimatedArrival: string;
  status: string;
}

interface RateTransferInput {
  rating: number;
  review?: string;
}

export const transferRequestResolvers = {
  Query: {
    /**
     * Get single transfer request by ID
     */
    transferRequest: async (_: any, { id }: { id: string }): Promise<ITransferRequest | null> => {
      try {
        const request = await TransferRequest.findById(id);
        
        if (!request) {
          throw new UserInputError('Transfer booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching transfer request:', error);
        throw new ApolloError(`Failed to fetch transfer request: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Get all transfer requests with filtering
     */
    transferRequests: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: TransferRequestFilter; limit?: number; offset?: number },
      context: any
    ): Promise<ITransferRequest[]> => {
      try {
        await requireAdmin(context, 'read', 'transferRequest');
        const query: any = {};

        if (filter) {
          if (filter.status) {
            query.status = filter.status;
          }
          if (filter.userId) {
            query.userId = filter.userId;
          }
          if (filter.transferId) {
            query['transferBookingDetails.transferId'] = filter.transferId;
          }
          if (filter.pickupLocation) {
            query['pickupDetails.location'] = { $regex: filter.pickupLocation, $options: 'i' };
          }
          if (filter.dateRange) {
            query['pickupDetails.date'] = {
              $gte: filter.dateRange.start,
              $lte: filter.dateRange.end
            };
          }
        }

        const requests = await TransferRequest.find(query)
          .sort({ createdAt: -1 })
          .limit(limit)
          .skip(offset);

        return requests;
      } catch (error: any) {
        console.error('Error fetching transfer requests:', error);
        throw new ApolloError(`Failed to fetch transfer requests: ${error.message}`, 'REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get user's transfer requests
     */
    myTransferRequests: async (
      _: any,
      { status, userId }: { status?: TransferRequestStatus; userId?: string },
      context: any
    ): Promise<ITransferRequest[]> => {
      try {
        const effectiveUserId = userId || context?.user?.id;
        
        if (!effectiveUserId) {
          return [];
        }

        const query: any = { userId: effectiveUserId };

        if (status) {
          query.status = status;
        }

        const requests = await TransferRequest.find(query).sort({ createdAt: -1 });

        return requests;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching user transfer requests:', error);
        throw new ApolloError(`Failed to fetch your transfer bookings: ${error.message}`, 'USER_REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get transfer request by request number
     */
    transferRequestByNumber: async (
      _: any,
      { requestNumber }: { requestNumber: string }
    ): Promise<ITransferRequest | null> => {
      try {
        const request = await TransferRequest.findOne({ requestNumber });

        if (!request) {
          throw new UserInputError('Transfer booking not found with this request number', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching transfer request by number:', error);
        throw new ApolloError(`Failed to fetch transfer booking: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Check transfer availability for specific date and time
     */
    checkTransferAvailability: async (
      _: any,
      { transferId, date, time }: { transferId: string; date: string; time: string }
    ): Promise<{ available: boolean; message: string; alternativeVehicles: any[] }> => {
      try {
        const transfer = await Transfer.findById(transferId);

        if (!transfer) {
          throw new UserInputError('Transfer not found', {
            code: 'TRANSFER_NOT_FOUND'
          });
        }

        if (!transfer.available) {
          // Find alternative vehicles
          const alternatives = await Transfer.find({
            type: transfer.type,
            vehicleType: { $ne: transfer.vehicleType },
            available: true,
            maxPassengers: { $gte: transfer.maxPassengers }
          }).limit(3);

          return {
            available: false,
            message: 'This transfer is currently not available. Check alternative vehicles.',
            alternativeVehicles: alternatives
          };
        }

        // Check for existing bookings at the same time
        const conflictingBookings = await TransferRequest.find({
          'transferBookingDetails.transferId': transferId,
          'pickupDetails.date': date,
          'pickupDetails.time': time,
          status: { 
            $in: [
              TransferRequestStatus.PENDING, 
              TransferRequestStatus.CONFIRMED, 
              TransferRequestStatus.DRIVER_ASSIGNED
            ] 
          }
        });

        if (conflictingBookings.length > 0) {
          // Find alternative vehicles
          const alternatives = await Transfer.find({
            type: transfer.type,
            vehicleType: transfer.vehicleType,
            available: true,
            _id: { $ne: transferId }
          }).limit(3);

          return {
            available: false,
            message: 'This vehicle is already booked for this time. Check alternatives.',
            alternativeVehicles: alternatives
          };
        }

        return {
          available: true,
          message: 'Transfer is available for the selected date and time.',
          alternativeVehicles: []
        };
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error checking transfer availability:', error);
        throw new ApolloError(`Failed to check transfer availability: ${error.message}`, 'AVAILABILITY_CHECK_ERROR');
      }
    }
  },

  Mutation: {
    /**
     * Create new transfer booking request
     */
    createTransferRequest: async (
      _: any,
      { input }: { input: CreateTransferRequestInput },
      context?: any
    ): Promise<ITransferRequest> => {
      try {
        // Verify transfer exists
        const transfer = await Transfer.findById(input.transferBookingDetails.transferId);

        if (!transfer) {
          throw new UserInputError('Transfer not found', {
            code: 'TRANSFER_NOT_FOUND'
          });
        }

        if (!transfer.available) {
          throw new UserInputError('This transfer is not currently available for booking', {
            code: 'TRANSFER_UNAVAILABLE'
          });
        }

        // Validate passenger capacity
        if (input.transferBookingDetails.numberOfPassengers > transfer.maxPassengers) {
          throw new UserInputError(
            `This vehicle can only accommodate ${transfer.maxPassengers} passengers`,
            {
              code: 'EXCEEDS_CAPACITY',
              maxPassengers: transfer.maxPassengers
            }
          );
        }

        // Validate luggage capacity
        if (input.transferBookingDetails.numberOfLuggage > transfer.maxLuggage) {
          throw new UserInputError(
            `This vehicle can only carry ${transfer.maxLuggage} pieces of luggage`,
            {
              code: 'EXCEEDS_LUGGAGE_CAPACITY',
              maxLuggage: transfer.maxLuggage
            }
          );
        }

        // Check for special requirements compatibility
        if (input.specialRequirements?.childSeats && !transfer.childSeatAvailable) {
          throw new UserInputError('This vehicle does not have child seats available', {
            code: 'CHILD_SEAT_NOT_AVAILABLE'
          });
        }

        if (input.specialRequirements?.wheelchairSpace && !transfer.wheelchairAccessible) {
          throw new UserInputError('This vehicle is not wheelchair accessible', {
            code: 'NOT_WHEELCHAIR_ACCESSIBLE'
          });
        }

        if (input.specialRequirements?.petCarrier && !transfer.petFriendly) {
          throw new UserInputError('This vehicle does not allow pets', {
            code: 'NOT_PET_FRIENDLY'
          });
        }

        // Check availability for the specific time
        const conflictingBookings = await TransferRequest.find({
          'transferBookingDetails.transferId': input.transferBookingDetails.transferId,
          'pickupDetails.date': input.pickupDetails.date,
          'pickupDetails.time': input.pickupDetails.time,
          status: { 
            $in: [
              TransferRequestStatus.PENDING, 
              TransferRequestStatus.CONFIRMED, 
              TransferRequestStatus.DRIVER_ASSIGNED
            ] 
          }
        });

        if (conflictingBookings.length > 0) {
          throw new UserInputError('This vehicle is already booked for the selected time', {
            code: 'TIME_SLOT_UNAVAILABLE'
          });
        }

        // Create the booking request
        const requestData: any = {
          ...input,
          status: TransferRequestStatus.PENDING
        };

        if (context?.user?.id) {
          requestData.userId = context.user.id;
        }

        const request = new TransferRequest(requestData);
        await request.save();

        console.log('✅ Transfer booking request created:', request.requestNumber);

        // Create in-app notification for admin
        NotificationService.notifyAdmins({
          title: 'New Transfer Booking',
          message: `New transfer request ${request.requestNumber} from ${request.passengerInfo.fullName} (${request.transferBookingDetails.vehicleType})`,
          type: NotificationType.NEW_REQUEST,
          link: `/admin/transfer-requests`,
          service: 'transfers'
        });

        // Create in-app notification for user if authenticated
        if (request.userId) {
          NotificationService.create({
            userId: request.userId,
            title: 'Transfer Booking Received',
            message: `Your transfer booking for ${request.transferBookingDetails.vehicleType} has been received.`,
            type: NotificationType.INFO,
            link: `/dashboard/bookings`,
            service: 'transfers'
          });
        }

        console.log('📧 Sending email notifications...');

        // Prepare email details
        const emailDetails = {
          requestId: request.id.toString(),
          requestNumber: request.requestNumber,
          transferType: request.transferBookingDetails.transferType,
          vehicleType: request.transferBookingDetails.vehicleType,
          numberOfPassengers: request.transferBookingDetails.numberOfPassengers,
          numberOfLuggage: request.transferBookingDetails.numberOfLuggage,
          totalPrice: request.transferBookingDetails.totalPrice.toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD'
          }),
          estimatedDuration: request.transferBookingDetails.estimatedDuration,
          estimatedDistance: request.transferBookingDetails.estimatedDistance,
          pickupLocation: request.pickupDetails.location,
          pickupAddress: request.pickupDetails.address,
          pickupDate: new Date(request.pickupDetails.date).toLocaleDateString(),
          pickupTime: request.pickupDetails.time,
          dropoffLocation: request.dropoffDetails.location,
          dropoffAddress: request.dropoffDetails.address,
          flightNumber: request.pickupDetails.flightNumber || 'Not provided',
          customerName: request.passengerInfo.fullName,
          customerEmail: request.passengerInfo.email,
          customerPhone: request.passengerInfo.phone,
          specialInstructions: request.specialInstructions || '',
          notes: request.notes || '',
          status: '⏳ Pending Review'
        };

        // Send email notifications in background
        const contextForEmail = {
          user: {
            id: request.userId || `guest-${request._id}`,
            email: request.passengerInfo.email,
            name: request.passengerInfo.fullName
          }
        };

        sendEmailNotification(
          contextForEmail,
          'transfer',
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
        console.error('Error creating transfer request:', error);
        throw new ApolloError(`Failed to create transfer booking: ${error.message}`, 'REQUEST_CREATE_ERROR');
      }
    },

    /**
     * Update transfer request status (admin only)
     */
    updateTransferRequestStatus: async (
      _: any,
      { id, input }: { id: string; input: UpdateTransferRequestStatusInput },
      context: any
    ): Promise<ITransferRequest> => {
      try {
        await requireAdmin(context, 'update', 'transferRequest');
        const request = await TransferRequest.findById(id);

        if (!request) {
          throw new UserInputError('Transfer booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        const updateData: any = {
          status: input.status,
          notes: input.notes
        };

        if (input.status === TransferRequestStatus.CONFIRMED) {
          updateData.confirmedAt = new Date();
        } else if (input.status === TransferRequestStatus.REJECTED) {
          updateData.rejectedAt = new Date();
          updateData.rejectionReason = input.rejectionReason;
        } else if (input.status === TransferRequestStatus.CANCELLED) {
          updateData.cancelledAt = new Date();
          updateData.cancellationReason = input.cancellationReason;
        } else if (input.status === TransferRequestStatus.COMPLETED) {
          updateData.completedAt = new Date();
        }

        const updatedRequest = await TransferRequest.findByIdAndUpdate(
          id,
          { $set: updateData },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to update booking status', 'REQUEST_UPDATE_ERROR');
        }

        console.log('✅ Transfer booking status updated:', updatedRequest.requestNumber, input.status);

        // Send status update email if status changed
        if (request.status !== input.status) {
          // Create in-app notification for user
          if (updatedRequest.userId) {
            NotificationService.create({
              userId: updatedRequest.userId,
              title: 'Transfer Booking Updated',
              message: `Your transfer booking ${updatedRequest.requestNumber} status has been updated to ${input.status}`,
              type: input.status === TransferRequestStatus.CONFIRMED ? NotificationType.SUCCESS : NotificationType.INFO,
              link: `/dashboard/bookings`,
              service: 'transfers'
            });
          }

          sendStatusUpdateNotification(
            updatedRequest.passengerInfo.email,
            updatedRequest.passengerInfo.fullName,
            updatedRequest.id.toString(),
            'transfer',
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
        console.error('Error updating transfer request status:', error);
        throw new ApolloError(`Failed to update booking status: ${error.message}`, 'STATUS_UPDATE_ERROR');
      }
    },

    /**
     * Assign driver to transfer request
     */
    assignDriver: async (
      _: any,
      { id, input }: { id: string; input: AssignDriverInput },
      context: any
    ): Promise<ITransferRequest> => {
      try {
        await requireAdmin(context, 'update', 'transferRequest');
        const request = await TransferRequest.findById(id);

        if (!request) {
          throw new UserInputError('Transfer booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== TransferRequestStatus.CONFIRMED) {
          throw new UserInputError('Only confirmed bookings can have drivers assigned', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await TransferRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: TransferRequestStatus.DRIVER_ASSIGNED,
              driverAssignment: {
                ...input,
                assignedAt: new Date()
              }
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to assign driver', 'DRIVER_ASSIGNMENT_ERROR');
        }

        console.log('✅ Driver assigned to transfer:', updatedRequest.requestNumber);

        // Create in-app notification for user
        if (updatedRequest.userId) {
          NotificationService.create({
            userId: updatedRequest.userId,
            title: 'Driver Assigned',
            message: `A driver (${input.driverName}) has been assigned to your transfer ${updatedRequest.requestNumber}`,
            type: NotificationType.SUCCESS,
            link: `/dashboard/bookings`,
            service: 'transfers'
          });
        }

        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error assigning driver:', error);
        throw new ApolloError(`Failed to assign driver: ${error.message}`, 'DRIVER_ASSIGNMENT_ERROR');
      }
    },

    /**
     * Update tracking information
     */
    updateTracking: async (
      _: any,
      { id, input }: { id: string; input: UpdateTrackingInput }
    ): Promise<ITransferRequest> => {
      try {
        const request = await TransferRequest.findById(id);

        if (!request) {
          throw new UserInputError('Transfer booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status === TransferRequestStatus.COMPLETED || request.status === TransferRequestStatus.CANCELLED) {
          throw new UserInputError('Cannot update tracking for completed or cancelled transfers', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await TransferRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              trackingInfo: {
                ...input,
                lastUpdated: new Date()
              }
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to update tracking', 'TRACKING_UPDATE_ERROR');
        }

        console.log('✅ Tracking updated for transfer:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error updating tracking:', error);
        throw new ApolloError(`Failed to update tracking: ${error.message}`, 'TRACKING_UPDATE_ERROR');
      }
    },

    /**
     * Cancel transfer booking request
     */
    cancelTransferRequest: async (
      _: any,
      { id, reason }: { id: string; reason: string },
      context?: any
    ): Promise<ITransferRequest> => {
      try {
        const request = await TransferRequest.findById(id);

        if (!request) {
          throw new UserInputError('Transfer booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (context?.user?.id && request.userId !== context.user.id) {
          throw new UserInputError('You can only cancel your own bookings', {
            code: 'UNAUTHORIZED'
          });
        }

        if (request.status === TransferRequestStatus.COMPLETED) {
          throw new UserInputError('Cannot cancel completed transfers', {
            code: 'INVALID_STATUS'
          });
        }

        if (request.status === TransferRequestStatus.IN_PROGRESS) {
          throw new UserInputError('Cannot cancel transfer that is in progress', {
            code: 'TRANSFER_IN_PROGRESS'
          });
        }

        const updatedRequest = await TransferRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: TransferRequestStatus.CANCELLED,
              cancelledAt: new Date(),
              cancellationReason: reason
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to cancel booking', 'REQUEST_CANCEL_ERROR');
        }

        console.log('✅ Transfer booking cancelled:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error cancelling transfer request:', error);
        throw new ApolloError(`Failed to cancel booking: ${error.message}`, 'REQUEST_CANCEL_ERROR');
      }
    },

    /**
     * Complete transfer request
     */
    completeTransferRequest: async (
      _: any,
      { id, notes }: { id: string; notes?: string },
      context: any
    ): Promise<ITransferRequest> => {
      try {
        await requireAdmin(context, 'update', 'transferRequest');
        const request = await TransferRequest.findById(id);

        if (!request) {
          throw new UserInputError('Transfer booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== TransferRequestStatus.IN_PROGRESS && request.status !== TransferRequestStatus.DRIVER_ARRIVED) {
          throw new UserInputError('Only transfers in progress can be completed', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await TransferRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: TransferRequestStatus.COMPLETED,
              completedAt: new Date(),
              notes: notes || request.notes
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to complete booking', 'REQUEST_COMPLETE_ERROR');
        }

        console.log('✅ Transfer booking completed:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error completing transfer request:', error);
        throw new ApolloError(`Failed to complete booking: ${error.message}`, 'REQUEST_COMPLETE_ERROR');
      }
    },

    /**
     * Rate completed transfer
     */
    rateTransfer: async (
      _: any,
      { id, input }: { id: string; input: RateTransferInput }
    ): Promise<ITransferRequest> => {
      try {
        const request = await TransferRequest.findById(id);

        if (!request) {
          throw new UserInputError('Transfer booking request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== TransferRequestStatus.COMPLETED) {
          throw new UserInputError('Only completed transfers can be rated', {
            code: 'TRANSFER_NOT_COMPLETED'
          });
        }

        if (request.rating) {
          throw new UserInputError('This transfer has already been rated', {
            code: 'ALREADY_RATED'
          });
        }

        if (input.rating < 0 || input.rating > 5) {
          throw new UserInputError('Rating must be between 0 and 5', {
            code: 'INVALID_RATING'
          });
        }

        const updatedRequest = await TransferRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              rating: input.rating,
              review: input.review
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to rate transfer', 'RATING_ERROR');
        }

        console.log('✅ Transfer rated:', updatedRequest.requestNumber, `Rating: ${input.rating}`);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error rating transfer:', error);
        throw new ApolloError(`Failed to rate transfer: ${error.message}`, 'RATING_ERROR');
      }
    }
  }
};