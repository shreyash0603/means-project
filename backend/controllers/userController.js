const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const { sendSuccess, sendError } = require('../utils/responseHelper');

/**
 * User Controller
 * Use-Cases: Manage Profile, Update Medical Information
 * From Class Diagram: User.updateProfile(), MedicalProfile.getSummary()
 */

// @desc    Get user profile by ID
// @route   GET /api/users/:id
// @access  Private
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('medicalProfile');
    if (!user) return sendError(res, 404, 'User not found');

    // Users can only view their own profile; admins can view any
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return sendError(res, 403, 'Not authorized to view this profile');
    }

    return sendSuccess(res, 200, 'User fetched', user);
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

// @desc    Update user profile — updateProfile() from Class Diagram
// @route   PUT /api/users/:id
// @access  Private
const updateProfile = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return sendError(res, 403, 'Not authorized to update this profile');
    }

    const allowedFields = ['name', 'contact', 'gpsLocation'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!user) return sendError(res, 404, 'User not found');
    return sendSuccess(res, 200, 'Profile updated successfully', user);
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

// @desc    Update medical information — from Use-Case: Update Medical Information
// @route   PUT /api/users/:id/medical
// @access  Private
const updateMedicalInfo = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return sendError(res, 403, 'Not authorized');
    }

    const { bloodType, allergies, chronicConditions, currentMedications, emergencyContacts } = req.body;

    const updatedProfile = await MedicalProfile.findOneAndUpdate(
      { user: req.params.id },
      { bloodType, allergies, chronicConditions, currentMedications, emergencyContacts },
      { new: true, runValidators: true, upsert: true }
    );

    return sendSuccess(res, 200, 'Medical information updated', updatedProfile);
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

// @desc    Get medical profile summary — getSummary() from Class Diagram
// @route   GET /api/users/:id/medical
// @access  Private
const getMedicalSummary = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return sendError(res, 403, 'Not authorized');
    }

    const profile = await MedicalProfile.findOne({ user: req.params.id });
    if (!profile) return sendError(res, 404, 'Medical profile not found');

    return sendSuccess(res, 200, 'Medical summary fetched', profile.getSummary());
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

module.exports = { getUserById, updateProfile, updateMedicalInfo, getMedicalSummary };
