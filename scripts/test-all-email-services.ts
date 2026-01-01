// Test email functionality for all services
import '../src/config/env';
import { emailService } from '../src/services/email/EmailService';
import { notificationService } from '../src/services/email/NotificationService';

async function testAllServices() {
  console.log('📧 Testing email functionality for all services...\n');
  console.log('='.repeat(60));

  const testEmail = process.env.EMAIL_USER || 'test@example.com';
  const testUserName = 'Test User';

  // Test data for each service type
  const testData = {
    car: {
      type: 'Car Rental',
      carName: 'Toyota Camry 2024',
      requestNumber: 'CR-TEST-001',
      pickupDate: '2024-12-25',
      dropoffDate: '2024-12-30',
      totalPrice: '$500.00',
    },
    hotel: {
      type: 'Hotel Booking',
      hotelName: 'Grand Hotel',
      requestNumber: 'HR-TEST-001',
      checkInDate: '2024-12-25',
      checkOutDate: '2024-12-30',
      totalPrice: '$750.00',
    },
    tour: {
      type: 'Tour Package',
      tourTitle: 'City Sightseeing Tour',
      requestNumber: 'TR-TEST-001',
      tourDate: '2024-12-25',
      totalPrice: '$200.00',
    },
    transfer: {
      type: 'Transfer Service',
      transferType: 'Airport Transfer',
      requestNumber: 'TF-TEST-001',
      pickupLocation: 'Airport',
      dropoffLocation: 'Hotel',
      totalPrice: '$100.00',
    },
    property: {
      type: 'Property Booking',
      propertyTitle: 'Luxury Apartment',
      requestNumber: 'PR-TEST-001',
      propertyType: 'Apartment',
      totalPrice: '$1,200.00',
    },
  };

  const services = ['car', 'hotel', 'tour', 'transfer', 'property'] as const;

  for (const service of services) {
    console.log(`\n🧪 Testing ${service.toUpperCase()} service emails...`);
    console.log('-'.repeat(60));

    const data = testData[service];
    const requestId = `test-${service}-${Date.now()}`;

    try {
      // Test 1: Confirmation email
      console.log(`\n1️⃣ Testing confirmation email for ${service}...`);
      const confirmationResult = await emailService.sendConfirmation(testEmail, {
        userName: testUserName,
        type: data.type,
        requestId,
        requestNumber: data.requestNumber,
        status: 'Received',
        submittedAt: new Date().toLocaleString(),
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        ...data,
      });
      console.log(`   ${confirmationResult ? '✅ Success' : '❌ Failed'}`);

      // Test 2: Request notification (admin)
      console.log(`\n2️⃣ Testing admin notification for ${service}...`);
      const notificationResult = await emailService.sendRequestNotification(testEmail, {
        type: data.type,
        userName: testUserName,
        userEmail: testEmail,
        requestId,
        requestNumber: data.requestNumber,
        submittedAt: new Date().toLocaleString(),
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        notes: `Test notification for ${service} service`,
        ...data,
      });
      console.log(`   ${notificationResult ? '✅ Success' : '❌ Failed'}`);

      // Test 3: Status update
      console.log(`\n3️⃣ Testing status update for ${service}...`);
      const statusResult = await emailService.sendStatusUpdate(testEmail, {
        userName: testUserName,
        type: data.type,
        requestId,
        oldStatus: 'Pending',
        newStatus: 'Approved',
        submittedAt: new Date().toLocaleString(),
        frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
        notes: `Status updated for ${service} request`,
      });
      console.log(`   ${statusResult ? '✅ Success' : '❌ Failed'}`);

      // Test 4: Full notification service
      console.log(`\n4️⃣ Testing full notification service for ${service}...`);
      await notificationService.sendRequestNotifications({
        type: 'request_created',
        userEmail: testEmail,
        userName: testUserName,
        requestId,
        requestType: service,
        details: {
          requestNumber: data.requestNumber,
          ...data,
        },
      });
      console.log(`   ✅ Notification service called successfully`);

    } catch (error: any) {
      console.error(`   ❌ Error testing ${service}:`, error.message);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📧 Email testing complete for all services!');
  console.log('='.repeat(60));
  process.exit(0);
}

testAllServices().catch((error) => {
  console.error('❌ Email test failed:', error);
  process.exit(1);
});

