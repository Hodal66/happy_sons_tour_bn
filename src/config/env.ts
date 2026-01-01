// src/config/env.ts
import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// Validate required environment variables
const requiredEnvVars = [
  'MONGODB_URI',
  'JWT_SECRET'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.warn(`⚠️ Warning: ${envVar} is not set in environment variables`);
    
    // Set defaults for development
    if (process.env.NODE_ENV === 'development') {
      switch (envVar) {
        case 'MONGODB_URI':
          process.env.MONGODB_URI = 'mongodb://localhost:27017/travel-services';
          break;
        case 'JWT_SECRET':
          process.env.JWT_SECRET = 'dev-jwt-secret-change-in-production';
          break;
      }
      console.log(`   Default set for ${envVar}: ${process.env[envVar]}`);
    }
  }
}

// Export environment variables with defaults
export const env = {
  // Server
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3300'),
  
  // Database
  MONGODB_URI: process.env.MONGODB_URI!,
  
  // JWT
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  
  // Frontend
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  
  // Feature flags
  USE_MOCK_AUTH: process.env.USE_MOCK_AUTH === 'true',
  ENABLE_EMAIL_NOTIFICATIONS: process.env.ENABLE_EMAIL_NOTIFICATIONS !== 'false'
};

// Log environment summary
console.log('🔧 Environment Configuration:');
console.log(`   NODE_ENV: ${env.NODE_ENV}`);
console.log(`   PORT: ${env.PORT}`);
console.log(`   MONGODB_URI: ${env.MONGODB_URI ? '✓ Set' : '✗ Missing'}`);
console.log(`   JWT_SECRET: ${env.JWT_SECRET ? '✓ Set' : '✗ Missing'}`);
console.log(`   FRONTEND_URL: ${env.FRONTEND_URL}`);