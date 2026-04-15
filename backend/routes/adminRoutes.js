const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getAllUsers,
  deactivateUser,
  getDashboardStats,
  updateUserRole,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/roleMiddleware');

// All admin routes require authentication + admin role
router.use(protect, adminOnly);

// @route GET  /api/admin/dashboard
router.get('/dashboard', getDashboardStats);

// @route GET  /api/admin/users
router.get('/users', getAllUsers);

// @route PUT  /api/admin/users/:id/deactivate
router.put('/users/:id/deactivate', deactivateUser);

// @route PUT  /api/admin/users/:id/role
router.put(
  '/users/:id/role',
  [body('role').isIn(['user', 'admin', 'responder']).withMessage('Invalid role')],
  updateUserRole
);

module.exports = router;
