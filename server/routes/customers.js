import express from 'express';
import Customer from '../models/Customer.js';
import { protect } from '../middleware/auth.js';
import cacheService from '../config/redis.js';
import {
  parsePagination,
  buildListCacheKey,
  validateObjectId,
  pickFields,
  normalizeOptionalRef,
} from '../utils/routeHelpers.js';

const router = express.Router();

const CUSTOMER_FIELDS = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'company',
  'business',
  'status',
  'address',
  'totalPurchases',
  'totalSpent',
  'notes',
  'tags',
  'source',
  'lastContactDate',
  'avatar',
];

const invalidateCustomerCaches = async (id = null) => {
  const tasks = [
    cacheService.del('dashboard:stats'),
    cacheService.del('customers:list:*'),
    cacheService.del('customers:stats'),
    cacheService.del('customers:recent'),
  ];
  if (id) tasks.push(cacheService.del(`customer:${id}`));
  await Promise.all(tasks);
};

router.use(protect);

// @GET /api/customers/stats - Aggregated customer statistics
router.get('/stats', async (req, res, next) => {
  try {
    const cacheKey = 'customers:stats';
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, fromCache: true, data: cached });
    }

    const [total, byStatus, bySource, totals] = await Promise.all([
      Customer.countDocuments(),
      Customer.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Customer.aggregate([{ $group: { _id: '$source', count: { $sum: 1 } } }]),
      Customer.aggregate([
        {
          $group: {
            _id: null,
            totalSpent: { $sum: '$totalSpent' },
            totalPurchases: { $sum: '$totalPurchases' },
          },
        },
      ]),
    ]);

    const summary = totals[0] || { totalSpent: 0, totalPurchases: 0 };
    const result = {
      total,
      totalSpent: summary.totalSpent,
      totalPurchases: summary.totalPurchases,
      byStatus,
      bySource,
    };

    await cacheService.set(cacheKey, result, 60);
    res.json({ success: true, fromCache: false, data: result });
  } catch (err) {
    next(err);
  }
});

// @GET /api/customers
router.get('/', async (req, res, next) => {
  try {
    const { search, status, source, business } = req.query;
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      10,
      ['firstName', 'lastName', 'email', 'status', 'totalSpent', 'totalPurchases', 'createdAt']
    );

    const isDefaultQuery = !search && !status && !source && !business;
    const cacheKey = buildListCacheKey('customers', { page, limit, sort });

    if (isDefaultQuery) {
      const cached = await cacheService.get(cacheKey);
      if (cached) {
        return res.json({ success: true, fromCache: true, data: cached });
      }
    }

    const query = {};
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) query.status = status;
    if (source) query.source = source;
    if (business) query.business = business;

    const [total, customers] = await Promise.all([
      Customer.countDocuments(query),
      Customer.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('business', 'name'),
    ]);

    const result = { customers, total, page, pages: Math.ceil(total / limit) };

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

// @GET /api/customers/:id
router.get('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const cacheKey = `customer:${req.params.id}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, fromCache: true, data: { customer: cached } });
    }

    const customer = await Customer.findById(req.params.id).populate('business', 'name');
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    await cacheService.set(cacheKey, customer, 120);
    res.json({ success: true, fromCache: false, data: { customer } });
  } catch (err) {
    next(err);
  }
});

// @POST /api/customers
router.post('/', async (req, res, next) => {
  try {
    const payload = normalizeOptionalRef(pickFields(req.body, CUSTOMER_FIELDS), 'business', false);
    const customer = await Customer.create(payload);
    await invalidateCustomerCaches();
    res.status(201).json({ success: true, message: 'Customer created', data: { customer } });
  } catch (err) {
    next(err);
  }
});

// @PUT /api/customers/:id
router.put('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const payload = normalizeOptionalRef(pickFields(req.body, CUSTOMER_FIELDS), 'business', true);
    const customer = await Customer.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    await invalidateCustomerCaches(req.params.id);
    res.json({ success: true, message: 'Customer updated', data: { customer } });
  } catch (err) {
    next(err);
  }
});

// @DELETE /api/customers/:id
router.delete('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

    await invalidateCustomerCaches(req.params.id);
    res.json({ success: true, message: 'Customer deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
