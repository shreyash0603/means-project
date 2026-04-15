const mongoose = require('mongoose');

/**
 * MedicalProfile Model — mapped from Class Diagram
 * Attributes: bloodType, allergies, chronicConditions, emergencyContacts
 * Operation: getSummary() — implemented as a virtual/method
 * Relationship: Composition with User (lifecycle depends on User)
 */
const emergencyContactSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  contact: {
    type: String,
    required: true,
    match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit contact number'],
  },
  relationship: { type: String, trim: true },
});

const medicalProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // One profile per user (composition)
    },
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
      default: 'Unknown',
    },
    allergies: {
      type: [String],
      default: [],
    },
    chronicConditions: {
      type: [String],
      default: [],
    },
    currentMedications: {
      type: [String],
      default: [],
    },
    emergencyContacts: {
      type: [emergencyContactSchema],
      validate: {
        validator: function (contacts) {
          return contacts.length <= 5; // Max 5 emergency contacts
        },
        message: 'Cannot have more than 5 emergency contacts',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Instance method: getSummary() — from Class Diagram
medicalProfileSchema.methods.getSummary = function () {
  return {
    bloodType: this.bloodType,
    allergies: this.allergies,
    chronicConditions: this.chronicConditions,
    emergencyContacts: this.emergencyContacts.map((c) => ({
      name: c.name,
      contact: c.contact,
    })),
  };
};

module.exports = mongoose.model('MedicalProfile', medicalProfileSchema);
