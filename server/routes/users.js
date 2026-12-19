import express from 'express';
import User from '../models/User.js';
import { protect, adminOnly } from '../middleware/auth.js';
import cacheService from '../config/redis.js';
import { parsePagination, validateObjectId, pickFields } from '../utils/routeHelpers.js';

const router = express.Router();

router.use(protect, adminOnly);

// @GET /api/users - List users with search, role, active filters and pagination
router.get('/', async (req, res, next) => {
  try {
    const { search, role, isActive } = req.query;
    const { page, limit, skip, sort } = parsePagination(
      req.query,
      10,
      ['name', 'email', 'role', 'createdAt', 'isActive']
    );

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (role) query.role = role;
    if (isActive !== undefined && isActive !== '') {
      query.isActive = isActive === 'true';
    }

    const [total, users] = await Promise.all([
      User.countDocuments(query),
      User.find(query).sort(sort).skip(skip).limit(limit),
    ]);

    res.json({
      success: true,
      data: {
        users,
        total,
        page,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
});

// @GET /api/users/:id
router.get('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
});

// @PUT /api/users/:id - Update user role, status, or profile fields
router.put('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const updates = pickFields(req.body, ['name', 'role', 'isActive', 'avatar']);
    if (req.params.id === String(req.user._id) && updates.isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own admin account',
      });
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await cacheService.del('dashboard:stats');
    res.json({ success: true, message: 'User updated', data: { user } });
  } catch (err) {
    next(err);
  }
});

// @DELETE /api/users/:id
router.delete('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    if (req.params.id === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own admin account',
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await cacheService.del('dashboard:stats');
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
