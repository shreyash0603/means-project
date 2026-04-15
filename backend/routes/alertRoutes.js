const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  triggerAlert,
  confirmAlert,
  cancelAlert,
  getAlertById,
  getAllAlerts,
  getUserAlertHistory,
  updateAlertStatus,
  getAlertLogs,
} = require('../controllers/alertController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const triggerAlertValidation = [
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('confirmed').optional().isBoolean().withMessage('confirmed must be boolean'),
];

const statusUpdateValidation = [
  body('status')
    .isIn(['Acknowledged', 'InProgress', 'Resolved', 'Archived'])
    .withMessage('Invalid status value'),
  body('note').optional().isString().withMessage('Note must be a string'),
];

// NOTE: Specific routes must come before parameterized routes to avoid conflicts

// @route GET  /api/alerts/history/:userId  — user alert history
router.get('/history/:userId', protect, getUserAlertHistory);

// @route GET  /api/alerts  — all alerts (admin/responder)
router.get('/', protect, authorize('admin', 'responder'), getAllAlerts);

// @route POST /api/alerts  — trigger new alert (user)
router.post('/', protect, authorize('user'), triggerAlertValidation, triggerAlert);

// @route GET  /api/alerts/:id  — single alert
router.get('/:id', protect, getAlertById);

// @route PUT  /api/alerts/:id/confirm  — confirm pending alert
router.put('/:id/confirm', protect, authorize('user'), confirmAlert);

// @route PUT  /api/alerts/:id/cancel  — cancel alert
router.put('/:id/cancel', protect, authorize('user'), cancelAlert);

// @route PUT  /api/alerts/:id/status  — update status (responder/admin)
router.put('/:id/status', protect, authorize('admin', 'responder'), statusUpdateValidation, updateAlertStatus);

// @route GET  /api/alerts/:id/logs  — audit logs for an alert
router.get('/:id/logs', protect, authorize('admin', 'user'), getAlertLogs);

module.exports = router;
