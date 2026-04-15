const User = require('../models/User');
const EmergencyAlert = require('../models/EmergencyAlert');
const { Responder } = require('../models/Responder');
const AlertLog = require('../models/AlertLog');
const { sendSuccess, sendError, sendPaginated } = require('../utils/responseHelper');

/**
 * @route   GET /api/admin/users
 * @desc    Get all registered users with pagination
 * @access  Protected (admin only)
 * Use-Case: System Admin actor — system management
 */
const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const roleFilter = req.query.role ? { role: req.query.role } : {};

    const [users, total] = await Promise.all([
      User.find(roleFilter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(roleFilter),
    ]);

    return sendPaginated(res, 200, 'Users retrieved.', users, {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalUsers: total,
      perPage: limit,
    });
  } catch (error) {
    console.error('GetAllUsers error:', error);
    return sendError(res, 500, 'Server error fetching users.');
  }
};

/**
 * @route   PUT /api/admin/users/:id/deactivate
 * @desc    Deactivate a user account
 * @access  Protected (admin only)
 */
const deactivateUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: false } },
      { new: true }
    );
    if (!user) return sendError(res, 404, 'User not found.');
    return sendSuccess(res, 200, 'User deactivated.', { userId: user._id, isActive: user.isActive });
  } catch (error) {
    return sendError(res, 500, 'Server error deactivating user.');
  }
};

/**
 * @route   GET /api/admin/dashboard
 * @desc    Get system statistics for the admin dashboard
 * @access  Protected (admin only)
 */
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers, totalAlerts, activeAlerts,
      totalResponders, resolvedAlerts,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      EmergencyAlert.countDocuments(),
      EmergencyAlert.countDocuments({ status: { $in: ['Active', 'Notified', 'Acknowledged', 'InProgress'] } }),
      Responder.countDocuments({ isVerified: true }),
      EmergencyAlert.countDocuments({ status: 'Resolved' }),
    ]);

    // Recent alerts (last 10)
    const recentAlerts = await EmergencyAlert.find()
      .populate('user', 'name contact')
      .sort({ createdAt: -1 })
      .limit(10);

    return sendSuccess(res, 200, 'Dashboard stats retrieved.', {
      stats: {
        totalUsers,
        totalAlerts,
        activeAlerts,
        totalResponders,
        resolvedAlerts,
        resolutionRate: totalAlerts > 0
          ? ((resolvedAlerts / totalAlerts) * 100).toFixed(1)
          : '0.0',
      },
      recentAlerts,
    });
  } catch (error) {
    console.error('GetDashboardStats error:', error);
    return sendError(res, 500, 'Server error fetching dashboard stats.');
  }
};

/**
 * @route   PUT /api/admin/users/:id/role
 * @desc    Change a user's role
 * @access  Protected (admin only)
 */
const updateUserRole = async (req, res) => {
  const { role } = req.body;
  const validRoles = ['user', 'admin', 'responder'];

  if (!validRoles.includes(role)) {
    return sendError(res, 400, `Invalid role. Must be one of: ${validRoles.join(', ')}`);
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { role } },
      { new: true }
    );
    if (!user) return sendError(res, 404, 'User not found.');
    return sendSuccess(res, 200, 'User role updated.', { userId: user._id, role: user.role });
  } catch (error) {
    return sendError(res, 500, 'Server error updating user role.');
  }
};

module.exports = { getAllUsers, deactivateUser, getDashboardStats, updateUserRole };
