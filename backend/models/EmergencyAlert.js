const mongoose = require('mongoose');

/**
 * EmergencyAlert Model — mapped from Class Diagram + State Diagram
 * Attributes: alertID (auto _id), timestamp, status, coordinates
 * Operations: captureLocation(), packageData() — in controller
 *
 * State Machine (from State Diagram):
 * Idle → Triggered → Confirming → [Cancelled | Active]
 * Active → Notified → Acknowledged → InProgress → Resolved → Archived
 */

// Valid state transitions (enforces State Diagram)
const VALID_TRANSITIONS = {
  triggered: ['confirming', 'cancelled'],
  confirming: ['active', 'cancelled'],
  cancelled: [], // Terminal state
  active: ['notified'],
  notified: ['acknowledged'],
  acknowledged: ['inprogress'],
  inprogress: ['resolved'],
  resolved: ['archived'],
  archived: [], // Terminal state
};

const notificationLogSchema = new mongoose.Schema({
  recipient: { type: String },       // Hospital name / phone number
  type: { type: String, enum: ['sms', 'push', 'api'] },
  status: { type: String, enum: ['sent', 'failed', 'pending'], default: 'pending' },
  sentAt: { type: Date, default: Date.now },
});

const emergencyAlertSchema = new mongoose.Schema(
  {
    // Association with User (from Class Diagram: User triggers 0..* EmergencyAlerts)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // State field enforcing State Diagram lifecycle
    status: {
      type: String,
      enum: [
        'triggered',
        'confirming',
        'cancelled',
        'active',
        'notified',
        'acknowledged',
        'inprogress',
        'resolved',
        'archived',
      ],
      default: 'triggered',
    },
    // coordinates: from captureLocation() — [longitude, latitude]
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    // Packaged medical snapshot at time of alert (from packageData())
    medicalSnapshot: {
      bloodType: { type: String },
      allergies: { type: [String] },
      chronicConditions: { type: [String] },
      emergencyContacts: { type: [Object] },
    },
    // Nearest hospital found by locationService
    assignedHospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
    },
    // Responder who acknowledged (from Class Diagram: Responder.receiveAlert())
    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Notification dispatch log
    notificationLog: [notificationLogSchema],

    // Timestamps for each state change
    triggeredAt: { type: Date, default: Date.now },
    confirmedAt: { type: Date },
    activatedAt: { type: Date },
    resolvedAt: { type: Date },
    archivedAt: { type: Date },

    // User-provided or auto description
    notes: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

// Geospatial index
emergencyAlertSchema.index({ coordinates: '2dsphere' });

// Method: transition state — enforces State Diagram
emergencyAlertSchema.methods.transitionTo = function (newStatus) {
  const allowed = VALID_TRANSITIONS[this.status];
  if (!allowed || !allowed.includes(newStatus)) {
    throw new Error(
      `Invalid state transition: ${this.status} → ${newStatus}`
    );
  }
  this.status = newStatus;

  // Stamp timestamps on key transitions
  if (newStatus === 'active') this.activatedAt = new Date();
  if (newStatus === 'resolved') this.resolvedAt = new Date();
  if (newStatus === 'archived') this.archivedAt = new Date();
  if (newStatus === 'confirming') this.confirmedAt = new Date();
};

// Static: expose valid transitions map for controllers
emergencyAlertSchema.statics.VALID_TRANSITIONS = VALID_TRANSITIONS;

module.exports = mongoose.model('EmergencyAlert', emergencyAlertSchema);
