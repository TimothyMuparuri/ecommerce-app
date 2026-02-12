import { Request, Response, NextFunction } from "express";
import NodeCache from "node-cache";

// Create cache instance with default TTL of 5 minutes
const cache = new NodeCache({
  stdTTL: 300, // 5 minutes
  checkperiod: 60, // Check for expired keys every minute
  useClones: false, // Don't clone objects for better performance
});

interface CacheOptions {
  ttl?: number; // Time to live in seconds
  key?: string; // Custom cache key
  skipCache?: boolean; // Skip caching for this request
}

// Middleware factory for caching responses
export const cacheMiddleware = (options: CacheOptions = {}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Skip caching for non-GET requests or if explicitly disabled
    if (req.method !== "GET" || options.skipCache) {
      return next();
    }

    // Generate cache key
    const cacheKey =
      options.key || `${req.originalUrl}${JSON.stringify(req.query)}`;

    // Check if response is cached
    const cachedResponse = cache.get(cacheKey);
    if (cachedResponse) {
      res.set("X-Cache", "HIT");
      return res.json(cachedResponse);
    }

    // Store original json method
    const originalJson = res.json;

    // Override json method to cache response
    res.json = function (data: any) {
      // Cache successful responses only
      if (res.statusCode === 200) {
        const ttl = options.ttl || 300; // Default 5 minutes
        cache.set(cacheKey, data, ttl);
        res.set("X-Cache", "MISS");
      }

      // Call original json method
      return originalJson.call(this, data);
    };

    next();
  };
};

// Cache invalidation helpers
export const invalidateCache = (pattern: string) => {
  const keys = cache.keys();
  const keysToDelete = keys.filter((key) => key.includes(pattern));
  keysToDelete.forEach((key) => cache.del(key));
};

export const clearCache = () => {
  cache.flushAll();
};

// Cache statistics
export const getCacheStats = () => {
  return {
    keys: cache.keys().length,
    hits: cache.getStats().hits,
    misses: cache.getStats().misses,
    ksize: cache.getStats().ksize,
    vsize: cache.getStats().vsize,
  };
};

export default cache;
