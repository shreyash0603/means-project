const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Model — directly mapped from Class Diagram
 * Attributes: userID (auto _id), name, contact, gpsLocation, role, passwordHash
 * Operations: triggerAlert(), updateProfile() — implemented in controllers
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    contact: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      match: [/^[0-9]{10}$/, 'Please enter a valid 10-digit contact number'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false, // Never return passwordHash in queries by default
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'responder'],
      default: 'user',
    },
    gpsLocation: {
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
    isActive: {
      type: Boolean,
      default: true,
    },
    // Reference to MedicalProfile (composition relationship from Class Diagram)
    medicalProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MedicalProfile',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Index for geospatial queries
userSchema.index({ gpsLocation: '2dsphere' });

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('passwordHash')) return next();
  const salt = await bcrypt.genSalt(12);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

// Instance method: Compare entered password with hashed password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.passwordHash);
};

// Virtual: full profile URL
userSchema.virtual('profileUrl').get(function () {
  return `/api/users/${this._id}`;
});

module.exports = mongoose.model('User', userSchema);
