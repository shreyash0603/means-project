const axios = require('axios');

/**
 * NotificationService — directly mapped from Class Diagram
 * Methods: sendSMS(), pushNotify(), trackDelivery()
 * Dispatches to: SMS Gateway (Twilio), 108 Ambulance, 112 ERSS, Hospital
 * Per DFD: Notification Request → SMS Gateway
 */

let twilioClient = null;

const getTwilioClient = () => {
  if (!twilioClient) {
    try {
      const twilio = require('twilio');
      twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );
    } catch (err) {
      console.warn('Twilio not configured. SMS will be logged only.');
    }
  }
  return twilioClient;
};

/**
 * sendSMS() — from Class Diagram NotificationService
 * Sends SMS to a phone number with a message
 */
const sendSMS = async (to, message) => {
  const client = getTwilioClient();
  const logEntry = {
    to,
    message,
    timestamp: new Date().toISOString(),
    status: 'pending',
  };

  try {
    if (client && process.env.TWILIO_ACCOUNT_SID !== 'your_twilio_account_sid') {
      const result = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: `+91${to}`, // Indian numbers
      });
      logEntry.status = 'sent';
      logEntry.sid = result.sid;
      console.log(`SMS sent to ${to}: ${result.sid}`);
    } else {
      // Development mode: log only
      console.log(`[DEV SMS] To: ${to} | Message: ${message}`);
      logEntry.status = 'sent_dev';
    }
  } catch (error) {
    console.error(`SMS failed to ${to}: ${error.message}`);
    logEntry.status = 'failed';
    logEntry.error = error.message;
  }

  return logEntry;
};

/**
 * pushNotify() — from Class Diagram NotificationService
 * Sends push notification (stub — integrate FCM in production)
 */
const pushNotify = async (userId, title, body, data = {}) => {
  // In production: integrate Firebase Cloud Messaging
  console.log(`[PUSH] UserID: ${userId} | Title: ${title} | Body: ${body}`);
  return { status: 'sent', userId, title, body };
};

/**
 * dispatchEmergencyAlert() — orchestrates all notifications
 * Called from alertController after alert is activated
 * Mirrors Sequence Diagram: AlertGenerationLogic → NotificationGateway → Dispatch
 */
const dispatchEmergencyAlert = async (alert, medicalProfile, hospital) => {
  const results = [];
  const userContact = alert.medicalSnapshot?.emergencyContacts || [];

  // Build the emergency SMS message
  const lat = alert.coordinates.coordinates[1];
  const lng = alert.coordinates.coordinates[0];
  const locationLink = `https://maps.google.com/?q=${lat},${lng}`;

  const emergencyMessage = `MEANS ALERT: Medical emergency reported. Patient location: ${locationLink}. Blood Type: ${alert.medicalSnapshot?.bloodType || 'Unknown'}. Conditions: ${(alert.medicalSnapshot?.chronicConditions || []).join(', ') || 'None'}. Alert ID: ${alert._id}`;

  // 1. Notify nearest hospital
  if (hospital && hospital.contactNumber) {
    const smsResult = await sendSMS(hospital.contactNumber, emergencyMessage);
    results.push({ recipient: hospital.hospitalName, type: 'sms', ...smsResult });
  }

  // 2. Notify emergency contacts (from MedicalProfile)
  for (const contact of userContact) {
    if (contact.contact) {
      const contactMsg = `MEANS ALERT: ${contact.name}, your emergency contact has triggered a medical alert. Location: ${locationLink}. Alert ID: ${alert._id}`;
      const smsResult = await sendSMS(contact.contact, contactMsg);
      results.push({ recipient: contact.name, type: 'sms', ...smsResult });
    }
  }

  // 3. Log 108 / 112 dispatch (in production, integrate with ERSS API)
  console.log(`[108 AMBULANCE] Emergency dispatched. Alert: ${alert._id} | Location: ${locationLink}`);
  console.log(`[112 ERSS] Emergency reported. Alert: ${alert._id} | Location: ${locationLink}`);

  results.push({ recipient: '108 Ambulance', type: 'api', status: 'dispatched_dev' });
  results.push({ recipient: '112 ERSS', type: 'api', status: 'dispatched_dev' });

  return results;
};

/**
 * trackDelivery() — from Class Diagram NotificationService
 * Returns current delivery status from logs
 */
const trackDelivery = async (alertId) => {
  const EmergencyAlert = require('../models/EmergencyAlert');
  const alert = await EmergencyAlert.findById(alertId).select('notificationLog');
  if (!alert) return null;
  return alert.notificationLog;
};

module.exports = { sendSMS, pushNotify, dispatchEmergencyAlert, trackDelivery };
