const mongoose = require('mongoose');

/**
 * Responder Model — Abstract base class from Class Diagram
 * Attributes: responderID, name, contact, type, isVerified
 * Operation: receiveAlert()
 * Hospital and Ambulance are specializations (generalization relationship)
 */
const responderSchema = new mongoose.Schema(
  {
    // Links to User account for login
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: { type: String, required: true, trim: true },
    contact: {
      type: String,
      required: true,
      match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit contact number'],
    },
    responderType: {
      type: String,
      enum: ['hospital', 'ambulance', 'erss', 'police'],
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false, // Admin must approve (from Use-Case: Approve Hospital Registration)
    },
    address: { type: String, trim: true },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },
  },
  {
    timestamps: true,
  }
);

responderSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Responder', responderSchema);
