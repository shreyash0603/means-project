const { sendSMS, trackDelivery } = require('../services/notificationService');
const { sendSuccess, sendError } = require('../utils/responseHelper');

/**
 * @route   POST /api/notifications/send
 * @desc    Manually send an SMS notification (admin/responder use)
 * @access  Protected (admin, responder)
 * Class Diagram: NotificationService.sendSMS()
 */
const sendManualNotification = async (req, res) => {
  const { toNumber, message } = req.body;

  if (!toNumber || !message) {
    return sendError(res, 400, 'toNumber and message are required.');
  }

  try {
    const result = await sendSMS(toNumber, message);
    if (result.success) {
      return sendSuccess(res, 200, 'Notification sent successfully.', { sid: result.sid });
    }
    return sendError(res, 500, 'Failed to send notification.', { error: result.error });
  } catch (error) {
    return sendError(res, 500, 'Server error sending notification.');
  }
};

/**
 * @route   GET /api/notifications/track/:sid
 * @desc    Track delivery status of a sent SMS
 * @access  Protected (admin)
 * Class Diagram: NotificationService.trackDelivery()
 */
const trackNotificationDelivery = async (req, res) => {
  try {
    const result = await trackDelivery(req.params.sid);
    if (result.success) {
      return sendSuccess(res, 200, 'Delivery status retrieved.', result);
    }
    return sendError(res, 500, 'Failed to retrieve delivery status.', { error: result.error });
  } catch (error) {
    return sendError(res, 500, 'Server error tracking delivery.');
  }
};

module.exports = { sendManualNotification, trackNotificationDelivery };
