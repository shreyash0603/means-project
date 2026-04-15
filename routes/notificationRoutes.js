const express = require('express');
const router = express.Router();
const { sendManualNotification, trackNotificationDelivery } = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// @route POST /api/notifications/send
router.post('/send', protect, authorize('admin', 'responder'), sendManualNotification);

// @route GET  /api/notifications/track/:sid
router.get('/track/:sid', protect, authorize('admin'), trackNotificationDelivery);

module.exports = router;
