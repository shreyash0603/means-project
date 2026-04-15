const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getUserById,
  updateUser,
  getMedicalProfile,
  updateMedicalProfile,
  updateUserLocation,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const updateUserValidation = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('contact').optional().matches(/^[0-9]{10}$/).withMessage('Contact must be a 10-digit number'),
];

const medicalProfileValidation = [
  body('bloodType').optional().isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'])
    .withMessage('Invalid blood type'),
  body('allergies').optional().isArray().withMessage('Allergies must be an array'),
  body('chronicConditions').optional().isArray().withMessage('Chronic conditions must be an array'),
  body('currentMedications').optional().isArray().withMessage('Medications must be an array'),
  body('emergencyContacts').optional().isArray({ max: 5 }).withMessage('Max 5 emergency contacts'),
  body('emergencyContacts.*.name').optional().notEmpty().withMessage('Contact name required'),
  body('emergencyContacts.*.contact').optional().matches(/^[0-9]{10}$/).withMessage('Contact must be 10 digits'),
  body('emergencyContacts.*.relationship').optional().notEmpty().withMessage('Relationship required'),
  body('additionalNotes').optional().isLength({ max: 500 }).withMessage('Notes max 500 characters'),
];

// @route GET  /api/users/:id
router.get('/:id', protect, getUserById);

// @route PUT  /api/users/:id
router.put('/:id', protect, updateUserValidation, updateUser);

// @route GET  /api/users/:id/medical
router.get('/:id/medical', protect, getMedicalProfile);

// @route PUT  /api/users/:id/medical
router.put('/:id/medical', protect, medicalProfileValidation, updateMedicalProfile);

// @route PUT  /api/users/:id/location
router.put('/:id/location', protect, updateUserLocation);

module.exports = router;
