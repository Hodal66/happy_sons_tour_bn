// src/utils/user.helper.ts
import { IUser } from '../models/User.model';

export interface UserResponse {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  profileImage?: string;
  role?: string;
  isActive: boolean;
  emailVerified: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export function formatUserResponse(user: IUser): UserResponse {
  const userObj = user.toObject();
  return {
    id: userObj._id.toString(),
    email: userObj.email,
    firstName: userObj.firstName,
    lastName: userObj.lastName,
    phoneNumber: userObj.phoneNumber,
    profileImage: userObj.profileImage,
    role: userObj.role || 'USER', // Kept as saved in DB (UPPERCASE)
    isActive: userObj.isActive,
    emailVerified: userObj.emailVerified,
    lastLogin: userObj.lastLogin,
    createdAt: userObj.createdAt,
    updatedAt: userObj.updatedAt
  };
}