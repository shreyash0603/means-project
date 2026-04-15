const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const { generateToken } = require('../middleware/authMiddleware');
const { sendSuccess, sendError } = require('../utils/responseHelper');

/**
 * Auth Controller — handles Register/Login use-cases
 * From Use-Case Diagram: Register/Login (User + System Admin + Emergency Responder)
 */

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, contact, password, role } = req.body;

    if (!name || !email || !contact || !password) {
      return sendError(res, 400, 'Please provide name, email, contact, and password');
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return sendError(res, 409, 'User with this email already exists');
    }

    // Only allow 'user' role on self-registration; admin/responder assigned separately
    const assignedRole = ['admin', 'responder'].includes(role) ? 'user' : (role || 'user');

    const user = await User.create({
      name,
      email,
      contact,
      passwordHash: password, // Pre-save hook will hash this
      role: assignedRole,
    });

    // Auto-create empty MedicalProfile (composition relationship from Class Diagram)
    const medicalProfile = await MedicalProfile.create({ user: user._id });
    user.medicalProfile = medicalProfile._id;
    await user.save();

    const token = generateToken(user._id);

    return sendSuccess(res, 201, 'Registration successful', {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        contact: user.contact,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return sendError(res, 409, 'Email already in use');
    }
    return sendError(res, 500, 'Server error during registration', error.message);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 400, 'Please provide email and password');
    }

    // Include passwordHash for comparison (select: false in schema)
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user || !(await user.matchPassword(password))) {
      return sendError(res, 401, 'Invalid email or password');
    }

    if (!user.isActive) {
      return sendError(res, 401, 'Account is deactivated. Contact admin.');
    }

    const token = generateToken(user._id);

    return sendSuccess(res, 200, 'Login successful', {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        contact: user.contact,
        role: user.role,
      },
    });
  } catch (error) {
    return sendError(res, 500, 'Server error during login', error.message);
  }
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('medicalProfile');
    return sendSuccess(res, 200, 'User fetched', user);
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

module.exports = { register, login, getMe };
