import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'node:dns';

try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {}

dotenv.config();

import app from '../../app.js';
import User from '../../models/User.js';
import Business from '../../models/Business.js';
import Content from '../../models/Content.js';
import Customer from '../../models/Customer.js';
import cacheService from '../../config/redis.js';
import { generateTOTP } from '../../utils/twoFactor.js';

describe('SBCMP API & Database Integration Tests (Supertest)', () => {
  const uniqueTag = `vitest_${Date.now()}`;
  const adminEmail = `${uniqueTag}_admin@sbcmp.test`;
  const editorEmail = `${uniqueTag}_editor@sbcmp.test`;
  let adminToken = '';
  let editorToken = '';
  let adminUserId = '';
  let editorUserId = '';
  let createdBusinessId = '';
  let createdContentId = '';
  let createdCustomerId = '';

  beforeAll(async () => {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sbcmp_test';
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 12000, family: 4 });
    await cacheService.flushAll();
  });

  afterAll(async () => {
    await Promise.all([
      createdCustomerId ? Customer.findByIdAndDelete(createdCustomerId) : Promise.resolve(),
      createdContentId ? Content.findByIdAndDelete(createdContentId) : Promise.resolve(),
      createdBusinessId ? Business.findByIdAndDelete(createdBusinessId) : Promise.resolve(),
      User.deleteMany({ email: { $in: [adminEmail, editorEmail] } }),
      cacheService.flushAll(),
    ]);
    await cacheService.quit();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  describe('Health, Swagger & 404 Handling', () => {
    it('GET /api/health returns 200 OK with database connected', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.database).toBe('connected');
    });

    it('GET /api/docs.json returns OpenAPI 3.0 specification', async () => {
      const res = await request(app).get('/api/docs.json');
      expect(res.status).toBe(200);
      expect(res.body.openapi).toBe('3.0.3');
      expect(res.body.paths['/api/auth/login']).toBeDefined();
    });

    it('GET /api/unknown-route returns 404 JSON error', async () => {
      const res = await request(app).get('/api/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Authentication & RBAC Flows (/api/auth & /api/users)', () => {
    it('registers an admin user and editor user and returns JWT tokens', async () => {
      const adminRes = await request(app).post('/api/auth/register').send({
        name: 'Vitest Admin',
        email: adminEmail,
        password: 'password123',
        role: 'admin',
      });
      expect(adminRes.status).toBe(201);
      expect(adminRes.body.data.token).toBeTruthy();
      adminToken = adminRes.body.data.token;
      adminUserId = adminRes.body.data.user._id;

      const editorRes = await request(app).post('/api/auth/register').send({
        name: 'Vitest Editor',
        email: editorEmail,
        password: 'password123',
        role: 'editor',
      });
      expect(editorRes.status).toBe(201);
      editorToken = editorRes.body.data.token;
      editorUserId = editorRes.body.data.user._id;
    });

    it('rejects duplicate registration and short passwords with 400', async () => {
      const dup = await request(app).post('/api/auth/register').send({
        name: 'Duplicate',
        email: adminEmail,
        password: 'password123',
      });
      expect(dup.status).toBe(400);

      const weak = await request(app).post('/api/auth/register').send({
        name: 'Weak',
        email: `${uniqueTag}_weak@sbcmp.test`,
        password: '123',
      });
      expect(weak.status).toBe(400);
    });

    it('logs in registered user and rejects invalid password with 401', async () => {
      const ok = await request(app).post('/api/auth/login').send({
        email: adminEmail,
        password: 'password123',
      });
      expect(ok.status).toBe(200);
      expect(ok.body.data.token).toBeTruthy();

      const bad = await request(app).post('/api/auth/login').send({
        email: adminEmail,
        password: 'wrongpassword',
      });
      expect(bad.status).toBe(401);
    });

    it('protects /api/auth/me and enforces admin-only /api/users', async () => {
      const unauth = await request(app).get('/api/auth/me');
      expect(unauth.status).toBe(401);

      const me = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(me.status).toBe(200);
      expect(me.body.data.user._id).toBe(adminUserId);

      const forbidden = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${editorToken}`);
      expect(forbidden.status).toBe(403);

      const allowed = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(allowed.status).toBe(200);
      expect(Array.isArray(allowed.body.data.users)).toBe(true);
    });

    it('allows admin to update another user role and blocks self-deletion', async () => {
      const upd = await request(app)
        .put(`/api/users/${editorUserId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'manager' });
      expect(upd.status).toBe(200);
      expect(upd.body.data.user.role).toBe('manager');

      const selfDel = await request(app)
        .delete(`/api/users/${adminUserId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(selfDel.status).toBe(400);
    });

    it('supports full 2FA lifecycle: setup, enable, 2-step login, backup code login, and disable', async () => {
      const setup = await request(app)
        .post('/api/auth/2fa/setup')
        .set('Authorization', `Bearer ${editorToken}`);
      expect(setup.status).toBe(200);
      expect(setup.body.data.secret).toBeTruthy();
      expect(setup.body.data.otpauthUrl).toContain('otpauth://totp/');

      const code = generateTOTP(setup.body.data.secret);
      const enable = await request(app)
        .post('/api/auth/2fa/enable')
        .set('Authorization', `Bearer ${editorToken}`)
        .send({ code });
      expect(enable.status).toBe(200);
      expect(enable.body.data.user.twoFactorEnabled).toBe(true);
      expect(enable.body.data.backupCodes).toHaveLength(6);

      // Login now returns tempToken and requiresTwoFactor = true
      const step1 = await request(app).post('/api/auth/login').send({
        email: editorEmail,
        password: 'password123',
      });
      expect(step1.status).toBe(200);
      expect(step1.body.requiresTwoFactor).toBe(true);
      const tempToken = step1.body.data.tempToken;

      // tempToken must NOT access protected endpoints directly
      const blocked = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tempToken}`);
      expect(blocked.status).toBe(401);

      // Complete 2FA login using a one-time backup code
      const backupCode = enable.body.data.backupCodes[0];
      const step2 = await request(app).post('/api/auth/2fa/verify-login').send({
        tempToken,
        code: backupCode,
      });
      expect(step2.status).toBe(200);
      expect(step2.body.data.token).toBeTruthy();

      // Disable 2FA
      const disable = await request(app)
        .post('/api/auth/2fa/disable')
        .set('Authorization', `Bearer ${step2.body.data.token}`)
        .send({ password: 'password123' });
      expect(disable.status).toBe(200);
      expect(disable.body.data.user.twoFactorEnabled).toBe(false);
    });
  });

  describe('Businesses CRUD & Cache Integration (/api/businesses)', () => {
    it('creates, reads, caches, updates, and fetches stats for a business', async () => {
      const createRes = await request(app)
        .post('/api/businesses')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: `${uniqueTag} Tech`,
          type: 'Technology',
          email: `${uniqueTag}@tech.test`,
          phone: '+1-555-8888',
          revenue: 120000,
          employees: 15,
        });
      expect(createRes.status).toBe(201);
      createdBusinessId = createRes.body.data.business._id;

      const firstGet = await request(app)
        .get(`/api/businesses/${createdBusinessId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(firstGet.status).toBe(200);
      expect(firstGet.body.fromCache).toBe(false);

      const secondGet = await request(app)
        .get(`/api/businesses/${createdBusinessId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(secondGet.status).toBe(200);
      expect(secondGet.body.fromCache).toBe(true);

      const updateRes = await request(app)
        .put(`/api/businesses/${createdBusinessId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Inactive' });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.business.status).toBe('Inactive');

      const statsRes = await request(app)
        .get('/api/businesses/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.data.total).toBeGreaterThanOrEqual(1);
    });

    it('returns 400 for malformed business ID', async () => {
      const bad = await request(app)
        .get('/api/businesses/invalid-object-id')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(bad.status).toBe(400);
    });
  });

  describe('Content & Customer CRUD Integration', () => {
    it('creates content linked to business, increments views and likes', async () => {
      const createRes = await request(app)
        .post('/api/content')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: `${uniqueTag} Guide`,
          type: 'Article',
          excerpt: 'Testing content flow',
          status: 'Published',
          business: createdBusinessId,
        });
      expect(createRes.status).toBe(201);
      createdContentId = createRes.body.data.content._id;

      const viewRes = await request(app)
        .get(`/api/content/${createdContentId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(viewRes.status).toBe(200);
      expect(viewRes.body.data.content.views).toBe(1);

      const likeRes = await request(app)
        .patch(`/api/content/${createdContentId}/like`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(likeRes.status).toBe(200);
      expect(likeRes.body.data.content.likes).toBe(1);
    });

    it('creates customer, fetches with caching, and checks customer stats', async () => {
      const createRes = await request(app)
        .post('/api/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          firstName: 'Integration',
          lastName: 'Tester',
          email: `${uniqueTag}_cust@sbcmp.test`,
          business: createdBusinessId,
          status: 'VIP',
          totalSpent: 5000,
        });
      expect(createRes.status).toBe(201);
      createdCustomerId = createRes.body.data.customer._id;

      const get1 = await request(app)
        .get(`/api/customers/${createdCustomerId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(get1.status).toBe(200);
      expect(get1.body.fromCache).toBe(false);

      const get2 = await request(app)
        .get(`/api/customers/${createdCustomerId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(get2.status).toBe(200);
      expect(get2.body.fromCache).toBe(true);
    });
  });

  describe('Dashboard & Redis Management APIs', () => {
    it('serves dashboard stats as MISS first and HIT on second request', async () => {
      await request(app)
        .post('/api/redis/flush')
        .set('Authorization', `Bearer ${adminToken}`);

      const missRes = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missRes.status).toBe(200);
      expect(missRes.body.fromCache).toBe(false);

      const hitRes = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(hitRes.status).toBe(200);
      expect(hitRes.body.fromCache).toBe(true);
    });

    it('runs /api/redis/warm, /api/redis/benchmark, /api/redis/stats, and delete key', async () => {
      const warm = await request(app)
        .post('/api/redis/warm')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(warm.status).toBe(200);
      expect(warm.body.warmedKeys).toContain('dashboard:stats');

      const bench = await request(app)
        .post('/api/redis/benchmark')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(bench.status).toBe(200);
      expect(bench.body.data.operations).toBe(100);

      const stats = await request(app)
        .get('/api/redis/stats')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(stats.status).toBe(200);
      expect(stats.body.data.keysCount).toBeGreaterThanOrEqual(1);

      const delKey = await request(app)
        .delete('/api/redis/keys/businesses%3Arecent')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delKey.status).toBe(200);
    });
  });
});
