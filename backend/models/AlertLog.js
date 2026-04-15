const mongoose = require('mongoose');

/**
 * AlertLog Model — from DFD (Alert Logs data store) + State Diagram (Archived state)
 * Stores immutable audit trail of all alert state transitions
 * Stored per Indian IT compliance rules (from State Diagram notes)
 */
const alertLogSchema = new mongoose.Schema(
  {
    alert: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmergencyAlert',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'ALERT_TRIGGERED',
        'ALERT_CONFIRMED',
        'ALERT_CANCELLED',
        'ALERT_ACTIVATED',
        'NOTIFICATION_SENT',
        'ALERT_ACKNOWLEDGED',
        'RESPONSE_STARTED',
        'ALERT_RESOLVED',
        'ALERT_ARCHIVED',
        'PROFILE_UPDATED',
        'GPS_CAPTURED',
      ],
    },
    previousStatus: { type: String },
    newStatus: { type: String },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed, // Flexible field for extra context
      default: {},
    },
    ipAddress: { type: String },
    timestamp: {
      type: Date,
      default: Date.now,
      immutable: true, // Logs cannot be modified
    },
  },
  {
    timestamps: false, // Using custom timestamp field
  }
);

// Compound index for fast lookup by alert and time
alertLogSchema.index({ alert: 1, timestamp: -1 });
alertLogSchema.index({ user: 1, timestamp: -1 });

module.exports = mongoose.model('AlertLog', alertLogSchema);
