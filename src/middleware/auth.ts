import { Request } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User.model";

export interface ContextUser {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  name?: string; // Added: Combined full name for convenience
  role?: string;
  phone?: string;
  avatar?: string;
}

export interface Context {
  user?: ContextUser;
  token?: string;
}

/**
 * Get user from JWT token
 */
export async function getUser(authHeader: string): Promise<ContextUser | null> {
  try {
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return null;
    }

    const token = authHeader.replace("Bearer ", "");

    if (!process.env.JWT_SECRET) {
      console.warn("⚠️ JWT_SECRET not configured");
      return null;
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET) as {
      userId: string;
      email: string;
      firstName?: string;
      lastName?: string;
      role?: string;
    };
    
    // Normalize role from token if present (keep as is or uppercase)
    const tokenRole = decoded.role;

    // Get user from database
    const user = await User.findById(decoded.userId)
      .select(
        "_id email firstName lastName role phoneNumber profileImage isActive emailVerified"
      )
      .lean();

    if (!user || !user.isActive) {
      return null;
    }

    // Create full name from firstName and lastName
    const fullName =
      user.firstName && user.lastName
        ? `${user.firstName} ${user.lastName}`
        : user.firstName || user.lastName || user.email.split("@")[0] || "User";

    // Ensure role is UPPERCASE
    const normalizedRole = user.role || 'USER';
    
    // Return user object with both name formats
    return {
      id: user._id.toString(),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      name: fullName, // Add the combined name property
      role: normalizedRole, // Use normalized role
      phone: user.phoneNumber,
      avatar: user.profileImage,
    };
  } catch (error: any) {
    // Token is invalid or expired
    if (error.name === "TokenExpiredError") {
      console.warn("⚠️ JWT token has expired");
    } else if (error.name === "JsonWebTokenError") {
      console.warn("⚠️ Invalid JWT token");
    } else {
      console.error("⚠️ Token verification error:", error.message);
    }
    return null;
  }
}

/**
 * Helper function to get user's full name
 */
export function getUserFullName(user: ContextUser | null): string {
  if (!user) return "Customer";

  // Use the name property if available
  if (user.name) return user.name;

  // Fallback to firstName + lastName
  if (user.firstName && user.lastName) {
    return `${user.firstName} ${user.lastName}`;
  }

  if (user.firstName) return user.firstName;
  if (user.lastName) return user.lastName;

  // Fallback to email username
  return user.email.split("@")[0] || "Customer";
}

/**
 * Create guest user context for non-authenticated requests
 */
export function createGuestUserContext(customerInfo: {
  fullName: string;
  email: string;
  phone: string;
}): ContextUser {
  // Safely split full name
  const names = customerInfo.fullName.trim().split(/\s+/);
  const firstName = names[0] || "";
  const lastName = names.length > 1 ? names.slice(1).join(" ") : "";

  return {
    id: `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    email: customerInfo.email.toLowerCase().trim(),
    firstName,
    lastName,
    name: customerInfo.fullName, // Use the provided full name
    phone: customerInfo.phone,
    role: "guest",
  };
}

/**
 * Build complete GraphQL context
 */
export async function buildContext(authHeader: string): Promise<Context> {
  const token = authHeader.replace("Bearer ", "") || undefined;

  try {
    const user = await getUser(authHeader);

    return {
      user: user || undefined,
      token,
    };
  } catch (error) {
    console.error("Error building context:", error);
    return {
      user: undefined,
      token,
    };
  }
}

/**
 * Create a user context from customer info (for non-authenticated requests)
 */
export function createUserContextFromCustomerInfo(customerInfo: {
  fullName: string;
  email: string;
  phone?: string;
}): ContextUser {
  const names = customerInfo.fullName.trim().split(/\s+/);
  const firstName = names[0] || "";
  const lastName = names.length > 1 ? names.slice(1).join(" ") : "";

  return {
    id: `customer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    email: customerInfo.email.toLowerCase().trim(),
    firstName,
    lastName,
    name: customerInfo.fullName,
    phone: customerInfo.phone || "",
    role: "customer",
  };
}
