import { describe, it, expect, beforeEach } from 'vitest';
import cacheService from '../../config/redis.js';

describe('CacheService (Redis + In-Memory Fallback) unit tests', () => {
  beforeEach(async () => {
    await cacheService.flushAll();
    cacheService.stats.hits = 0;
    cacheService.stats.misses = 0;
  });

  it('stores and retrieves JSON values and tracks hits/misses', async () => {
    const miss = await cacheService.get('missing:key');
    expect(miss).toBeNull();

    await cacheService.set('user:1', { name: 'Alice', role: 'admin' }, 60);
    const hit = await cacheService.get('user:1');
    expect(hit).toEqual({ name: 'Alice', role: 'admin' });

    const stats = await cacheService.getStats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.hitRate).toBe('50%');
    expect(stats.keysCount).toBe(1);
  });

  it('expires keys automatically after TTL passes', async () => {
    await cacheService.set('short:ttl', { ok: true }, 0.05);
    await new Promise((r) => setTimeout(r, 80));
    const val = await cacheService.get('short:ttl');
    expect(val).toBeNull();
  });

  it('invalidates keys matching a wildcard pattern without deleting unrelated keys', async () => {
    await cacheService.set('businesses:list:p1:l10', [1, 2], 60);
    await cacheService.set('businesses:list:p2:l10', [3, 4], 60);
    await cacheService.set('customers:list:p1:l10', [5, 6], 60);

    await cacheService.del('businesses:list:*');

    expect(await cacheService.get('businesses:list:p1:l10')).toBeNull();
    expect(await cacheService.get('businesses:list:p2:l10')).toBeNull();
    expect(await cacheService.get('customers:list:p1:l10')).toEqual([5, 6]);
  });

  it('lists active keys with remaining TTL and flushes all keys cleanly', async () => {
    await cacheService.set('k1', 'v1', 120);
    await cacheService.set('k2', 'v2', 120);

    const keys = await cacheService.getKeys();
    expect(keys.map((k) => k.key).sort()).toEqual(['k1', 'k2']);

    await cacheService.flushAll();
    expect(await cacheService.getKeys()).toEqual([]);
  });
});
