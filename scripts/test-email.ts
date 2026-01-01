// Test email functionality
import '../src/config/env';
import { emailService } from '../src/services/email/EmailService';

async function testEmail() {
  console.log('📧 Testing email functionality...\n');

  // Test 1: Send a simple test email
  console.log('Test 1: Sending simple test email...');
  const testResult1 = await emailService.sendEmail({
    to: process.env.EMAIL_USER || 'test@example.com',
    subject: 'Test Email - Travel Services',
    html: `
      <h1>Test Email</h1>
      <p>This is a test email from Travel Services platform.</p>
      <p>If you received this, email is working correctly!</p>
    `,
  });
  console.log(`Result: ${testResult1 ? '✅ Success' : '❌ Failed'}\n`);

  // Test 2: Send confirmation email using template
  console.log('Test 2: Sending confirmation email with template...');
  const testResult2 = await emailService.sendConfirmation(
    process.env.EMAIL_USER || 'test@example.com',
    {
      userName: 'Test User',
      type: 'Car Rental',
      requestId: 'test-123',
      requestNumber: 'REQ-001',
      status: 'Received',
      submittedAt: new Date().toLocaleString(),
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    }
  );
  console.log(`Result: ${testResult2 ? '✅ Success' : '❌ Failed'}\n`);

  // Test 3: Send request notification using template
  console.log('Test 3: Sending request notification with template...');
  const testResult3 = await emailService.sendRequestNotification(
    process.env.EMAIL_USER || 'test@example.com',
    {
      type: 'Car Rental',
      userName: 'Test Customer',
      userEmail: 'customer@example.com',
      requestId: 'test-123',
      requestNumber: 'REQ-001',
      submittedAt: new Date().toLocaleString(),
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
      notes: 'This is a test notification',
    }
  );
  console.log(`Result: ${testResult3 ? '✅ Success' : '❌ Failed'}\n`);

  // Test 4: Send status update using template
  console.log('Test 4: Sending status update with template...');
  const testResult4 = await emailService.sendStatusUpdate(
    process.env.EMAIL_USER || 'test@example.com',
    {
      userName: 'Test User',
      type: 'Car Rental',
      requestId: 'test-123',
      oldStatus: 'Pending',
      newStatus: 'Approved',
      submittedAt: new Date().toLocaleString(),
      frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
      notes: 'Your request has been approved!',
    }
  );
  console.log(`Result: ${testResult4 ? '✅ Success' : '❌ Failed'}\n`);

  console.log('📧 Email testing complete!');
  process.exit(0);
}

testEmail().catch((error) => {
  console.error('❌ Email test failed:', error);
  process.exit(1);
});

