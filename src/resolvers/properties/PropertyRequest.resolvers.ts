import { PropertyRequest, PropertyRequestStatus, IPropertyRequest } from '../../models/properties/PropertyRequest.model';
import { Property } from '../../models/properties/Property.model';
import { ApolloError, UserInputError } from 'apollo-server';
import { sendEmailNotification, sendStatusUpdateNotification } from '../../middleware/emailNotification.middleware';
import { NotificationService } from '../../services/NotificationService';
import { NotificationType } from '../../models/Notification.model';
import { User } from '../../models/User.model';
import { requireAdmin } from '../admin/Admin.resolvers';

interface PropertyRequestFilter {
  status?: PropertyRequestStatus;
  userId?: string;
  propertyId?: string;
  inquiryType?: string;
  dateRange?: {
    start: string;
    end: string;
  };
  listingType?: string;
}

interface CreatePropertyRequestInput {
  propertyInquiryDetails: {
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
  };
  buyerInfo: {
    fullName: string;
    email: string;
    phone: string;
    countryCode: string;
    currentAddress?: string;
    employmentStatus?: string;
    annualIncome?: number;
    preApproved?: boolean;
  };
  viewingAppointments?: Array<{
    date: string;
    time: string;
    duration?: number;
    notes?: string;
  }>;
  financialInfo?: {
    preApprovalLetter?: boolean;
    preApprovalAmount?: number;
    downPaymentAmount?: number;
    mortgagePreApproved?: boolean;
    financingType?: string;
    bankName?: string;
    loanOfficerName?: string;
    loanOfficerContact?: string;
  };
  offerDetails?: {
    offerAmount: number;
    earnestMoney?: number;
    closingDate: string;
    contingencies?: string[];
    additionalTerms?: string;
    offerExpiryDate?: string;
  };
  documentInfo?: {
    idVerification?: boolean;
    proofOfIncome?: boolean;
    creditReport?: boolean;
    employmentVerification?: boolean;
    bankStatements?: boolean;
    rentalHistory?: boolean;
    references?: string[];
  };
  specialRequirements?: string;
}

interface UpdatePropertyRequestStatusInput {
  status: PropertyRequestStatus;
  agentNotes?: string;
  rejectionReason?: string;
  cancellationReason?: string;
}

interface UpdateViewingAppointmentInput {
  appointmentIndex: number;
  status: string;
  notes?: string;
}

interface RatePropertyExperienceInput {
  rating: number;
  review?: string;
}

export const propertyRequestResolvers = {
  Query: {
    /**
     * Get single property request by ID
     */
    propertyRequest: async (_: any, { id }: { id: string }): Promise<IPropertyRequest | null> => {
      try {
        const request = await PropertyRequest.findById(id);
        
        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching property request:', error);
        throw new ApolloError(`Failed to fetch property request: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Get all property requests with filtering
     */
    propertyRequests: async (
      _: any,
      { filter, limit = 10, offset = 0 }: { filter?: PropertyRequestFilter; limit?: number; offset?: number },
      context: any
    ): Promise<IPropertyRequest[]> => {
      try {
        await requireAdmin(context, 'read', 'propertyRequest');
        const query: any = {};

        if (filter) {
          if (filter.status) {
            query.status = filter.status;
          }
          if (filter.userId) {
            query.userId = filter.userId;
          }
          if (filter.propertyId) {
            query['propertyInquiryDetails.propertyId'] = filter.propertyId;
          }
          if (filter.inquiryType) {
            query['propertyInquiryDetails.inquiryType'] = filter.inquiryType;
          }
          if (filter.listingType) {
            query['propertyInquiryDetails.listingType'] = filter.listingType;
          }
          if (filter.dateRange) {
            query.createdAt = {
              $gte: new Date(filter.dateRange.start),
              $lte: new Date(filter.dateRange.end)
            };
          }
        }

        const requests = await PropertyRequest.find(query)
          .sort({ createdAt: -1 })
          .limit(limit)
          .skip(offset);

        return requests;
      } catch (error: any) {
        console.error('Error fetching property requests:', error);
        throw new ApolloError(`Failed to fetch property requests: ${error.message}`, 'REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get user's property requests
     */
    myPropertyRequests: async (
      _: any,
      { status, userId }: { status?: PropertyRequestStatus; userId?: string },
      context: any
    ): Promise<IPropertyRequest[]> => {
      try {
        const effectiveUserId = userId || context?.user?.id;
        
        if (!effectiveUserId) {
          return [];
        }

        const query: any = { userId: effectiveUserId };

        if (status) {
          query.status = status;
        }

        const requests = await PropertyRequest.find(query).sort({ createdAt: -1 });

        return requests;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching user property requests:', error);
        throw new ApolloError(`Failed to fetch your property inquiries: ${error.message}`, 'USER_REQUESTS_FETCH_ERROR');
      }
    },

    /**
     * Get property request by request number
     */
    propertyRequestByNumber: async (
      _: any,
      { requestNumber }: { requestNumber: string }
    ): Promise<IPropertyRequest | null> => {
      try {
        const request = await PropertyRequest.findOne({ requestNumber });

        if (!request) {
          throw new UserInputError('Property inquiry not found with this request number', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching property request by number:', error);
        throw new ApolloError(`Failed to fetch property inquiry: ${error.message}`, 'REQUEST_FETCH_ERROR');
      }
    },

    /**
     * Check property availability for specific date
     */
    checkPropertyAvailability: async (
      _: any,
      { propertyId, date }: { propertyId: string; date: string }
    ): Promise<{ available: boolean; nextAvailableDate?: string; conflictingRequests: any[]; message: string }> => {
      try {
        const property = await Property.findById(propertyId);

        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        if (!property.available) {
          return {
            available: false,
            message: 'This property is currently not available for viewing or purchase.',
            conflictingRequests: []
          };
        }

        // Check for existing appointments on the requested date
        const conflictingRequests = await PropertyRequest.find({
          'propertyInquiryDetails.propertyId': propertyId,
          'viewingAppointments.date': date,
          status: { 
            $in: [
              PropertyRequestStatus.VIEWING_SCHEDULED, 
              PropertyRequestStatus.VIEWING_COMPLETED,
              PropertyRequestStatus.UNDER_NEGOTIATION,
              PropertyRequestStatus.OFFER_SUBMITTED
            ] 
          }
        });

        if (conflictingRequests.length > 0) {
          return {
            available: true,
            message: 'Property has scheduled viewings on this date, but additional slots may be available.',
            conflictingRequests: conflictingRequests
          };
        }

        return {
          available: true,
          message: 'Property is available for viewing on the selected date.',
          conflictingRequests: []
        };
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error checking property availability:', error);
        throw new ApolloError(`Failed to check property availability: ${error.message}`, 'AVAILABILITY_CHECK_ERROR');
      }
    },

    /**
     * Get available viewing time slots for a property on a specific date
     */
    getViewingSlots: async (
      _: any,
      { propertyId, date }: { propertyId: string; date: string }
    ): Promise<string[]> => {
      try {
        const property = await Property.findById(propertyId);

        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        // Get all scheduled appointments for this property on this date
        const scheduledAppointments = await PropertyRequest.find({
          'propertyInquiryDetails.propertyId': propertyId,
          'viewingAppointments.date': date,
          status: { 
            $in: [
              PropertyRequestStatus.VIEWING_SCHEDULED,
              PropertyRequestStatus.VIEWING_COMPLETED
            ] 
          }
        });

        // Extract scheduled times
        const scheduledTimes = scheduledAppointments.flatMap(req => 
          req.viewingAppointments
            ?.filter(apt => apt.date === date)
            .map(apt => apt.time) || []
        );

        // Generate available time slots (9 AM to 6 PM)
        const allSlots = [
          '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
          '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
          '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'
        ];

        // Filter out scheduled times
        const availableSlots = allSlots.filter(slot => !scheduledTimes.includes(slot));

        return availableSlots;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error fetching viewing slots:', error);
        throw new ApolloError(`Failed to fetch viewing slots: ${error.message}`, 'SLOTS_FETCH_ERROR');
      }
    }
  },

  Mutation: {
    /**
     * Create new property inquiry/request
     */
    createPropertyRequest: async (
      _: any,
      { input }: { input: CreatePropertyRequestInput },
      context?: any
    ): Promise<IPropertyRequest> => {
      try {
        // Verify property exists
        const property = await Property.findById(input.propertyInquiryDetails.propertyId);

        if (!property) {
          throw new UserInputError('Property not found', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        if (!property.available) {
          throw new UserInputError('This property is not currently available for inquiries', {
            code: 'PROPERTY_UNAVAILABLE'
          });
        }

        // Validate pets policy
        if (input.propertyInquiryDetails.hasPets && property.petPolicy === 'No Pets Allowed') {
          throw new UserInputError('This property does not allow pets', {
            code: 'PETS_NOT_ALLOWED'
          });
        }

        // Validate offer amount if submitting offer
        if (input.offerDetails?.offerAmount) {
          if (input.offerDetails.offerAmount < property.financials.price * 0.5) {
            throw new UserInputError('Offer amount is significantly below asking price', {
              code: 'OFFER_TOO_LOW',
              minimumAcceptable: property.financials.price * 0.5
            });
          }
        }

        // Check for conflicting viewing appointments
        if (input.viewingAppointments && input.viewingAppointments.length > 0) {
          for (const appointment of input.viewingAppointments) {
            const conflicts = await PropertyRequest.find({
              'propertyInquiryDetails.propertyId': input.propertyInquiryDetails.propertyId,
              'viewingAppointments.date': appointment.date,
              'viewingAppointments.time': appointment.time,
              status: { 
                $in: [
                  PropertyRequestStatus.VIEWING_SCHEDULED,
                  PropertyRequestStatus.VIEWING_COMPLETED
                ] 
              }
            });

            if (conflicts.length > 0) {
              throw new UserInputError(`Viewing slot on ${appointment.date} at ${appointment.time} is already booked`, {
                code: 'VIEWING_SLOT_UNAVAILABLE'
              });
            }
          }
        }

        // Determine initial status based on inquiry type
        let initialStatus = PropertyRequestStatus.INQUIRY;
        if (input.viewingAppointments && input.viewingAppointments.length > 0) {
          initialStatus = PropertyRequestStatus.VIEWING_SCHEDULED;
        }
        if (input.offerDetails) {
          initialStatus = PropertyRequestStatus.OFFER_SUBMITTED;
        }

        // Create the request
        const requestData: any = {
          ...input,
          status: initialStatus
        };

        if (context?.user?.id) {
          requestData.userId = context.user.id;
        }

        if (initialStatus === PropertyRequestStatus.VIEWING_SCHEDULED) {
          requestData.scheduledAt = new Date();
        }

        if (initialStatus === PropertyRequestStatus.OFFER_SUBMITTED && input.offerDetails) {
          requestData.offerSubmittedAt = new Date();
          requestData.offerDetails = {
            ...input.offerDetails,
            submittedAt: new Date()
          };
        }

        const request = new PropertyRequest(requestData);
        await request.save();

        console.log('✅ Property request created:', request.requestNumber);

        // Create in-app notification for admin
        NotificationService.notifyAdmins({
          title: `New Property ${request.propertyInquiryDetails.inquiryType.replace('_', ' ')}`,
          message: `${request.propertyInquiryDetails.inquiryType === 'OFFER_SUBMISSION' ? 'New offer' : 'New inquiry'} for ${request.propertyInquiryDetails.propertyTitle} from ${request.buyerInfo.fullName}`,
          type: NotificationType.NEW_REQUEST,
          link: `/admin/property-requests`,
          service: 'properties'
        });

        // Create in-app notification for user if authenticated
        if (request.userId) {
          NotificationService.create({
            userId: request.userId,
            title: 'Property Inquiry Received',
            message: `Your inquiry for ${request.propertyInquiryDetails.propertyTitle} has been received.`,
            type: NotificationType.INFO,
            link: `/dashboard/bookings`,
            service: 'properties'
          });
        }

        console.log('📧 Sending email notifications...');

        // Prepare email details
        const emailDetails = {
          requestId: request.id.toString(),
          requestNumber: request.requestNumber,
          propertyTitle: request.propertyInquiryDetails.propertyTitle,
          propertyType: request.propertyInquiryDetails.propertyType,
          listingType: request.propertyInquiryDetails.listingType,
          inquiryType: request.propertyInquiryDetails.inquiryType,
          interestedPrice: request.propertyInquiryDetails.interestedPrice ? 
            request.propertyInquiryDetails.interestedPrice.toLocaleString('en-US', {
              style: 'currency',
              currency: 'USD'
            }) : 'Not specified',
          proposedPrice: request.propertyInquiryDetails.proposedPrice ? 
            request.propertyInquiryDetails.proposedPrice.toLocaleString('en-US', {
              style: 'currency',
              currency: 'USD'
            }) : 'Not specified',
          preferredMoveInDate: request.propertyInquiryDetails.preferredMoveInDate ? 
            new Date(request.propertyInquiryDetails.preferredMoveInDate).toLocaleDateString() : 'Not specified',
          leaseDuration: request.propertyInquiryDetails.leaseDuration || 'Not specified',
          numberOfOccupants: request.propertyInquiryDetails.numberOfOccupants || 'Not specified',
          customerName: request.buyerInfo.fullName,
          customerEmail: request.buyerInfo.email,
          customerPhone: request.buyerInfo.phone,
          currentAddress: request.buyerInfo.currentAddress || 'Not provided',
          employmentStatus: request.buyerInfo.employmentStatus || 'Not provided',
          annualIncome: request.buyerInfo.annualIncome ? 
            request.buyerInfo.annualIncome.toLocaleString('en-US', {
              style: 'currency',
              currency: 'USD'
            }) : 'Not provided',
          specialRequirements: request.specialRequirements || '',
          notes: request.agentNotes || '',
          status: '⏳ Pending Review'
        };

        // Send email notifications in background
        const contextForEmail = {
          user: {
            id: request.userId || `guest-${request._id}`,
            email: request.buyerInfo.email,
            name: request.buyerInfo.fullName
          }
        };

        sendEmailNotification(
          contextForEmail,
          'property',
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
        console.error('Error creating property request:', error);
        throw new ApolloError(`Failed to create property inquiry: ${error.message}`, 'REQUEST_CREATE_ERROR');
      }
    },

    /**
     * Update property request status
     */
    updatePropertyRequestStatus: async (
      _: any,
      { id, input }: { id: string; input: UpdatePropertyRequestStatusInput },
      context: any
    ): Promise<IPropertyRequest> => {
      try {
        await requireAdmin(context, 'update', 'propertyRequest');
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        const updateData: any = {
          status: input.status,
          agentNotes: input.agentNotes
        };

        if (input.status === PropertyRequestStatus.APPROVED) {
          updateData.approvedAt = new Date();
        } else if (input.status === PropertyRequestStatus.REJECTED) {
          updateData.rejectedAt = new Date();
          updateData.rejectionReason = input.rejectionReason;
        } else if (input.status === PropertyRequestStatus.CANCELLED) {
          updateData.cancelledAt = new Date();
          updateData.cancellationReason = input.cancellationReason;
        } else if (input.status === PropertyRequestStatus.COMPLETED) {
          updateData.completedAt = new Date();
        } else if (input.status === PropertyRequestStatus.CONTRACT_SIGNED) {
          updateData.contractSignedAt = new Date();
        } else if (input.status === PropertyRequestStatus.VIEWING_COMPLETED) {
          updateData.viewedAt = new Date();
        }

        const updatedRequest = await PropertyRequest.findByIdAndUpdate(
          id,
          { $set: updateData },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to update request status', 'REQUEST_UPDATE_ERROR');
        }

        console.log('✅ Property request status updated:', updatedRequest.requestNumber, input.status);

        // Send status update email if status changed
        if (request.status !== input.status) {
          // Create in-app notification for user
          if (updatedRequest.userId) {
            NotificationService.create({
              userId: updatedRequest.userId,
              title: 'Property Inquiry Updated',
              message: `Your property request ${updatedRequest.requestNumber} status has been updated to ${input.status.replace('_', ' ')}`,
              type: [PropertyRequestStatus.APPROVED, PropertyRequestStatus.OFFER_ACCEPTED, PropertyRequestStatus.CONTRACT_SIGNED].includes(input.status) ? NotificationType.SUCCESS : NotificationType.INFO,
              link: `/dashboard/bookings`,
              service: 'properties'
            });
          }

          sendStatusUpdateNotification(
            updatedRequest.buyerInfo.email,
            updatedRequest.buyerInfo.fullName,
            updatedRequest.id.toString(),
            'property',
            request.status,
            input.status,
            input.agentNotes || ''
          ).catch(error => {
            console.error('Background status email error:', error.message);
          });
        }

        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error updating property request status:', error);
        throw new ApolloError(`Failed to update request status: ${error.message}`, 'STATUS_UPDATE_ERROR');
      }
    },

    /**
     * Update viewing appointment status
     */
    updateViewingAppointment: async (
      _: any,
      { id, input }: { id: string; input: UpdateViewingAppointmentInput },
      context: any
    ): Promise<IPropertyRequest> => {
      try {
        await requireAdmin(context, 'update', 'propertyRequest');
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (!request.viewingAppointments || request.viewingAppointments.length === 0) {
          throw new UserInputError('No viewing appointments found for this request', {
            code: 'NO_APPOINTMENTS'
          });
        }

        if (input.appointmentIndex >= request.viewingAppointments.length) {
          throw new UserInputError('Invalid appointment index', {
            code: 'INVALID_APPOINTMENT_INDEX'
          });
        }

        // Update the specific appointment
        request.viewingAppointments[input.appointmentIndex].status = input.status;
        if (input.notes) {
          request.viewingAppointments[input.appointmentIndex].notes = input.notes;
        }
        if (input.status === 'CONFIRMED') {
          request.viewingAppointments[input.appointmentIndex].confirmedAt = new Date();
        }

        // Update overall request status based on appointment status
        if (input.status === 'COMPLETED') {
          request.status = PropertyRequestStatus.VIEWING_COMPLETED;
          request.viewedAt = new Date();
        }

        await request.save();

        console.log('✅ Viewing appointment updated:', request.requestNumber);
        return request;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error updating viewing appointment:', error);
        throw new ApolloError(`Failed to update viewing appointment: ${error.message}`, 'APPOINTMENT_UPDATE_ERROR');
      }
    },

    /**
     * Submit offer on property
     */
    submitOffer: async (
      _: any,
      { id, input }: { id: string; input: any }
    ): Promise<IPropertyRequest> => {
      try {
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        // Verify property still exists and is available
        const property = await Property.findById(request.propertyInquiryDetails.propertyId);

        if (!property) {
          throw new UserInputError('Property no longer exists', {
            code: 'PROPERTY_NOT_FOUND'
          });
        }

        if (property.status === 'SOLD' || property.status === 'RENTED') {
          throw new UserInputError('Property is no longer available', {
            code: 'PROPERTY_SOLD'
          });
        }

        // Validate offer amount
        if (input.offerAmount < property.financials.price * 0.5) {
          throw new UserInputError('Offer amount is significantly below asking price', {
            code: 'OFFER_TOO_LOW',
            askingPrice: property.financials.price
          });
        }

        const updatedRequest = await PropertyRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              offerDetails: {
                ...input,
                submittedAt: new Date()
              },
              status: PropertyRequestStatus.OFFER_SUBMITTED,
              offerSubmittedAt: new Date()
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to submit offer', 'OFFER_SUBMIT_ERROR');
        }

        console.log('✅ Offer submitted:', updatedRequest.requestNumber, `Amount: $${input.offerAmount}`);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error submitting offer:', error);
        throw new ApolloError(`Failed to submit offer: ${error.message}`, 'OFFER_SUBMIT_ERROR');
      }
    },

    /**
     * Accept offer on property
     */
    acceptOffer: async (
      _: any,
      { id, notes }: { id: string; notes?: string },
      context: any
    ): Promise<IPropertyRequest> => {
      try {
        await requireAdmin(context, 'update', 'propertyRequest');
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== PropertyRequestStatus.OFFER_SUBMITTED && 
            request.status !== PropertyRequestStatus.UNDER_NEGOTIATION) {
          throw new UserInputError('No pending offer to accept', {
            code: 'NO_PENDING_OFFER'
          });
        }

        if (!request.offerDetails?.offerAmount) {
          throw new UserInputError('No offer details found', {
            code: 'NO_OFFER_DETAILS'
          });
        }

        const updatedRequest = await PropertyRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: PropertyRequestStatus.OFFER_ACCEPTED,
              agentNotes: notes || request.agentNotes
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to accept offer', 'OFFER_ACCEPT_ERROR');
        }

        console.log('✅ Offer accepted:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error accepting offer:', error);
        throw new ApolloError(`Failed to accept offer: ${error.message}`, 'OFFER_ACCEPT_ERROR');
      }
    },

    /**
     * Reject offer on property
     */
    rejectOffer: async (
      _: any,
      { id, reason }: { id: string; reason: string }
    ): Promise<IPropertyRequest> => {
      try {
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== PropertyRequestStatus.OFFER_SUBMITTED && 
            request.status !== PropertyRequestStatus.UNDER_NEGOTIATION) {
          throw new UserInputError('No pending offer to reject', {
            code: 'NO_PENDING_OFFER'
          });
        }

        const updatedRequest = await PropertyRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: PropertyRequestStatus.OFFER_REJECTED,
              rejectionReason: reason,
              rejectedAt: new Date()
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to reject offer', 'OFFER_REJECT_ERROR');
        }

        console.log('✅ Offer rejected:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error rejecting offer:', error);
        throw new ApolloError(`Failed to reject offer: ${error.message}`, 'OFFER_REJECT_ERROR');
      }
    },

    /**
     * Cancel property request
     */
    cancelPropertyRequest: async (
      _: any,
      { id, reason }: { id: string; reason: string },
      context?: any
    ): Promise<IPropertyRequest> => {
      try {
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (context?.user?.id && request.userId !== context.user.id) {
          throw new UserInputError('You can only cancel your own requests', {
            code: 'UNAUTHORIZED'
          });
        }

        if (request.status === PropertyRequestStatus.COMPLETED || 
            request.status === PropertyRequestStatus.CONTRACT_SIGNED) {
          throw new UserInputError('Cannot cancel completed or signed contracts', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await PropertyRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: PropertyRequestStatus.CANCELLED,
              cancelledAt: new Date(),
              cancellationReason: reason
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to cancel request', 'REQUEST_CANCEL_ERROR');
        }

        console.log('✅ Property request cancelled:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error cancelling property request:', error);
        throw new ApolloError(`Failed to cancel request: ${error.message}`, 'REQUEST_CANCEL_ERROR');
      }
    },

    /**
     * Complete property request
     */
    completePropertyRequest: async (
      _: any,
      { id, notes }: { id: string; notes?: string }
    ): Promise<IPropertyRequest> => {
      try {
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== PropertyRequestStatus.CONTRACT_SIGNED && 
            request.status !== PropertyRequestStatus.APPROVED) {
          throw new UserInputError('Only approved or signed contracts can be completed', {
            code: 'INVALID_STATUS'
          });
        }

        const updatedRequest = await PropertyRequest.findByIdAndUpdate(
          id,
          {
            $set: {
              status: PropertyRequestStatus.COMPLETED,
              completedAt: new Date(),
              agentNotes: notes || request.agentNotes
            }
          },
          { new: true, runValidators: true }
        );

        if (!updatedRequest) {
          throw new ApolloError('Failed to complete request', 'REQUEST_COMPLETE_ERROR');
        }

        console.log('✅ Property request completed:', updatedRequest.requestNumber);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error completing property request:', error);
        throw new ApolloError(`Failed to complete request: ${error.message}`, 'REQUEST_COMPLETE_ERROR');
      }
    },

    /**
     * Rate property experience
     */
    ratePropertyExperience: async (
      _: any,
      { id, input }: { id: string; input: RatePropertyExperienceInput }
    ): Promise<IPropertyRequest> => {
      try {
        const request = await PropertyRequest.findById(id);

        if (!request) {
          throw new UserInputError('Property request not found', {
            code: 'REQUEST_NOT_FOUND'
          });
        }

        if (request.status !== PropertyRequestStatus.COMPLETED) {
          throw new UserInputError('Only completed requests can be rated', {
            code: 'REQUEST_NOT_COMPLETED'
          });
        }

        if (request.rating) {
          throw new UserInputError('This property experience has already been rated', {
            code: 'ALREADY_RATED'
          });
        }

        if (input.rating < 0 || input.rating > 5) {
          throw new UserInputError('Rating must be between 0 and 5', {
            code: 'INVALID_RATING'
          });
        }

        const updatedRequest = await PropertyRequest.findByIdAndUpdate(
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
          throw new ApolloError('Failed to rate property experience', 'RATING_ERROR');
        }

        console.log('✅ Property experience rated:', updatedRequest.requestNumber, `Rating: ${input.rating}`);
        return updatedRequest;
      } catch (error: any) {
        if (error instanceof UserInputError) {
          throw error;
        }
        console.error('Error rating property experience:', error);
        throw new ApolloError(`Failed to rate property experience: ${error.message}`, 'RATING_ERROR');
      }
    }
  }
};