// src/scripts/seedUsers.ts
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.model';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/travel-services-db';

// Users to seed
const usersToSeed = [
  {
    firstName: 'Admin',
    lastName: 'User',
    email: 'mhthodol@gmail.com',
    password: 'Mhthodol@2024%',
    role: 'admin',
    phoneNumber: '+1234567890',
    isActive: true,
    emailVerified: true,
  },
  {
    firstName: 'Agent',
    lastName: 'User',
    email: 'agent@travelservices.com',
    password: 'agent123456',
    role: 'agent',
    phoneNumber: '+1234567891',
    isActive: true,
    emailVerified: true,
  },
  {
    firstName: 'Regular',
    lastName: 'User',
    email: 'user@travelservices.com',
    password: 'user123456',
    role: 'user',
    phoneNumber: '+1234567892',
    isActive: true,
    emailVerified: true,
  },
];

async function seedUsers() {
  try {
    console.log('🌱 Starting user seeding...');
    console.log('📡 Connecting to MongoDB...');
    console.log(`🔗 Connection string: ${MONGODB_URI}`);

    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB connected successfully');

    // Clear existing users (optional - comment out if you want to keep existing users)
    console.log('🗑️  Clearing existing users...');
    await User.deleteMany({});
    console.log('✅ Existing users cleared');

    // Create users
    console.log('👥 Creating users...');
    
    for (const userData of usersToSeed) {
      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);

      // Create user
      const user = await User.create({
        ...userData,
        password: hashedPassword,
      });

      console.log(`✅ Created ${userData.role} user: ${userData.email}`);
    }

    console.log('');
    console.log('🎉 Seeding completed successfully!');
    console.log('');
    console.log('📋 Created Users:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    
    usersToSeed.forEach((user) => {
      console.log(`👤 ${user.role}:`);
      console.log(`   Email:    ${user.email}`);
      console.log(`   Password: ${user.password}`);
      console.log('');
    });
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log('🚀 You can now login at: http://localhost:5173/admin/login');
    console.log('');

    // Disconnect
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Error seeding users:', error.message);
    console.error('');
    console.error('Troubleshooting:');
    console.error('1. Make sure MongoDB is running');
    console.error('2. Check your MONGODB_URI in .env file');
    console.error('3. Ensure you have proper MongoDB permissions');
    console.error('');
    process.exit(1);
  }
}

// Run the seed function
seedUsers();