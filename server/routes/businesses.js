import express from 'express';
import Business from '../models/Business.js';
import { protect } from '../middleware/auth.js';
import cacheService from '../config/redis.js';
import { parsePagination, buildListCacheKey, validateObjectId, pickFields } from '../utils/routeHelpers.js';

const router = express.Router();

const BUSINESS_FIELDS = [
  'name',
  'type',
  'email',
  'phone',
  'address',
  'website',
  'description',
  'status',
  'revenue',
  'employees',
  'logo',
  'tags',
];

// All routes protected
router.use(protect);

// @GET /api/businesses/stats - Aggregated business statistics
router.get('/stats', async (req, res, next) => {
  try {
    const cacheKey = 'businesses:stats';
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, fromCache: true, data: cached });
    }

    const [total, byStatus, byType, totals] = await Promise.all([
      Business.countDocuments(),
      Business.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Business.aggregate([{ $group: { _id: '$type', count: { $sum: 1 }, revenue: { $sum: '$revenue' } } }]),
      Business.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$revenue' },
            totalEmployees: { $sum: '$employees' },
            avgRevenue: { $avg: '$revenue' },
          },
        },
      ]),
    ]);

    const summary = totals[0] || { totalRevenue: 0, totalEmployees: 0, avgRevenue: 0 };
    const result = {
      total,
      totalRevenue: summary.totalRevenue,
      totalEmployees: summary.totalEmployees,
      avgRevenue: Math.round(summary.avgRevenue || 0),
      byStatus,
      byType,
    };

    await cacheService.set(cacheKey, result, 60);
    res.json({ success: true, fromCache: false, data: result });
  } catch (err) {
    next(err);
  }
});

// @GET /api/businesses - Get all businesses with search/filter/pagination
router.get('/', async (req, res, next) => {
  try {
    const { search, status, type } = req.query;
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      10,
      ['name', 'type', 'status', 'revenue', 'employees', 'createdAt', 'updatedAt']
    );

    const isDefaultQuery = !search && !status && !type;
    const cacheKey = buildListCacheKey('businesses', { page, limit, sort });

    if (isDefaultQuery) {
      const cached = await cacheService.get(cacheKey);
      if (cached) {
        return res.json({ success: true, fromCache: true, data: cached });
      }
    }

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { type: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) query.status = status;
    if (type) query.type = type;

    const [total, businesses] = await Promise.all([
      Business.countDocuments(query),
      Business.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email'),
    ]);

    const result = { businesses, total, page, pages: Math.ceil(total / limit) };

    if (isDefaultQuery) {
      await cacheService.set(cacheKey, result, 60);
    }

    res.json({
      success: true,
      fromCache: false,
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

// @GET /api/businesses/:id
router.get('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const cacheKey = `business:${req.params.id}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, fromCache: true, data: { business: cached } });
    }

    const business = await Business.findById(req.params.id).populate('createdBy', 'name email');
    if (!business) return res.status(404).json({ success: false, message: 'Business not found' });

    await cacheService.set(cacheKey, business, 120);

    res.json({ success: true, fromCache: false, data: { business } });
  } catch (err) {
    next(err);
  }
});

const invalidateBusinessCaches = async (id = null) => {
  const tasks = [
    cacheService.del('dashboard:stats'),
    cacheService.del('businesses:list:*'),
    cacheService.del('businesses:stats'),
    cacheService.del('businesses:recent'),
  ];
  if (id) tasks.push(cacheService.del(`business:${id}`));
  await Promise.all(tasks);
};

// @POST /api/businesses
router.post('/', async (req, res, next) => {
  try {
    const payload = pickFields(req.body, BUSINESS_FIELDS);
    const business = await Business.create({ ...payload, createdBy: req.user._id });
    await invalidateBusinessCaches();
    res.status(201).json({ success: true, message: 'Business created', data: { business } });
  } catch (err) {
    next(err);
  }
});

// @PUT /api/businesses/:id
router.put('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const payload = pickFields(req.body, BUSINESS_FIELDS);
    const business = await Business.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!business) return res.status(404).json({ success: false, message: 'Business not found' });

    await invalidateBusinessCaches(req.params.id);
    res.json({ success: true, message: 'Business updated', data: { business } });
  } catch (err) {
    next(err);
  }
});

// @DELETE /api/businesses/:id
router.delete('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const business = await Business.findByIdAndDelete(req.params.id);
    if (!business) return res.status(404).json({ success: false, message: 'Business not found' });

    await invalidateBusinessCaches(req.params.id);
    res.json({ success: true, message: 'Business deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
