# Email Configuration Guide

This document explains how to configure email functionality for the Travel Services platform.

## Environment Variables

Add the following variables to your `.env` file:

### Required for Production
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM="Travel Services" <your-email@gmail.com>
ADMIN_EMAILS=admin1@example.com,admin2@example.com
```

### Optional
```env
ENABLE_EMAIL_NOTIFICATIONS=true  # Set to 'false' to disable emails
FRONTEND_URL=http://localhost:3000  # Used in email links
```

## Gmail Setup

### Step 1: Enable 2-Step Verification
1. Go to your Google Account settings
2. Navigate to Security
3. Enable 2-Step Verification

### Step 2: Generate App Password
1. Go to Google Account → Security
2. Under "2-Step Verification", click "App passwords"
3. Select "Mail" and "Other (Custom name)"
4. Enter "Travel Services" as the name
5. Click "Generate"
6. Copy the 16-character password (spaces are ignored)
7. Use this password as `EMAIL_PASS` in your `.env` file

### Step 3: Configure Environment Variables
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx  # Your app password
EMAIL_FROM="Travel Services" <your-email@gmail.com>
ADMIN_EMAILS=admin@example.com
```

## Testing Email

Run the test script to verify email configuration:

```bash
npm run test:email
```

This will send test emails to verify:
1. Basic email sending
2. Confirmation email template
3. Request notification template
4. Status update template

## Email Templates

Email templates are located in `templates/email/`:
- `request-confirmation.html` - Sent to users when they submit a request
- `request-notification.html` - Sent to admins when a new request is created
- `status-update.html` - Sent to users when request status changes

Templates use Handlebars syntax for dynamic content.

## Development Mode

In development mode, if email credentials are not configured, emails will be simulated and logged to the console instead of being sent.

## Troubleshooting

### "EAUTH" Error
- Verify your app password is correct
- Make sure 2-Step Verification is enabled
- Try generating a new app password

### "Connection timeout"
- Check your firewall settings
- Verify EMAIL_HOST and EMAIL_PORT are correct
- For Gmail, use port 587 with secure: false

### Emails not sending
- Check console logs for error messages
- Verify ENABLE_EMAIL_NOTIFICATIONS is not set to 'false'
- In development, check console for simulated email output

## Email Service Architecture

- **EmailService** (`src/services/email/EmailService.ts`) - Core email sending service
- **NotificationService** (`src/services/email/NotificationService.ts`) - Handles business logic for notifications
- **EmailTemplate** (`src/services/email/EmailTemplate.ts`) - Template rendering with Handlebars
- **emailNotification.middleware** (`src/middleware/emailNotification.middleware.ts`) - Middleware for sending notifications

## Features

- ✅ Gmail SMTP support
- ✅ HTML email templates
- ✅ Handlebars template engine
- ✅ Development mode simulation
- ✅ Admin notifications
- ✅ User confirmations
- ✅ Status update notifications
- ✅ Error handling and logging

