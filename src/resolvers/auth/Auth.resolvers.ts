// src/resolvers/auth/Auth.resolvers.ts
import { User } from '../../models/User.model';
import { AuthenticationError } from 'apollo-server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { formatUserResponse, UserResponse } from '../../utils/user.helper';

// Define input types
interface RegisterInput {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  profileImage?: string;
  role?: string;
}

interface LoginInput {
  email: string;
  password: string;
  portal?: string; // 'USER' | 'ADMIN'
}

interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  profileImage?: string;
}

interface AuthPayload {
  token: string;
  user: UserResponse;
}

interface EmailVerificationResult {
  success: boolean;
  message: string;
}

interface PasswordResetResult {
  success: boolean;
  message: string;
}

import { emailService } from '../../services/email/EmailService';

// Integrated email function using EmailService
const sendEmail = async (to: string, subject: string, html: string): Promise<boolean> => {
  return await emailService.sendEmail({ to, subject, html });
};

export const authResolvers = {
  Query: {
    me: async (_: any, __: any, context: any): Promise<UserResponse> => {
      if (!context.user) {
        throw new AuthenticationError('You must be logged in');
      }

      const user = await User.findById(context.user.id);
      if (!user) {
        throw new AuthenticationError('User not found');
      }

      return formatUserResponse(user);
    },

    verifyEmail: async (_: any, { token }: { token: string }): Promise<EmailVerificationResult> => {
      try {
        if (!process.env.JWT_SECRET) {
          throw new Error('JWT_SECRET not configured');
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
          userId: string;
          email: string;
        };

        const user = await User.findById(decoded.userId);
        if (!user) {
          throw new Error('User not found');
        }

        user.emailVerified = true;
        await user.save();

        return {
          success: true,
          message: 'Email verified successfully'
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || 'Invalid or expired token'
        };
      }
    },

    health: async () => {
      const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: dbStatus,
        uptime: process.uptime(),
        version: process.env.npm_package_version || '1.0.0'
      };
    }
  },

  Mutation: {
    register: async (_: any, { input }: { input: RegisterInput }): Promise<AuthPayload> => {
      try {
        // Check if user already exists
        const existingUser = await User.findOne({ email: input.email });
        if (existingUser) {
          throw new Error('User already exists');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(input.password, 10);

        // Determine if this is an internal role
        const role = input.role || 'USER';
        const isInternalRole = role === 'ADMIN' || role === 'AGENT';

        // Create user
        const user = new User({
          email: input.email,
          password: hashedPassword,
          firstName: input.firstName,
          lastName: input.lastName,
          phoneNumber: input.phoneNumber,
          profileImage: input.profileImage,
          role,
          emailVerified: isInternalRole // Auto-verify internal roles
        });

        await user.save();

        // INTERNAL ROLES: Skip OTP and return token immediately
        if (isInternalRole) {
          console.log(`👤 Internal User Registered: ${user.email} (${role}) - OTP Bypassed`);
          
          if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET not configured');
          }

          const token = jwt.sign(
            { 
              userId: user._id.toString(),
              email: user.email,
              role: role
            },
            process.env.JWT_SECRET as string,
            { expiresIn: (process.env.JWT_EXPIRES_IN || '24h') } as any
          );

          return {
            token,
            user: formatUserResponse(user)
          };
        }

        // PUBLIC USERS: Generate 6-digit OTP for email verification
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        user.otpCode = otpCode;
        user.otpExpires = otpExpires;
        await user.save();

        // Send Welcome Email with OTP
        const emailSent = await sendEmail(
          user.email,
          'Welcome - Verify your email',
          `<h1>Welcome to HappySonsTour!</h1>
           <p>Thank you for registering. Please use the following One-Time Password (OTP) to verify your identity:</p>
           <div style="font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">${otpCode}</div>
           <p>This code will expire in 10 minutes.</p>`
        );

        if (!emailSent) {
          console.warn(`⚠️ Failed to send registration email to ${user.email}`);
        }

        console.log(`✅ Registration OTP sent to: ${user.email} (${otpCode})`);

        return {
          token: '', // Token empty for public users until OTP verification
          user: formatUserResponse(user)
        };
      } catch (error: any) {
        throw new Error(error.message || 'Registration failed');
      }
    },

    login: async (_: any, { input }: { input: LoginInput }): Promise<AuthPayload> => {
      try {
        // Find user
        const user = await User.findOne({ email: input.email });
        if (!user) {
          throw new Error('Invalid credentials');
        }

        // Check if user is active
        if (!user.isActive) {
          throw new Error('Account is deactivated');
        }

        // Verify password
        const validPassword = await bcrypt.compare(input.password, user.password);
        if (!validPassword) {
          throw new Error('Invalid credentials');
        }

        // ROLE-BASED ACCESS CONTROL (STRICT)
        // If portal is specified, enforce strict role checks
        const userRole = user.role || 'USER';
        
        if (input.portal === 'ADMIN') {
          // Admin portal only allows ADMIN and AGENT
          if (userRole !== 'ADMIN' && userRole !== 'AGENT') {
            throw new Error('Access denied: User account cannot access Admin portal');
          }
        } else if (input.portal === 'USER') {
          // User portal only allows USER ROLE
          if (userRole === 'ADMIN' || userRole === 'AGENT') {
             throw new Error('Access denied: Staff account cannot access Public portal. Please use Admin Login.');
          }
        }

        // Email Verification Check (Bypass for internal roles)
        if (!user.emailVerified && userRole !== 'ADMIN' && userRole !== 'AGENT') {
          // Send a fresh OTP to the user
          const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
          user.otpCode = otpCode;
          user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
          await user.save();
          
          const emailSent = await sendEmail(
            user.email,
            'Verify your identity',
            `<h1>Verify your email</h1><p>Your security code is: <strong>${otpCode}</strong></p>`
          );
          
          if (!emailSent) {
            console.warn(`⚠️ Failed to send verification email to ${user.email}`);
          }
          
          throw new Error('VERIFICATION_REQUIRED: Please verify your email via the security code dispatched.');
        }

        // Update last login
        user.lastLogin = new Date();
        await user.save();

        // Generate JWT token
        if (!process.env.JWT_SECRET) {
          throw new Error('JWT_SECRET not configured');
        }

        const token = jwt.sign(
          { 
            userId: user._id.toString(),
            email: user.email,
            role: userRole
          },
          process.env.JWT_SECRET as string,
          { expiresIn: (process.env.JWT_EXPIRES_IN || '1h') } as any
        );

        return {
          token,
          user: formatUserResponse(user)
        };
      } catch (error: any) {
        throw new Error(error.message || 'Login failed');
      }
    },

    forgotPassword: async (_: any, { email }: { email: string }): Promise<PasswordResetResult> => {
      try {
        const user = await User.findOne({ email });
        if (!user) {
          // Don't reveal that user doesn't exist for security
          return {
            success: true,
            message: 'If an account exists, you will receive a password reset email'
          };
        }

        // Generate 6-digit Reset OTP
        const resetOTP = Math.floor(100000 + Math.random() * 900000).toString();
        const resetOTPExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

        user.resetPasswordOTP = resetOTP;
        user.resetPasswordOTPExpires = resetOTPExpires;
        await user.save();

        const emailSent = await sendEmail(
          user.email,
          'Reset your password',
          `<h1>Password Reset Request</h1>
           <p>You requested to reset your password. Please use the following security code:</p>
           <div style="font-size: 24px; font-weight: bold; letter-spacing: 5px; margin: 20px 0; color: #3b82f6;">${resetOTP}</div>
           <p>This code will expire in 15 minutes.</p>
           <p>If you didn't request this, please ignore this email.</p>`
        );

        if (!emailSent) {
          throw new Error('Failed to deliver reset protocol email. Please try again later.');
        }

        return {
          success: true,
          message: 'Security sequence dispatched to your email'
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || 'Failed to send reset email'
        };
      }
    },

    resetPassword: async (_: any, { email, otp, newPassword }: { email: string; otp: string; newPassword: string }): Promise<PasswordResetResult> => {
      try {
        const user = await User.findOne({ email });
        
        if (!user) {
          throw new Error('Invalid email or reset protocol');
        }

        // Verify OTP
        if (
          !user.resetPasswordOTP || 
          user.resetPasswordOTP !== otp || 
          !user.resetPasswordOTPExpires || 
          user.resetPasswordOTPExpires < new Date()
        ) {
          throw new Error('Invalid or expired security code');
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        
        // Clear reset OTP fields
        user.resetPasswordOTP = undefined;
        user.resetPasswordOTPExpires = undefined;
        
        await user.save();

        console.log(`✅ Password reset successfully for: ${email}`);

        return {
          success: true,
          message: 'Access credentials updated successfully'
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || 'Failed to reset password'
        };
      }
    },

    updateProfile: async (_: any, { input }: { input: UpdateProfileInput }, context: any): Promise<UserResponse> => {
      if (!context.user) {
        throw new AuthenticationError('You must be logged in');
      }

      const user = await User.findById(context.user.id);
      if (!user) {
        throw new AuthenticationError('User not found');
      }

      // Track what changed for email notification
      const changes: string[] = [];
      
      // Update allowed fields
      if (input.firstName !== undefined && input.firstName !== user.firstName) {
        user.firstName = input.firstName;
        changes.push(`First Name: ${input.firstName}`);
      }
      if (input.lastName !== undefined && input.lastName !== user.lastName) {
        user.lastName = input.lastName;
        changes.push(`Last Name: ${input.lastName}`);
      }
      if (input.phoneNumber !== undefined && input.phoneNumber !== user.phoneNumber) {
        user.phoneNumber = input.phoneNumber;
        changes.push(`Phone Number: ${input.phoneNumber}`);
      }
      if (input.profileImage !== undefined && input.profileImage !== user.profileImage) {
        user.profileImage = input.profileImage;
        changes.push('Profile Image: Updated');
      }

      await user.save();

      // Send email confirmation if there were changes
      if (changes.length > 0) {
        const changesHtml = changes.map(change => `<li>${change}</li>`).join('');
        const emailSent = await sendEmail(
          user.email,
          'Profile Updated Successfully',
          `<h1>✅ Profile Update Confirmation</h1>
           <p>Hello ${user.firstName || 'User'},</p>
           <p>Your profile has been successfully updated. Here are the changes:</p>
           <ul style="margin: 20px 0; padding-left: 20px;">
             ${changesHtml}
           </ul>
           <p style="margin-top: 20px;">
             <strong>Update Time:</strong> ${new Date().toLocaleString()}
           </p>
           <p style="color: #666; margin-top: 20px;">
             If you did not make these changes, please contact our support team immediately.
           </p>
           <p style="margin-top: 30px; color: #888; font-size: 12px;">
             This is an automated security notification from HappySonsTour Platform.
           </p>`
        );

        if (!emailSent) {
          console.warn(`⚠️ Failed to send profile update confirmation to ${user.email}`);
        } else {
          console.log(`✅ Profile update confirmation sent to: ${user.email}`);
        }
      }

      return formatUserResponse(user);
    },

    changePassword: async (
      _: any, 
      { currentPassword, newPassword }: { currentPassword: string; newPassword: string }, 
      context: any
    ): Promise<PasswordResetResult> => {
      if (!context.user) {
        throw new AuthenticationError('You must be logged in');
      }

      const user = await User.findById(context.user.id);
      if (!user) {
        throw new AuthenticationError('User not found');
      }

      // Verify current password
      const validPassword = await bcrypt.compare(currentPassword, user.password);
      if (!validPassword) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      user.password = hashedPassword;
      await user.save();

      return {
        success: true,
        message: 'Password changed successfully'
      };
    },

    sendOTP: async (_: any, { email }: { email: string }): Promise<EmailVerificationResult> => {
      try {
        const user = await User.findOne({ email });
        if (!user) {
          throw new Error('No account found with this email address');
        }

        // Generate 6-digit OTP
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

        user.otpCode = otpCode;
        user.otpExpires = otpExpires;
        await user.save();

        // Send OTP email
        const emailSent = await sendEmail(
          user.email,
          'Your Login OTP',
          `<h1>Login Verification</h1>
           <p>Your one-time password (OTP) for login is: <strong>${otpCode}</strong></p>
           <p>This code will expire in 10 minutes.</p>
           <p>If you didn't request this, please ignore this email.</p>`
        );

        if (!emailSent) {
          console.warn(`⚠️ Failed to send OTP email to ${user.email}`);
        }

        console.log(`✅ OTP sent to: ${user.email} (${otpCode})`);

        return {
          success: true,
          message: 'OTP has been sent to your email'
        };
      } catch (error: any) {
        throw new Error(error.message || 'Failed to send OTP');
      }
    },

    loginWithOTP: async (_: any, { email, code, portal }: { email: string; code: string; portal?: string }): Promise<AuthPayload> => {
      try {
        const user = await User.findOne({ email });
        if (!user) {
          throw new Error('Invalid email or code');
        }

        if (!user.isActive) {
          throw new Error('Account is deactivated');
        }

        // Check OTP
        if (!user.otpCode || user.otpCode !== code || !user.otpExpires || user.otpExpires < new Date()) {
          throw new Error('Invalid or expired OTP code');
        }

        // Clear OTP after use
        user.otpCode = undefined;
        user.otpExpires = undefined;
        
        // ROLE-BASED ACCESS CONTROL (STRICT)
        const userRole = user.role || 'USER';
        
        if (portal === 'ADMIN') {
          if (userRole !== 'ADMIN' && userRole !== 'AGENT') {
            throw new Error('Access denied: User account cannot access Admin portal');
          }
        } else if (portal === 'USER') {
          if (userRole === 'ADMIN' || userRole === 'AGENT') {
             throw new Error('Access denied: Staff account cannot access Public portal. Please use Admin Login.');
          }
        }

        // Update last login
        user.lastLogin = new Date();
        user.emailVerified = true; // Login with OTP verifies email implicitly
        await user.save();

        // Generate JWT token
        if (!process.env.JWT_SECRET) {
          throw new Error('JWT_SECRET not configured');
        }

        const token = jwt.sign(
          { 
            userId: user._id.toString(),
            email: user.email,
            role: userRole
          },
          process.env.JWT_SECRET as string,
          { expiresIn: (process.env.JWT_EXPIRES_IN || '1h') } as any
        );

        console.log(`✅ User logged in with OTP: ${user.email} (${userRole})`);

        return {
          token,
          user: formatUserResponse(user)
        };
      } catch (error: any) {
        throw new Error(error.message || 'Login failed');
      }
    },

    // Request OTP for password change
    requestPasswordChangeOTP: async (_: any, __: any, context: any): Promise<EmailVerificationResult> => {
      try {
        if (!context.user) {
          throw new AuthenticationError('You must be logged in');
        }

        const user = await User.findById(context.user.id);
        if (!user) {
          throw new AuthenticationError('User not found');
        }

        // Generate 6-digit OTP
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        user.otpCode = otpCode;
        user.otpExpires = otpExpires;
        await user.save();

        // Send OTP email
        const emailSent = await sendEmail(
          user.email,
          '🔐 Password Change Security Code',
          `<h1>Password Change Request</h1>
           <p>Hello ${user.firstName || 'User'},</p>
           <p>You have requested to change your password. To ensure the security of your account, please use the following One-Time Password:</p>
           <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 30px 0; color: #3b82f6; text-align: center; background: #f0f9ff; padding: 20px; border-radius: 10px;">
             ${otpCode}
           </div>
           <p><strong>⏱️ This code will expire in 10 minutes.</strong></p>
           <p style="color: #ef4444; margin-top: 20px;">
             ⚠️ If you did not request this password change, please ignore this email and ensure your account is secure.
           </p>
           <p style="margin-top: 30px; color: #888; font-size: 12px;">
             This is a security notification from Travel Services Platform.
           </p>`
        );

        if (!emailSent) {
          console.warn(`⚠️ Failed to send password change OTP to ${user.email}`);
        }

        console.log(`✅ Password change OTP sent to: ${user.email}`);

        return {
          success: true,
          message: 'Security code has been sent to your email'
        };
      } catch (error: any) {
        throw new Error(error.message || 'Failed to send security code');
      }
    },

    // Request OTP for profile update
    requestProfileUpdateOTP: async (_: any, __: any, context: any): Promise<EmailVerificationResult> => {
      try {
        if (!context.user) {
          throw new AuthenticationError('You must be logged in');
        }

        const user = await User.findById(context.user.id);
        if (!user) {
          throw new AuthenticationError('User not found');
        }

        // Generate 6-digit OTP
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        user.otpCode = otpCode;
        user.otpExpires = otpExpires;
        await user.save();

        // Send OTP email
        const emailSent = await sendEmail(
          user.email,
          'Profile Update Verification',
          `<h1>Profile Update Verification</h1>
           <p>Hello ${user.firstName || 'User'},</p>
           <p>You are attempting to update your profile. Please use the following code to verify this action:</p>
           <div style="font-size: 28px; font-weight: bold; letter-spacing: 5px; margin: 20px 0; color: #3b82f6;">
             ${otpCode}
           </div>
           <p>This code will expire in 10 minutes.</p>`
        );

        if (!emailSent) {
          console.warn(`⚠️ Failed to send profile update OTP to ${user.email}`);
        }

        return {
          success: true,
          message: 'Verification code sent to your email'
        };
      } catch (error: any) {
        throw new Error(error.message || 'Failed to send verification code');
      }
    },

    // Change password with OTP verification
    changePasswordWithOTP: async (
      _: any,
      { input }: { input: { currentPassword: string; newPassword: string; otp: string } },
      context: any
    ): Promise<PasswordResetResult> => {
      try {
        if (!context.user) {
          throw new AuthenticationError('You must be logged in');
        }

        const user = await User.findById(context.user.id);
        if (!user) {
          throw new AuthenticationError('User not found');
        }

        // Verify current password
        const validPassword = await bcrypt.compare(input.currentPassword, user.password);
        if (!validPassword) {
          throw new Error('Current password is incorrect');
        }

        // Verify OTP
        if (
          !user.otpCode ||
          user.otpCode !== input.otp ||
          !user.otpExpires ||
          user.otpExpires < new Date()
        ) {
          throw new Error('Invalid or expired security code. Please request a new one.');
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(input.newPassword, 10);
        user.password = hashedPassword;

        // Clear OTP
        user.otpCode = undefined;
        user.otpExpires = undefined;

        await user.save();

        // Send confirmation email
        const emailSent = await sendEmail(
          user.email,
          '✅ Password Changed Successfully',
          `<h1>Password Change Confirmation</h1>
           <p>Hello ${user.firstName || 'User'},</p>
           <p>Your password has been successfully changed.</p>
           <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 15px; margin: 20px 0;">
             <p style="margin: 0; color: #166534;">
               <strong>✓ Change Time:</strong> ${new Date().toLocaleString()}<br>
               <strong>✓ Account:</strong> ${user.email}
             </p>
           </div>
           <p style="color: #ef4444; margin-top: 20px;">
             ⚠️ If you did not make this change, please contact our support team immediately as your account may be compromised.
           </p>
           <div style="margin-top: 30px; padding: 20px; background: #fef3c7; border-radius: 8px;">
             <p style="margin: 0; color: #92400e;">
               <strong>🔒 Security Tip:</strong> Use a strong, unique password and never share it with anyone.
             </p>
           </div>
           <p style="margin-top: 30px; color: #888; font-size: 12px;">
             This is a security notification from Travel Services Platform.
           </p>`
        );

        if (!emailSent) {
          console.warn(`⚠️ Failed to send password change confirmation to ${user.email}`);
        } else {
          console.log(`✅ Password change confirmation sent to: ${user.email}`);
        }

        return {
          success: true,
          message: 'Password changed successfully. A confirmation email has been sent.'
        };
      } catch (error: any) {
        return {
          success: false,
          message: error.message || 'Failed to change password'
        };
      }
    },

    // Simple test mutation
    testAuth: async (): Promise<{ message: string; timestamp: string }> => {
      return {
        message: 'Auth system is working!',
        timestamp: new Date().toISOString()
      };
    }
  }
};