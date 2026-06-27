const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
require('dotenv').config();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Configure Nodemailer Transporter
// By default, it will use Gmail service. The user needs to configure these variables in .env.
const mailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // Your Gmail address (e.g. suryachintala222@gmail.com)
    pass: process.env.EMAIL_PASS  // Your Gmail App Password (NOT your regular password)
  }
});

// Configure Twilio client (optional, will skip gracefully if credentials are not provided)
let twilioClient = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  try {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    console.log('Twilio client successfully initialized.');
  } catch (error) {
    console.error('Failed to initialize Twilio client:', error.message);
  }
} else {
  console.log('Twilio credentials not found in env. SMS notifications will be bypassed (logged only).');
}

// Recipient configurations
const TARGET_EMAIL = process.env.TARGET_EMAIL || 'suryachintala222@gmail.com';
const TARGET_PHONE = process.env.TARGET_PHONE; // Your phone number to receive SMS notifications (e.g. +91XXXXXXXXXX)

// Helper function to send email notifications
async function sendNotificationEmail(subject, contentHtml) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('[EMAIL BYPASS] Email credentials not configured. Here is the email content:');
    console.log(`Subject: ${subject}`);
    console.log(`Content:\n${contentHtml}`);
    return { success: false, reason: 'Credentials not configured' };
  }

  const mailOptions = {
    from: `"Vijayabheri Realtors Alerts" <${process.env.EMAIL_USER}>`,
    to: TARGET_EMAIL,
    subject: subject,
    html: contentHtml
  };

  try {
    const info = await mailTransporter.sendMail(mailOptions);
    console.log('Notification email sent successfully:', info.messageId);
    return { success: true };
  } catch (error) {
    console.error('Error sending notification email:', error);
    return { success: false, error: error.message };
  }
}

// Helper function to send SMS notifications
async function sendNotificationSMS(messageText) {
  if (!twilioClient || !process.env.TWILIO_PHONE_NUMBER || !TARGET_PHONE) {
    console.warn('[SMS BYPASS] Twilio or target phone number not configured. Here is the SMS message:');
    console.log(messageText);
    return { success: false, reason: 'Twilio not configured or target phone number missing' };
  }

  try {
    const message = await twilioClient.messages.create({
      body: messageText,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: TARGET_PHONE
    });
    console.log('Notification SMS sent successfully. Message SID:', message.sid);
    return { success: true };
  } catch (error) {
    console.error('Error sending notification SMS:', error);
    return { success: false, error: error.message };
  }
}

// Endpoint 1: Contact Us Form Submission
app.post('/api/contact', async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ success: false, error: 'Name and Phone number are required fields.' });
  }

  console.log(`[Contact Submission] Name: ${name}, Phone: ${phone}, Email: ${email}`);

  // Create Email Content
  const emailHtml = `
    <h2>New Contact Inquiry - Vijayabheri Realtors</h2>
    <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; max-width: 600px; font-family: sans-serif;">
      <tr style="background-color: #f2f2f2;">
        <th align="left">Field</th>
        <th align="left">Details</th>
      </tr>
      <tr>
        <td><strong>Name</strong></td>
        <td>${name}</td>
      </tr>
      <tr>
        <td><strong>Phone Number</strong></td>
        <td><a href="tel:${phone}">${phone}</a></td>
      </tr>
      <tr>
        <td><strong>Email Address</strong></td>
        <td>${email || 'Not Provided'}</td>
      </tr>
      <tr>
        <td><strong>Subject</strong></td>
        <td>${subject || 'General Inquiry'}</td>
      </tr>
      <tr>
        <td><strong>Message</strong></td>
        <td>${message || 'No message provided.'}</td>
      </tr>
      <tr>
        <td><strong>Submitted At</strong></td>
        <td>${new Date().toLocaleString()}</td>
      </tr>
    </table>
  `;

  // Create SMS Content
  const smsText = `Vijayabheri Inquiry!\nName: ${name}\nPhone: ${phone}\nEmail: ${email || 'None'}\nSubj: ${subject || 'General'}\nMsg: ${message || 'None'}`;

  // Trigger Notifications (asynchronously, so client response is quick)
  const emailRes = await sendNotificationEmail(`New Inquiry from ${name}`, emailHtml);
  const smsRes = await sendNotificationSMS(smsText);

  res.json({
    success: true,
    message: 'Your inquiry has been successfully received. Our team will get back to you shortly.',
    notifications: {
      emailSent: emailRes.success,
      smsSent: smsRes.success
    }
  });
});

// Endpoint 2: Booking Form Submission
app.post('/api/book', async (req, res) => {
  const { name, phone, email, project, visitDate, message } = req.body;

  if (!name || !phone || !project || !visitDate) {
    return res.status(400).json({ success: false, error: 'Name, Phone, Project, and Visit Date are required.' });
  }

  console.log(`[Booking Submission] Name: ${name}, Phone: ${phone}, Project: ${project}, Date: ${visitDate}`);

  // Create Email Content
  const emailHtml = `
    <h2>New Site Visit Booking - Vijayabheri Realtors</h2>
    <table border="1" cellpadding="8" style="border-collapse: collapse; width: 100%; max-width: 600px; font-family: sans-serif;">
      <tr style="background-color: #d4af37; color: white;">
        <th align="left" colspan="2">Booking Details</th>
      </tr>
      <tr>
        <td style="width: 30%;"><strong>Customer Name</strong></td>
        <td>${name}</td>
      </tr>
      <tr>
        <td><strong>Phone Number</strong></td>
        <td><a href="tel:${phone}">${phone}</a></td>
      </tr>
      <tr>
        <td><strong>Email Address</strong></td>
        <td>${email || 'Not Provided'}</td>
      </tr>
      <tr>
        <td><strong>Project Selected</strong></td>
        <td><strong style="color: #c5a059;">${project}</strong></td>
      </tr>
      <tr>
        <td><strong>Scheduled Visit Date</strong></td>
        <td>${visitDate}</td>
      </tr>
      <tr>
        <td><strong>Additional Notes</strong></td>
        <td>${message || 'No additional notes.'}</td>
      </tr>
      <tr>
        <td><strong>Booking Submitted</strong></td>
        <td>${new Date().toLocaleString()}</td>
      </tr>
    </table>
  `;

  // Create SMS Content
  const smsText = `Vijayabheri Booking!\nName: ${name}\nPhone: ${phone}\nProject: ${project}\nDate: ${visitDate}\nNotes: ${message || 'None'}`;

  // Trigger Notifications
  const emailRes = await sendNotificationEmail(`New Site Visit Booking: ${project} - ${name}`, emailHtml);
  const smsRes = await sendNotificationSMS(smsText);

  res.json({
    success: true,
    message: 'Your site visit has been scheduled! We will contact you shortly to confirm details.',
    notifications: {
      emailSent: emailRes.success,
      smsSent: smsRes.success
    }
  });
});

// For any other route, send static public/index.html (fallback)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`Vijayabheri Realtors Server Running on Port ${PORT}`);
  console.log(`URL: http://localhost:${PORT}`);
  console.log(`Target Email Alerts: ${TARGET_EMAIL}`);
  console.log(`===============================================`);
});
