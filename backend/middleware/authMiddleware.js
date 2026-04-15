const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendError } = require('../utils/responseHelper');

/**
 * Middleware: Protect routes — verify JWT token
 * Used across all protected routes (from Use-Case: Register/Login)
 */
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return sendError(res, 401, 'Not authorized, no token provided');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Attach user to request (exclude passwordHash)
    req.user = await User.findById(decoded.id).select('-passwordHash');

    if (!req.user) {
      return sendError(res, 401, 'Not authorized, user not found');
    }
    if (!req.user.isActive) {
      return sendError(res, 401, 'Account is deactivated');
    }

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Session expired, please login again');
    }
    return sendError(res, 401, 'Not authorized, invalid token');
  }
};

/**
 * Generate JWT token
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

module.exports = { protect, generateToken };
