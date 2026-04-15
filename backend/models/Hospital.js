const mongoose = require('mongoose');

/**
 * Hospital Model — Specialization of Responder (from Class Diagram)
 * Additional Attributes: availableBeds, isVerified, location
 * Operation: updateBedStatus()
 */
const hospitalSchema = new mongoose.Schema(
  {
    responder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Responder',
      required: true,
    },
    hospitalName: {
      type: String,
      required: [true, 'Hospital name is required'],
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    availableBeds: {
      type: Number,
      required: true,
      min: [0, 'Available beds cannot be negative'],
      default: 0,
    },
    totalBeds: {
      type: Number,
      required: true,
      min: [0, 'Total beds cannot be negative'],
    },
    isVerified: {
      type: Boolean,
      default: false, // Set to true by Admin via Approve Hospital Registration use-case
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Admin user
    },
    verifiedAt: { type: Date },
    specialties: {
      type: [String],
      default: [],
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    address: { type: String, trim: true, required: true },
    contactNumber: { type: String, trim: true, required: true },
    emergencyContactNumber: { type: String, trim: true },
  },
  {
    timestamps: true,
  }
);

hospitalSchema.index({ location: '2dsphere' });

// Instance method: updateBedStatus() — from Class Diagram
hospitalSchema.methods.updateBedStatus = async function (beds) {
  if (beds < 0) throw new Error('Available beds cannot be negative');
  if (beds > this.totalBeds) throw new Error('Available beds cannot exceed total beds');
  this.availableBeds = beds;
  return await this.save();
};

module.exports = mongoose.model('Hospital', hospitalSchema);
