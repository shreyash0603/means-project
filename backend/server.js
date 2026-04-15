/**
 * MEANS — Medical Emergency Alert and Notification System
 * Backend Server Entry Point
 *
 * MEAN Stack: MongoDB + Express.js + Angular + Node.js
 * College: TCET, Department of Computer Engineering, University of Mumbai
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { sendError } = require('./utils/responseHelper');

// --- Route Imports ---
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const alertRoutes = require('./routes/alertRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');

// --- Connect to MongoDB ---
connectDB();

const app = express();

// --- Security Middleware ---
app.use(helmet()); // Sets secure HTTP headers

// --- CORS Configuration ---
// Allows the Angular frontend (localhost:4200) to communicate with this backend
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// --- Body Parser Middleware ---
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// --- Request Logger ---
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// --- Health Check Route ---
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MEANS API is running.',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// --- API Routes ---
// Mounted at /api/* — matches the Angular service base URLs
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// --- 404 Handler ---
// Catches any route not matched above
app.use((req, res, next) => {
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
});

// --- Global Error Handler ---
// Catches any unhandled errors thrown by controllers/middleware
app.use((err, req, res, next) => {
  console.error('🔥 Unhandled Error:', err.stack);

  // Handle Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    return sendError(res, 400, `Invalid ID format: ${err.value}`);
  }

  // Handle Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return sendError(res, 409, `Duplicate value for field: ${field}`);
  }

  // Handle Mongoose ValidationError
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return sendError(res, 400, 'Validation failed', messages);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 401, 'Invalid token. Please log in again.');
  }
  if (err.name === 'TokenExpiredError') {
    return sendError(res, 401, 'Your session has expired. Please log in again.');
  }

  // Default 500 error
  sendError(
    res,
    err.statusCode || 500,
    process.env.NODE_ENV === 'production' ? 'An internal server error occurred.' : err.message
  );
});

// --- Start Server ---
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log('\n🚀 ==========================================');
  console.log(`   MEANS Backend Server Started`);
  console.log(`   Environment : ${process.env.NODE_ENV}`);
  console.log(`   Port        : ${PORT}`);
  console.log(`   API Base    : http://localhost:${PORT}/api`);
  console.log(`   Health      : http://localhost:${PORT}/api/health`);
  console.log('==========================================\n');
});

// --- Handle Unhandled Promise Rejections ---
process.on('unhandledRejection', (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});

// --- Handle Uncaught Exceptions ---
process.on('uncaughtException', (err) => {
  console.error(`❌ Uncaught Exception: ${err.message}`);
  process.exit(1);
});

module.exports = app;
