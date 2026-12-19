import mongoose from 'mongoose';

const DEFAULT_MAX_LIMIT = 100;

/**
 * Parse and bound pagination/sort query parameters.
 */
export const parsePagination = (query, defaultLimit = 10, allowedSortFields = []) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(DEFAULT_MAX_LIMIT, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  let sort = typeof query.sort === 'string' && query.sort.trim() ? query.sort.trim() : '-createdAt';
  if (allowedSortFields.length > 0) {
    const cleanField = sort.startsWith('-') ? sort.slice(1) : sort;
    if (!allowedSortFields.includes(cleanField)) {
      sort = '-createdAt';
    }
  }

  return { page, limit, skip, sort };
};

/**
 * Build a deterministic Redis cache key for default (unfiltered) paginated list queries.
 */
export const buildListCacheKey = (resource, { page, limit, sort }) => {
  return `${resource}:list:p${page}:l${limit}:s${sort}`;
};

/**
 * Express middleware to validate a route parameter as a MongoDB ObjectId.
 */
export const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.isValidObjectId(value)) {
    return res.status(400).json({
      success: false,
      message: `Invalid ${paramName} format`,
    });
  }
  next();
};

/**
 * Pick only permitted fields from a request body to prevent mass-assignment.
 */
export const pickFields = (body, allowedFields) => {
  const picked = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      picked[field] = body[field];
    }
  }
  return picked;
};

/**
 * Normalize optional ObjectId reference fields so empty strings do not trigger CastError.
 */
export const normalizeOptionalRef = (payload, field = 'business', isUpdate = false) => {
  const normalized = { ...payload };
  if (normalized[field] === '') {
    if (isUpdate) {
      normalized[field] = null;
    } else {
      delete normalized[field];
    }
  }
  return normalized;
};
