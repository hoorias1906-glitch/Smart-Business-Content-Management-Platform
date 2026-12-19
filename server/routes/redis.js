import express from 'express';
import mongoose from 'mongoose';
import cacheService from '../config/redis.js';
import Business from '../models/Business.js';
import Content from '../models/Content.js';
import Customer from '../models/Customer.js';
import { buildDashboardPayload } from './dashboard.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

// @GET /api/redis/stats - Get Redis & cache performance stats
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await cacheService.getStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
});

// @GET /api/redis/keys - Get all currently cached keys
router.get('/keys', async (req, res, next) => {
  try {
    const keys = await cacheService.getKeys();
    res.json({ success: true, data: { keys } });
  } catch (err) {
    next(err);
  }
});

// @DELETE /api/redis/keys/:key - Invalidate specific cache key
router.delete('/keys/:key', async (req, res, next) => {
  try {
    const { key } = req.params;
    await cacheService.del(key);
    res.json({ success: true, message: `Key "${key}" successfully invalidated` });
  } catch (err) {
    next(err);
  }
});

// @POST /api/redis/flush - Clear all cache
router.post('/flush', async (req, res, next) => {
  try {
    await cacheService.flushAll();
    res.json({ success: true, message: 'All cache cleared successfully!' });
  } catch (err) {
    next(err);
  }
});

// @POST /api/redis/warm - Pre-warm cache with vital data
router.post('/warm', async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unavailable for pre-warming.',
      });
    }

    const startTime = Date.now();
    const [businesses, customers, content, dashboardPayload] = await Promise.all([
      Business.find().sort('-createdAt').limit(10),
      Customer.find().sort('-createdAt').limit(10),
      Content.find().sort('-createdAt').limit(10),
      buildDashboardPayload(),
    ]);

    await Promise.all([
      cacheService.set('businesses:recent', businesses, 120),
      cacheService.set('customers:recent', customers, 120),
      cacheService.set('content:recent', content, 120),
      cacheService.set('dashboard:stats', dashboardPayload, 60),
    ]);

    const duration = Date.now() - startTime;

    res.json({
      success: true,
      message: `Cache pre-warmed successfully in ${duration}ms!`,
      warmedKeys: ['businesses:recent', 'customers:recent', 'content:recent', 'dashboard:stats'],
    });
  } catch (err) {
    next(err);
  }
});

// @POST /api/redis/benchmark - Run performance benchmark test
router.post('/benchmark', async (req, res) => {
  try {
    const operations = 100;
    
    // Benchmark Cache Writes
    const writeStart = performance.now();
    for (let i = 0; i < operations; i++) {
      await cacheService.set(`bench:key:${i}`, { id: i, data: 'sample_payload_data' }, 30);
    }
    const writeTime = (performance.now() - writeStart).toFixed(2);

    // Benchmark Cache Reads
    const readStart = performance.now();
    for (let i = 0; i < operations; i++) {
      await cacheService.get(`bench:key:${i}`);
    }
    const readTime = (performance.now() - readStart).toFixed(2);

    // Clean up benchmark keys
    for (let i = 0; i < operations; i++) {
      await cacheService.del(`bench:key:${i}`);
    }

    res.json({
      success: true,
      data: {
        operations,
        writeTotalMs: Number(writeTime),
        writeAvgPerOpMs: (Number(writeTime) / operations).toFixed(3),
        readTotalMs: Number(readTime),
        readAvgPerOpMs: (Number(readTime) / operations).toFixed(3),
        mode: cacheService.mode,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;

