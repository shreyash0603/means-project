const { validationResult } = require('express-validator');
const { Hospital } = require('../models/Responder');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');
const { findNearestHospital } = require('../services/locationService');

/**
 * @route   POST /api/hospitals
 * @desc    Register a new hospital in the MEANS system
 * @access  Protected (admin only)
 * Use-Case: "Approve Hospital Registration" — System Admin actor
 */
const registerHospital = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, 400, 'Validation failed', errors.array());
  }

  const {
    name, contact, email, address,
    longitude, latitude,
    availableBeds, totalBeds,
    specializations, emergencyContactNumber, registrationNumber,
  } = req.body;

  try {
    const existing = await Hospital.findOne({ email });
    if (existing) {
      return sendError(res, 409, 'A hospital with this email is already registered.');
    }

    const hospital = await Hospital.create({
      name,
      contact,
      email,
      address,
      type: 'Hospital',
      location: {
        type: 'Point',
        coordinates: [longitude, latitude],
      },
      availableBeds: availableBeds || 0,
      totalBeds: totalBeds || 0,
      specializations: specializations || [],
      emergencyContactNumber: emergencyContactNumber || contact,
      registrationNumber,
      isVerified: false, // Requires admin approval (Use-Case diagram)
      registeredBy: req.user._id,
    });

    return sendSuccess(res, 201, 'Hospital registered. Pending admin approval.', { hospital });
  } catch (error) {
    console.error('RegisterHospital error:', error);
    return sendError(res, 500, 'Server error registering hospital.');
  }
};

/**
 * @route   PUT /api/hospitals/:id/approve
 * @desc    Admin approves a hospital registration
 * @access  Protected (admin only)
 * Use-Case: "Approve Hospital Registration" — System Admin actor
 */
const approveHospital = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) {
      return sendError(res, 404, 'Hospital not found.');
    }

    if (hospital.isVerified) {
      return sendError(res, 400, 'Hospital is already verified.');
    }

    hospital.isVerified = true;
    hospital.registeredBy = req.user._id;
    await hospital.save();

    return sendSuccess(res, 200, 'Hospital approved and verified successfully.', { hospital });
  } catch (error) {
    console.error('ApproveHospital error:', error);
    return sendError(res, 500, 'Server error approving hospital.');
  }
};

/**
 * @route   GET /api/hospitals/nearest
 * @desc    Find the nearest verified hospital to given coordinates
 * @access  Protected (all roles)
 * DFD Level 2: Process 2.2 "Fetch Nearest Hospital"
 * External entity: Google Maps API
 */
const getNearestHospital = async (req, res) => {
  try {
    const { longitude, latitude, radius } = req.query;

    if (!longitude || !latitude) {
      return sendError(res, 400, 'longitude and latitude query parameters are required.');
    }

    const nearestHospital = await findNearestHospital(
      parseFloat(longitude),
      parseFloat(latitude),
      radius ? parseFloat(radius) : 10
    );

    if (!nearestHospital) {
      return sendSuccess(res, 200, 'No verified hospitals found within the search radius.', {
        hospital: null,
        message: 'Please call 108 or 112 directly.',
      });
    }

    return sendSuccess(res, 200, 'Nearest hospital found.', { hospital: nearestHospital });
  } catch (error) {
    console.error('GetNearestHospital error:', error);
    return sendError(res, 500, 'Server error finding nearest hospital.');
  }
};

/**
 * @route   GET /api/hospitals
 * @desc    Get all hospitals (admin) or all verified hospitals (others)
 * @access  Protected
 */
const getAllHospitals = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Admins can see unverified hospitals; others only see verified
    const filter = req.user.role === 'admin' ? {} : { isVerified: true };

    const [hospitals, total] = await Promise.all([
      Hospital.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Hospital.countDocuments(filter),
    ]);

    return sendPaginated(res, 200, 'Hospitals retrieved.', hospitals, {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalHospitals: total,
      perPage: limit,
    });
  } catch (error) {
    console.error('GetAllHospitals error:', error);
    return sendError(res, 500, 'Server error fetching hospitals.');
  }
};

/**
 * @route   PUT /api/hospitals/:id/beds
 * @desc    Update a hospital's available bed count
 * @access  Protected (admin or responder)
 * Class Diagram: Hospital.updateBedStatus() operation
 */
const updateBedStatus = async (req, res) => {
  try {
    const { availableBeds } = req.body;

    if (availableBeds === undefined || availableBeds < 0) {
      return sendError(res, 400, 'availableBeds must be a non-negative number.');
    }

    const hospital = await Hospital.findByIdAndUpdate(
      req.params.id,
      { $set: { availableBeds } },
      { new: true, runValidators: true }
    );

    if (!hospital) {
      return sendError(res, 404, 'Hospital not found.');
    }

    return sendSuccess(res, 200, 'Bed status updated.', {
      hospitalId: hospital._id,
      name: hospital.name,
      availableBeds: hospital.availableBeds,
    });
  } catch (error) {
    console.error('UpdateBedStatus error:', error);
    return sendError(res, 500, 'Server error updating bed status.');
  }
};

module.exports = {
  registerHospital,
  approveHospital,
  getNearestHospital,
  getAllHospitals,
  updateBedStatus,
};
