import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import User from '../../models/User.js';
import { protect, adminOnly, authorize, generateToken } from '../../middleware/auth.js';

describe('Auth middleware unit tests', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'unit_test_secret_key';
    vi.restoreAllMocks();
  });

  it('generateToken signs a valid JWT containing user id', () => {
    const token = generateToken('user123');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    expect(decoded.id).toBe('user123');
  });

  it('protect rejects requests missing Bearer authorization header', async () => {
    const req = { headers: {} };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    await protect(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Not authorized, no token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('protect rejects invalid tokens', async () => {
    const req = { headers: { authorization: 'Bearer invalid.token.value' } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    await protect(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Not authorized, invalid token',
    });
  });

  it('protect attaches active user and calls next()', async () => {
    const token = generateToken('abc');
    const mockUser = { _id: 'abc', email: 'a@b.com', role: 'admin', isActive: true };
    vi.spyOn(User, 'findById').mockReturnValue({
      select: vi.fn().mockResolvedValue(mockUser),
    });

    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    await protect(req, res, next);
    expect(req.user).toEqual(mockUser);
    expect(next).toHaveBeenCalledOnce();
  });

  it('adminOnly and authorize enforce role permissions', () => {
    const next = vi.fn();
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };

    adminOnly({ user: { role: 'editor' } }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();

    adminOnly({ user: { role: 'admin' } }, res, next);
    expect(next).toHaveBeenCalledOnce();

    const next2 = vi.fn();
    authorize('admin', 'manager')({ user: { role: 'manager' } }, res, next2);
    expect(next2).toHaveBeenCalledOnce();
  });
});
