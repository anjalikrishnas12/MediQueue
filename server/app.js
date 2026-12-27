const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');

const tokenRoutes = require('./routes/tokenRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { getHospitalTimezone, getDateKey } = require('./utils/dateUtils');

function createApp() {
  const app = express();

  // Security headers
  app.use(helmet());

  // Controlled CORS configuration
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow requests with no Origin header (e.g., health checks, curl, server-side)
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS policy'));
      },
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
    })
  );

  // Body parsing with strict size limit
  app.use(express.json({ limit: '10kb' }));

  // Lightweight health check endpoint for Docker and monitoring
  app.get('/api/health', (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    const timezone = getHospitalTimezone();
    const status = dbReady ? 'ok' : 'degraded';
    return res.status(dbReady ? 200 : 503).json({
      success: dbReady,
      status,
      service: 'mediqueue-server',
      database: dbReady ? 'connected' : 'disconnected',
      timezone,
      dateKey: getDateKey(new Date(), timezone),
      timestamp: new Date().toISOString(),
    });
  });

  // API routes
  app.use('/api', tokenRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
