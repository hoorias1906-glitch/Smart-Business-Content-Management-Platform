import express from 'express';
import Business from '../models/Business.js';
import Content from '../models/Content.js';
import Customer from '../models/Customer.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import cacheService from '../config/redis.js';

const router = express.Router();

router.use(protect);

export const buildDashboardPayload = async () => {
  const [
    totalBusinesses,
    activeBusinesses,
    totalContent,
    publishedContent,
    totalCustomers,
    activeCustomers,
    totalUsers,
    recentBusinesses,
    recentCustomers,
    contentByStatus,
    businessByType,
    customerByStatus,
    topBusinessesByRevenue,
    revenueTotal,
    totalViewsAgg,
  ] = await Promise.all([
    Business.countDocuments(),
    Business.countDocuments({ status: 'Active' }),
    Content.countDocuments(),
    Content.countDocuments({ status: 'Published' }),
    Customer.countDocuments(),
    Customer.countDocuments({ status: 'Active' }),
    User.countDocuments(),
    Business.find().sort('-createdAt').limit(5).select('name type status revenue createdAt'),
    Customer.find().sort('-createdAt').limit(5).select('firstName lastName email status createdAt'),
    Content.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Business.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
    Customer.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Business.find({ status: 'Active' }).sort('-revenue').limit(5).select('name revenue type'),
    Business.aggregate([{ $group: { _id: null, total: { $sum: '$revenue' } } }]),
    Content.aggregate([{ $group: { _id: null, total: { $sum: '$views' } } }]),
  ]);

  const totalRevenue = revenueTotal.length > 0 ? revenueTotal[0].total : 0;

  return {
    stats: {
      totalBusinesses,
      activeBusinesses,
      totalContent,
      publishedContent,
      totalCustomers,
      activeCustomers,
      totalUsers,
      totalRevenue,
      totalViews: totalViewsAgg.length > 0 ? totalViewsAgg[0].total : 0,
    },
    recentBusinesses,
    recentCustomers,
    charts: {
      contentByStatus,
      businessByType,
      customerByStatus,
    },
    topBusinessesByRevenue,
  };
};

// @GET /api/dashboard/stats
router.get('/stats', async (req, res, next) => {
  const startTime = Date.now();
  const cacheKey = 'dashboard:stats';

  try {
    // 1. Try fetching from Redis Cache
    const cachedData = await cacheService.get(cacheKey);
    if (cachedData) {
      const responseTime = Date.now() - startTime;
      return res.json({
        success: true,
        fromCache: true,
        cacheMode: cacheService.mode,
        responseTimeMs: responseTime,
        data: cachedData,
      });
    }

    // 2. Cache Miss: Query MongoDB
    const responsePayload = await buildDashboardPayload();

    // 3. Store in Redis Cache for 60 seconds
    await cacheService.set(cacheKey, responsePayload, 60);

    const responseTime = Date.now() - startTime;
    res.json({
      success: true,
      fromCache: false,
      cacheMode: cacheService.mode,
      responseTimeMs: responseTime,
      data: responsePayload,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
