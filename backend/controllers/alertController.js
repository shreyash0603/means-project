const EmergencyAlert = require('../models/EmergencyAlert');
const MedicalProfile = require('../models/MedicalProfile');
const AlertLog = require('../models/AlertLog');
const Hospital = require('../models/Hospital');
const { captureGPS, fetchNearestHospital } = require('../services/locationService');
const { dispatchEmergencyAlert } = require('../services/notificationService');
const { sendSuccess, sendError } = require('../utils/responseHelper');

/**
 * Alert Controller — core of the MEANS system
 * Implements full flow from Sequence Diagram:
 * User → triggerAlert → captureGPS → fetchMedicalProfile → packageData
 *      → dispatchNotifications → acknowledgeReceipt
 * Enforces State Machine from State Diagram
 */

// Helper: log alert state change to AlertLog
const logAlertAction = async (alertId, userId, action, prevStatus, newStatus, performedBy, metadata = {}) => {
  try {
    await AlertLog.create({
      alert: alertId,
      user: userId,
      action,
      previousStatus: prevStatus,
      newStatus,
      performedBy,
      metadata,
    });
  } catch (err) {
    console.error('AlertLog write error:', err.message);
  }
};

// @desc    Trigger emergency alert — triggerAlert() from Class Diagram
// @route   POST /api/alerts
// @access  Private (User)
// Sequence: User → MEANS App → captureGPS → sendAlertRequest(GPS+UserID)
//           → fetchMedicalProfile → packageData → dispatchNotifications
const triggerAlert = async (req, res) => {
  try {
    const { longitude, latitude, notes } = req.body;

    if (longitude === undefined || latitude === undefined) {
      return sendError(res, 400, 'GPS coordinates (longitude, latitude) are required');
    }

    // Step 1: captureLocation() — Process 2.1 from DFD Level 2
    const coordinates = captureGPS(parseFloat(longitude), parseFloat(latitude));

    // Step 2: Fetch medical profile — Process 2.2 from DFD Level 2
    const medProfile = await MedicalProfile.findOne({ user: req.user._id });
    const medicalSnapshot = medProfile ? medProfile.getSummary() : {};

    // Step 3: packageData() — Process 2.3 from DFD Level 2
    const alert = await EmergencyAlert.create({
      user: req.user._id,
      status: 'triggered',
      coordinates,
      medicalSnapshot,
      notes: notes || '',
      triggeredAt: new Date(),
    });

    await logAlertAction(alert._id, req.user._id, 'ALERT_TRIGGERED', null, 'triggered', req.user._id);

    // Step 4: Fetch nearest hospital
    let nearestHospital = null;
    try {
      const hospitals = await fetchNearestHospital(
        parseFloat(longitude),
        parseFloat(latitude)
      );
      nearestHospital = hospitals[0];
      if (nearestHospital && nearestHospital._id) {
        alert.assignedHospital = nearestHospital._id;
      }
    } catch (locErr) {
      console.warn('Hospital fetch failed:', locErr.message);
    }

    // Step 5: Activate and dispatch notifications — DFD: Dispatch Notifications
    alert.transitionTo('confirming');
    alert.transitionTo('active');
    alert.transitionTo('notified');

    const notifResults = await dispatchEmergencyAlert(alert, medProfile, nearestHospital);

    // Attach notification log
    alert.notificationLog = notifResults.map((r) => ({
      recipient: r.recipient,
      type: r.type || 'sms',
      status: r.status === 'sent' || r.status === 'sent_dev' || r.status === 'dispatched_dev' ? 'sent' : 'failed',
      sentAt: new Date(),
    }));

    await alert.save();

    await logAlertAction(alert._id, req.user._id, 'ALERT_ACTIVATED', 'triggered', 'notified', req.user._id, {
      hospital: nearestHospital?.hospitalName,
      notifCount: notifResults.length,
    });

    return sendSuccess(res, 201, 'Emergency alert triggered and notifications dispatched', {
      alertId: alert._id,
      status: alert.status,
      coordinates: alert.coordinates.coordinates,
      nearestHospital: nearestHospital
        ? { name: nearestHospital.hospitalName, contact: nearestHospital.contactNumber }
        : null,
      notificationsSent: notifResults.length,
    });
  } catch (error) {
    return sendError(res, 500, 'Failed to trigger alert', error.message);
  }
};

// @desc    Get single alert details
// @route   GET /api/alerts/:id
// @access  Private
const getAlertById = async (req, res) => {
  try {
    const alert = await EmergencyAlert.findById(req.params.id)
      .populate('user', 'name contact email')
      .populate('assignedHospital')
      .populate('acknowledgedBy', 'name role');

    if (!alert) return sendError(res, 404, 'Alert not found');

    // Users can only see their own alerts; admin/responder can see all
    if (
      req.user.role === 'user' &&
      alert.user._id.toString() !== req.user._id.toString()
    ) {
      return sendError(res, 403, 'Not authorized to view this alert');
    }

    return sendSuccess(res, 200, 'Alert fetched', alert);
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

// @desc    Get all alerts (admin) or filtered by user
// @route   GET /api/alerts
// @access  Private (Admin / Responder)
const getAllAlerts = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === 'user') {
      filter.user = req.user._id;
    }
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [alerts, total] = await Promise.all([
      EmergencyAlert.find(filter)
        .populate('user', 'name contact')
        .populate('assignedHospital', 'hospitalName contactNumber')
        .sort({ triggeredAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      EmergencyAlert.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Alerts fetched', {
      alerts,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

// @desc    Update alert status — responder acknowledges or resolves alert
// @route   PUT /api/alerts/:id/status
// @access  Private (Responder / Admin)
// Enforces State Diagram transitions
const updateAlertStatus = async (req, res) => {
  try {
    const { newStatus } = req.body;
    if (!newStatus) return sendError(res, 400, 'newStatus is required');

    const alert = await EmergencyAlert.findById(req.params.id);
    if (!alert) return sendError(res, 404, 'Alert not found');

    const prevStatus = alert.status;

    // transitionTo() enforces State Diagram — throws if invalid
    alert.transitionTo(newStatus);

    // Only verified responders can acknowledge (from Use-Case: Update Emergency Status)
    if (newStatus === 'acknowledged') {
      if (req.user.role !== 'responder' && req.user.role !== 'admin') {
        return sendError(res, 403, 'Only responders can acknowledge alerts');
      }
      alert.acknowledgedBy = req.user._id;
    }

    await alert.save();

    await logAlertAction(
      alert._id,
      alert.user,
      newStatus === 'resolved' ? 'ALERT_RESOLVED' : 'ALERT_ACKNOWLEDGED',
      prevStatus,
      newStatus,
      req.user._id
    );

    // Auto-archive resolved alerts
    if (newStatus === 'resolved') {
      setTimeout(async () => {
        try {
          const freshAlert = await EmergencyAlert.findById(alert._id);
          if (freshAlert && freshAlert.status === 'resolved') {
            freshAlert.transitionTo('archived');
            await freshAlert.save();
            await logAlertAction(freshAlert._id, freshAlert.user, 'ALERT_ARCHIVED', 'resolved', 'archived', req.user._id);
          }
        } catch (e) {
          console.error('Auto-archive failed:', e.message);
        }
      }, 5000); // Archive 5 seconds after resolution
    }

    return sendSuccess(res, 200, `Alert status updated to ${newStatus}`, {
      alertId: alert._id,
      previousStatus: prevStatus,
      currentStatus: alert.status,
    });
  } catch (error) {
    if (error.message.includes('Invalid state transition')) {
      return sendError(res, 400, error.message);
    }
    return sendError(res, 500, 'Server error', error.message);
  }
};

// @desc    Get alert history for a user
// @route   GET /api/alerts/history/:userId
// @access  Private
const getAlertHistory = async (req, res) => {
  try {
    if (req.user.role === 'user' && req.user._id.toString() !== req.params.userId) {
      return sendError(res, 403, 'Not authorized');
    }

    const alerts = await EmergencyAlert.find({ user: req.params.userId })
      .populate('assignedHospital', 'hospitalName address')
      .populate('acknowledgedBy', 'name role')
      .sort({ triggeredAt: -1 });

    return sendSuccess(res, 200, 'Alert history fetched', alerts);
  } catch (error) {
    return sendError(res, 500, 'Server error', error.message);
  }
};

module.exports = { triggerAlert, getAlertById, getAllAlerts, updateAlertStatus, getAlertHistory };
