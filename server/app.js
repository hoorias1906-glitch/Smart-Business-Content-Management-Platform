import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import dns from 'node:dns';
import swaggerUi from 'swagger-ui-express';

// Ensure DNS resolves MongoDB Atlas SRV reliably across Windows networks
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {
  // Use system default if overriding is not permitted
}

import authRoutes from './routes/auth.js';
import businessRoutes from './routes/businesses.js';
import contentRoutes from './routes/content.js';
import customerRoutes from './routes/customers.js';
import dashboardRoutes from './routes/dashboard.js';
import redisRoutes from './routes/redis.js';
import userRoutes from './routes/users.js';
import cacheService from './config/redis.js';
import swaggerSpec from './config/swagger.js';

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure database is connected before handling DB-backed API routes
export const requireDbConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database is currently unavailable. Please try again shortly.',
    });
  }
  next();
};

// Swagger OpenAPI docs & JSON spec
app.get('/api/docs.json', (req, res) => {
  res.json(swaggerSpec);
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

// Health check (does not require DB to be ready)
app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    status: dbReady ? 'OK' : 'DEGRADED',
    message: 'SBCMP Server is running',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    cache: {
      mode: cacheService.mode,
      isConnected: cacheService.isConnected,
    },
    uptime: Math.round(process.uptime()),
  });
});

// Routes
app.use('/api/auth', requireDbConnection, authRoutes);
app.use('/api/users', requireDbConnection, userRoutes);
app.use('/api/businesses', requireDbConnection, businessRoutes);
app.use('/api/content', requireDbConnection, contentRoutes);
app.use('/api/customers', requireDbConnection, customerRoutes);
app.use('/api/dashboard', requireDbConnection, dashboardRoutes);
app.use('/api/redis', redisRoutes);

// 404 handler for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized error handling middleware
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages[0] || 'Validation error',
      errors: messages,
    });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path || 'field'}`,
    });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}. Record already exists.`,
    });
  }

  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

export default app;
