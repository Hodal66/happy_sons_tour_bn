const nodemailer = require('nodemailer');

async function testGmailConnection() {
  console.log('Testing Gmail connection...\n');
  
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: 'hodalmuheto@gmail.com',
      pass: 'zzlt tjmf diab ltpt'
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  try {
    // Verify connection
    await transporter.verify();
    console.log('✅ Gmail connection verified successfully!\n');
    
    // Send test email
    const info = await transporter.sendMail({
      from: '"Travel Services" <hodalmuheto@gmail.com>',
      to: 'hodalmuheto@gmail.com', // Send to yourself
      subject: 'Gmail Test - Travel Services API',
      text: 'Hello from Travel Services API! If you received this, Gmail is configured correctly.',
      html: '<h1>Travel Services API</h1><p>Gmail configuration is working perfectly!</p>'
    });
    
    console.log('✅ Test email sent successfully!');
    console.log('Message ID:', info.messageId);
    
  } catch (error) {
    console.error('❌ Gmail configuration error:');
    
    if (error.code === 'EAUTH') {
      console.log('\nPossible issues:');
      console.log('1. App Password may be incorrect');
      console.log('2. 2-Step Verification might not be enabled');
      console.log('3. Try generating a new App Password');
      console.log('\nError details:', error.message);
    } else {
      console.log('Error details:', error);
    }
  }
}

testGmailConnection();