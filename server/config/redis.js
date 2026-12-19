
import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

class CacheService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.mode = 'memory-fallback';
    this.stats = {
      hits: 0,
      misses: 0,
      keysCount: 0,
      lastAction: 'Service initialized',
      connectedAt: null,
    };
    // In-Memory store as bulletproof fallback
    this.memoryStore = new Map();
    this.memoryTTL = new Map();

    this.init();
  }

  init() {
    const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

    try {
      this.client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 3000,
        retryStrategy: (times) => {
          if (times > 3) {
            return null; // Stop reconnecting after 3 attempts, stay in memory mode
          }
          return Math.min(times * 1000, 3000);
        },
      });

      this.client.connect().then(() => {
        this.isConnected = true;
        this.mode = 'redis';
        this.stats.connectedAt = new Date().toISOString();
        console.log('⚡ Connected to Redis Server');
      }).catch((err) => {
        this.isConnected = false;
        this.mode = 'memory-fallback';
        console.log('ℹ️ Redis server not reachable locally, using High-Speed In-Memory Cache engine.');
      });

      this.client.on('connect', () => {
        this.isConnected = true;
        this.mode = 'redis';
      });

      this.client.on('error', (err) => {
        // Suppress unhandled crash errors
        this.isConnected = false;
        this.mode = 'memory-fallback';
      });

      this.client.on('close', () => {
        this.isConnected = false;
        this.mode = 'memory-fallback';
      });
    } catch (e) {
      this.isConnected = false;
      this.mode = 'memory-fallback';
    }
  }

  // Get item from cache
  async get(key) {
    if (this.isConnected && this.client) {
      try {
        const val = await this.client.get(key);
        if (val !== null) {
          this.stats.hits++;
          this.stats.lastAction = `Cache HIT for key: ${key}`;
          return JSON.parse(val);
        } else {
          this.stats.misses++;
          this.stats.lastAction = `Cache MISS for key: ${key}`;
          return null;
        }
      } catch (err) {
        // Fallback to memory on error
      }
    }

    // Memory Store check
    const expireTime = this.memoryTTL.get(key);
    if (expireTime && Date.now() > expireTime) {
      this.memoryStore.delete(key);
      this.memoryTTL.delete(key);
      this.stats.misses++;
      this.stats.lastAction = `Cache EXPIRED for key: ${key}`;
      return null;
    }

    if (this.memoryStore.has(key)) {
      this.stats.hits++;
      this.stats.lastAction = `Cache HIT (In-Memory) for key: ${key}`;
      return JSON.parse(this.memoryStore.get(key));
    }

    this.stats.misses++;
    this.stats.lastAction = `Cache MISS (In-Memory) for key: ${key}`;
    return null;
  }

  // Set item with TTL (seconds)
  async set(key, value, ttlSeconds = 60) {
    const stringVal = JSON.stringify(value);

    if (this.isConnected && this.client) {
      try {
        await this.client.set(key, stringVal, 'EX', ttlSeconds);
        this.stats.lastAction = `Cached key: ${key} (TTL: ${ttlSeconds}s)`;
        return true;
      } catch (err) {
        // Fallback to memory
      }
    }

    // Memory store
    this.memoryStore.set(key, stringVal);
    this.memoryTTL.set(key, Date.now() + ttlSeconds * 1000);
    this.stats.lastAction = `Cached key (In-Memory): ${key} (TTL: ${ttlSeconds}s)`;
    return true;
  }

  // Delete key or pattern
  async del(patternOrKey) {
    if (this.isConnected && this.client) {
      try {
        if (patternOrKey.includes('*')) {
          const keys = await this.client.keys(patternOrKey);
          if (keys.length > 0) {
            await this.client.del(...keys);
          }
        } else {
          await this.client.del(patternOrKey);
        }
        this.stats.lastAction = `Invalidated key: ${patternOrKey}`;
        return true;
      } catch (err) { }
    }

    // Memory store
    if (patternOrKey.includes('*')) {
      const escaped = patternOrKey.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      const regex = new RegExp(`^${escaped}$`);
      for (const k of this.memoryStore.keys()) {
        if (regex.test(k)) {
          this.memoryStore.delete(k);
          this.memoryTTL.delete(k);
        }
      }
    } else {
      this.memoryStore.delete(patternOrKey);
      this.memoryTTL.delete(patternOrKey);
    }
    this.stats.lastAction = `Invalidated key: ${patternOrKey}`;
    return true;
  }

  async quit() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch (err) {
        this.client.disconnect();
      }
    }
  }

  // Clear all cached items
  async flushAll() {
    if (this.isConnected && this.client) {
      try {
        await this.client.flushall();
      } catch (err) { }
    }
    this.memoryStore.clear();
    this.memoryTTL.clear();
    this.stats.lastAction = 'Flushed all cached keys';
    return true;
  }

  // Get active keys list
  async getKeys() {
    let keyList = [];
    if (this.isConnected && this.client) {
      try {
        const rawKeys = await this.client.keys('*');
        for (const k of rawKeys) {
          const ttl = await this.client.ttl(k);
          keyList.push({
            key: k,
            ttl: ttl > 0 ? ttl : 'No TTL',
            type: 'redis',
          });
        }
        return keyList;
      } catch (err) { }
    }

    // Memory store keys
    const now = Date.now();
    for (const [k, exp] of this.memoryTTL.entries()) {
      if (now <= exp) {
        keyList.push({
          key: k,
          ttl: Math.round((exp - now) / 1000),
          type: 'memory',
        });
      } else {
        this.memoryStore.delete(k);
        this.memoryTTL.delete(k);
      }
    }
    return keyList;
  }

  // Get system & performance stats
  async getStats() {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? Math.round((this.stats.hits / totalRequests) * 100) : 0;
    const keys = await this.getKeys();

    let memoryUsed = 'N/A';
    if (this.isConnected && this.client) {
      try {
        const info = await this.client.info('memory');
        const match = info.match(/used_memory_human:(.+)/);
        if (match) memoryUsed = match[1].trim();
      } catch (err) { }
    } else {
      let bytes = 0;
      for (const val of this.memoryStore.values()) {
        bytes += val.length * 2;
      }
      memoryUsed = bytes > 1024 ? `${(bytes / 1024).toFixed(2)} KB` : `${bytes} B`;
    }

    return {
      status: this.isConnected ? 'Connected' : 'Active (In-Memory Engine)',
      mode: this.mode,
      isConnected: this.isConnected,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: `${hitRate}%`,
      totalRequests,
      keysCount: keys.length,
      keys,
      memoryUsed,
      lastAction: this.stats.lastAction,
      uptime: process.uptime(),
    };
  }
}

const cacheService = new CacheService();
export default cacheService;

