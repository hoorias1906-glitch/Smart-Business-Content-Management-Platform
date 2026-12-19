import express from 'express';
import Content from '../models/Content.js';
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

const CONTENT_FIELDS = [
  'title',
  'type',
  'body',
  'excerpt',
  'status',
  'tags',
  'category',
  'business',
  'thumbnail',
  'scheduledAt',
  'seo',
];

const invalidateContentCaches = async () => {
  await Promise.all([
    cacheService.del('dashboard:stats'),
    cacheService.del('content:list:*'),
    cacheService.del('content:stats'),
    cacheService.del('content:recent'),
  ]);
};

router.use(protect);

// @GET /api/content/stats - Aggregated content statistics
router.get('/stats', async (req, res, next) => {
  try {
    const cacheKey = 'content:stats';
    const cached = await cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, fromCache: true, data: cached });
    }

    const [total, byStatus, byType, totals] = await Promise.all([
      Content.countDocuments(),
      Content.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Content.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }]),
      Content.aggregate([
        {
          $group: {
            _id: null,
            totalViews: { $sum: '$views' },
            totalLikes: { $sum: '$likes' },
          },
        },
      ]),
    ]);

    const summary = totals[0] || { totalViews: 0, totalLikes: 0 };
    const result = {
      total,
      totalViews: summary.totalViews,
      totalLikes: summary.totalLikes,
      byStatus,
      byType,
    };

    await cacheService.set(cacheKey, result, 60);
    res.json({ success: true, fromCache: false, data: result });
  } catch (err) {
    next(err);
  }
});

// @GET /api/content
router.get('/', async (req, res, next) => {
  try {
    const { search, status, type, business } = req.query;
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      10,
      ['title', 'type', 'status', 'views', 'likes', 'publishedAt', 'createdAt', 'updatedAt']
    );

    const isDefaultQuery = !search && !status && !type && !business;
    const cacheKey = buildListCacheKey('content', { page, limit, sort });

    if (isDefaultQuery) {
      const cached = await cacheService.get(cacheKey);
      if (cached) {
        return res.json({ success: true, fromCache: true, data: cached });
      }
    }

    const query = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { excerpt: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }
    if (status) query.status = status;
    if (type) query.type = type;
    if (business) query.business = business;

    const [total, content] = await Promise.all([
      Content.countDocuments(query),
      Content.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('author', 'name email')
        .populate('business', 'name'),
    ]);

    const result = { content, total, page, pages: Math.ceil(total / limit) };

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

// @GET /api/content/:id
router.get('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const item = await Content.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('author', 'name email')
      .populate('business', 'name');
    if (!item) return res.status(404).json({ success: false, message: 'Content not found' });

    await invalidateContentCaches();
    res.json({ success: true, data: { content: item } });
  } catch (err) {
    next(err);
  }
});

// @PATCH /api/content/:id/like
router.patch('/:id/like', validateObjectId('id'), async (req, res, next) => {
  try {
    const item = await Content.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes: 1 } },
      { new: true }
    )
      .populate('author', 'name email')
      .populate('business', 'name');
    if (!item) return res.status(404).json({ success: false, message: 'Content not found' });

    await invalidateContentCaches();
    res.json({ success: true, message: 'Content liked', data: { content: item } });
  } catch (err) {
    next(err);
  }
});

// @POST /api/content
router.post('/', async (req, res, next) => {
  try {
    const contentData = normalizeOptionalRef(
      { ...pickFields(req.body, CONTENT_FIELDS), author: req.user._id },
      'business',
      false
    );
    if (contentData.status === 'Published' && !contentData.publishedAt) {
      contentData.publishedAt = new Date();
    }
    const item = await Content.create(contentData);
    await invalidateContentCaches();

    res.status(201).json({ success: true, message: 'Content created', data: { content: item } });
  } catch (err) {
    next(err);
  }
});

// @PUT /api/content/:id
router.put('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const updateData = normalizeOptionalRef(pickFields(req.body, CONTENT_FIELDS), 'business', true);
    if (updateData.status === 'Published') {
      const existing = await Content.findById(req.params.id);
      if (existing && existing.status !== 'Published' && !existing.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }
    const item = await Content.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });
    if (!item) return res.status(404).json({ success: false, message: 'Content not found' });

    await invalidateContentCaches();
    res.json({ success: true, message: 'Content updated', data: { content: item } });
  } catch (err) {
    next(err);
  }
});

// @DELETE /api/content/:id
router.delete('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const item = await Content.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Content not found' });

    await invalidateContentCaches();
    res.json({ success: true, message: 'Content deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
