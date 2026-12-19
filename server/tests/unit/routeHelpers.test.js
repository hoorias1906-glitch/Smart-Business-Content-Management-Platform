import { describe, it, expect, vi } from 'vitest';
import mongoose from 'mongoose';
import {
  parsePagination,
  buildListCacheKey,
  validateObjectId,
  pickFields,
  normalizeOptionalRef,
} from '../../utils/routeHelpers.js';

describe('routeHelpers unit tests', () => {
  describe('parsePagination', () => {
    it('returns default pagination and sort values for empty query', () => {
      expect(parsePagination({})).toEqual({
        page: 1,
        limit: 10,
        skip: 0,
        sort: '-createdAt',
      });
    });

    it('clamps page >= 1 and limit between 1 and 100', () => {
      expect(parsePagination({ page: '-3', limit: '500' })).toEqual({
        page: 1,
        limit: 100,
        skip: 0,
        sort: '-createdAt',
      });
      expect(parsePagination({ page: '3', limit: '20' })).toEqual({
        page: 3,
        limit: 20,
        skip: 40,
        sort: '-createdAt',
      });
    });

    it('validates allowedSortFields and falls back to -createdAt for disallowed fields', () => {
      expect(parsePagination({ sort: '-revenue' }, 10, ['name', 'revenue']).sort).toBe('-revenue');
      expect(parsePagination({ sort: 'password' }, 10, ['name', 'revenue']).sort).toBe('-createdAt');
    });
  });

  describe('buildListCacheKey', () => {
    it('builds deterministic key containing resource, page, limit, and sort', () => {
      const key = buildListCacheKey('businesses', { page: 2, limit: 9, sort: '-createdAt' });
      expect(key).toBe('businesses:list:p2:l9:s-createdAt');
    });
  });

  describe('validateObjectId middleware', () => {
    it('calls next() for a valid Mongo ObjectId', () => {
      const validId = new mongoose.Types.ObjectId().toString();
      const req = { params: { id: validId } };
      const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
      const next = vi.fn();

      validateObjectId('id')(req, res, next);
      expect(next).toHaveBeenCalledOnce();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('returns 400 JSON error for an invalid ObjectId', () => {
      const req = { params: { id: 'not-a-valid-id' } };
      const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
      const next = vi.fn();

      validateObjectId('id')(req, res, next);
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Invalid id format',
      });
    });
  });

  describe('pickFields', () => {
    it('extracts only whitelisted fields and ignores unpermitted fields', () => {
      const input = { name: 'Acme', role: 'admin', isAdmin: true, status: 'Active' };
      expect(pickFields(input, ['name', 'status'])).toEqual({
        name: 'Acme',
        status: 'Active',
      });
    });
  });

  describe('normalizeOptionalRef', () => {
    it('removes empty string ref on create and sets null on update', () => {
      expect(normalizeOptionalRef({ title: 'A', business: '' }, 'business', false)).toEqual({
        title: 'A',
      });
      expect(normalizeOptionalRef({ title: 'A', business: '' }, 'business', true)).toEqual({
        title: 'A',
        business: null,
      });
    });
  });
});
