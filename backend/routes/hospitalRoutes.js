const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  registerHospital,
  approveHospital,
  getNearestHospital,
  getAllHospitals,
  updateBedStatus,
} = require('../controllers/hospitalController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const registerHospitalValidation = [
  body('name').trim().notEmpty().withMessage('Hospital name is required'),
  body('contact').matches(/^[0-9]{10,15}$/).withMessage('Valid contact number required'),
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('address').trim().notEmpty().withMessage('Address is required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  body('availableBeds').optional().isInt({ min: 0 }).withMessage('Available beds must be non-negative'),
  body('totalBeds').optional().isInt({ min: 0 }).withMessage('Total beds must be non-negative'),
];

// @route GET  /api/hospitals/nearest  — find nearest hospital (must be before /:id)
router.get('/nearest', protect, getNearestHospital);

// @route GET  /api/hospitals  — list all hospitals
router.get('/', protect, getAllHospitals);

// @route POST /api/hospitals  — register hospital (admin)
router.post('/', protect, authorize('admin'), registerHospitalValidation, registerHospital);

// @route PUT  /api/hospitals/:id/approve  — admin approves hospital
router.put('/:id/approve', protect, authorize('admin'), approveHospital);

// @route PUT  /api/hospitals/:id/beds  — update bed count (admin/responder)
router.put('/:id/beds', protect, authorize('admin', 'responder'), updateBedStatus);

module.exports = router;
