// scripts/test-fixes.ts
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.model';

dotenv.config();

async function testFixes() {
  console.log('🧪 Testing fixes...');
  
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log('✅ Connected to database');
    
    // Test User model
    console.log('🧪 Testing User model...');
    
    // Create a test user
    const testUser = new User({
      email: 'test@example.com',
      password: 'hashedpassword', // In real scenario, hash this
      firstName: 'Test',
      lastName: 'User',
      phoneNumber: '+1234567890',
      profileImage: 'https://example.com/avatar.jpg',
      role: 'user'
    });
    
    // Test saving
    await testUser.save();
    console.log('✅ User model test passed');
    
    // Test querying
    const foundUser = await User.findOne({ email: 'test@example.com' });
    if (foundUser) {
      console.log('✅ User query test passed');
      console.log('📋 User data:', {
        id: foundUser._id.toString(),
        email: foundUser.email,
        firstName: foundUser.firstName,
        lastName: foundUser.lastName,
        phoneNumber: foundUser.phoneNumber,
        profileImage: foundUser.profileImage,
        role: foundUser.role
      });
    }
    
    // Clean up
    await User.deleteOne({ email: 'test@example.com' });
    console.log('🧹 Cleaned up test data');
    
    console.log('🎉 All tests passed!');
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testFixes();