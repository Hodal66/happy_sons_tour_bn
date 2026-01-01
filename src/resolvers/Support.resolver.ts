import { Subscriber, ContactMessage } from '../models/Support.model';
import { User } from '../models/User.model';
import { Car } from '../models/cars/Car.model';
import { Hotel } from '../models/hotels/Hotel.model';
import { Property } from '../models/properties/Property.model';
import { Tour } from '../models/tours/Tour.model';
import { Transfer } from '../models/transfers/Transfer.model';
import { CarRequest } from '../models/cars/CarRequest.model';
import { HotelRequest } from '../models/hotels/HotelRequest.model';
import { TourRequest } from '../models/tours/TourRequest.model';
import { TransferRequest } from '../models/transfers/TransferRequest.model';
import { PropertyRequest } from '../models/properties/PropertyRequest.model';
import { requireAdmin } from './admin/Admin.resolvers';
import { ApolloError } from 'apollo-server';
import { emailService } from '../services/email/EmailService';
import { emailConfig } from '../config/email';

export const supportResolvers = {
  Query: {
    getAllSubscribers: async (_: any, __: any, context: any) => {
      await requireAdmin(context, 'read', 'subscriber');
      return await Subscriber.find().sort({ subscribedAt: -1 });
    },
    getAllContactMessages: async (_: any, __: any, context: any) => {
      await requireAdmin(context, 'read', 'contactMessage');
      return await ContactMessage.find().sort({ createdAt: -1 });
    },
    getContactMessageById: async (_: any, { id }: { id: string }, context: any) => {
      await requireAdmin(context, 'read', 'contactMessage');
      return await ContactMessage.findById(id);
    },
    getSystemStats: async () => {
      try {
        const [
          totalUsers,
          totalCars,
          totalProperties,
          totalHotels,
          totalTours,
          totalTransfers,
          carBookings,
          hotelBookings,
          tourBookings,
          transferBookings,
          propertyBookings
        ] = await Promise.all([
          User.countDocuments(),
          Car.countDocuments(),
          Property.countDocuments(),
          Hotel.countDocuments(),
          Tour.countDocuments(),
          Transfer.countDocuments(),
          CarRequest.countDocuments({ status: { $in: ['APPROVED', 'COMPLETED'] } }),
          HotelRequest.countDocuments({ status: { $in: ['APPROVED', 'COMPLETED'] } }),
          TourRequest.countDocuments({ status: { $in: ['APPROVED', 'COMPLETED'] } }),
          TransferRequest.countDocuments({ status: { $in: ['APPROVED', 'COMPLETED'] } }),
          PropertyRequest.countDocuments({ status: { $in: ['APPROVED', 'COMPLETED', 'OFFER_ACCEPTED'] } })
        ]);

        const totalSatisfiedTravelers = carBookings + hotelBookings + tourBookings + transferBookings + propertyBookings;

        return {
          totalUsers,
          totalCars,
          totalProperties,
          totalHotels,
          totalTours,
          totalTransfers,
          totalSatisfiedTravelers: totalSatisfiedTravelers || 1250 // Fallback for demo if no bookings yet
        };
      } catch (error: any) {
        throw new ApolloError('Failed to fetch system stats');
      }
    }
  },

  Mutation: {
    subscribe: async (_: any, { email }: { email: string }) => {
      try {
        const existing = await Subscriber.findOne({ email });
        if (existing) {
          if (existing.status === 'unsubscribed') {
            existing.status = 'active';
            await existing.save();
            return true;
          }
          return true; // Already subscribed
        }

        const subscriber = new Subscriber({ email });
        await subscriber.save();

        // Send an amazing welcome message
        const unsubscribeLink = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/unsubscribe?email=${email}`;
        
        await emailService.sendEmail({
          to: email,
          subject: "🌟 Welcome to the HappySonsTour Community!",
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
              <h1 style="color: #2563eb; font-size: 24px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px;">Welcome to HappySonsTour!</h1>
              <p style="font-size: 16px; color: #4b5563; line-height: 1.6;">We're absolutely thrilled to have you join our global community of travelers. You've just taken the first step towards more amazing, seamless travel experiences.</p>
              <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #1f2937;">What's next?</h3>
                <ul style="color: #4b5563; padding-left: 20px;">
                  <li>Exclusive early access to luxury real estate listings</li>
                  <li>Members-only hotel discounts</li>
                  <li>Curated travel guides and tips</li>
                  <li>Special offers on car rentals and tours</li>
                </ul>
              </div>
              <p style="font-size: 16px; color: #4b5563;">Stay tuned for our upcoming deals! In the meantime, feel free to explore our platform.</p>
              <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}" style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 10px;">Visit Our Website</a>
              <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #9ca3af; font-size: 12px;">
                <p>&copy; ${new Date().getFullYear()} HappySonsTour. All rights reserved.</p>
                <p>If you wish to no longer receive these emails, you can <a href="${unsubscribeLink}" style="color: #6b7280; text-decoration: underline;">unsubscribe here</a>.</p>
              </div>
            </div>
          `
        });

        return true;
      } catch (error: any) {
        throw new ApolloError(error.message);
      }
    },

    unsubscribe: async (_: any, { email }: { email: string }) => {
      try {
        const subscriber = await Subscriber.findOne({ email });
        if (!subscriber) {
          throw new ApolloError('Email not found in our subscriber list');
        }

        subscriber.status = 'unsubscribed';
        await subscriber.save();
        return true;
      } catch (error: any) {
        throw new ApolloError(error.message);
      }
    },

    createContactMessage: async (_: any, { input }: any) => {
      try {
        const message = new ContactMessage(input);
        await message.save();

        console.log(`📩 New contact message from ${input.email}: ${input.subject}`);
        
        // 1. Send Admin Notification
        const adminDestinations = emailConfig.adminEmails.length > 0 
          ? emailConfig.adminEmails 
          : ['happysonstour@gmail.com']; // Fallback

        await emailService.sendEmail({
          to: adminDestinations,
          subject: `New Contact Message: ${input.subject}`,
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
              <h2 style="color: #1e3a8a; border-bottom: 2px solid #eee; padding-bottom: 10px;">New Contact Message</h2>
              
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>From:</strong> ${input.firstName} ${input.lastName}</p>
                <p><strong>Email:</strong> ${input.email}</p>
                <p><strong>Phone:</strong> ${input.phone || 'N/A'}</p>
                <p><strong>Subject:</strong> ${input.subject}</p>
              </div>

              <div style="background-color: #fff; padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px;">
                <h3 style="margin-top: 0; color: #475569;">Message:</h3>
                <p style="white-space: pre-wrap; color: #334155;">${input.message}</p>
              </div>

              <div style="margin-top: 20px; text-align: center;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/admin/contact-messages" 
                   style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                  View in Admin Dashboard
                </a>
              </div>
            </div>
          `
        });

        // 2. Send User Acknowledgement
        await emailService.sendEmail({
          to: input.email,
          subject: `We received your message: ${input.subject}`,
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
              <h2 style="color: #2563eb;">Thank you for contacting HappySonsTour!</h2>
              <p>Dear ${input.firstName},</p>
              <p>We have received your message regarding "<strong>${input.subject}</strong>".</p>
              <p>Our team is reviewing your inquiry and will get back to you as soon as possible, usually within 24 hours.</p>
              
              <div style="margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; color: #64748b; font-size: 14px;">
                <p>Best regards,<br/>HappySonsTour Support Team</p>
              </div>
            </div>
          `
        });

        return message;
      } catch (error: any) {
        throw new ApolloError(error.message);
      }
    },

    updateContactMessageStatus: async (_: any, { id, status }: { id: string; status: string }, context: any) => {
      await requireAdmin(context, 'update', 'contactMessage');
      
      const message = await ContactMessage.findByIdAndUpdate(
        id,
        { status },
        { new: true }
      );

      if (!message) {
        throw new ApolloError('Contact message not found');
      }

      return message;
    },
  },
};
