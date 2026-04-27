const config = require('../config');
const logger = require('../utils/logger');

// in-memory rate limiter — no Redis needed for demo/team scale
// simple Map of userId -> { count, resetAt }
// this resets when the server restarts which is fine for our use case
const store = new Map();

function getRateLimitKey(userId, workspaceId) {
  return `${workspaceId}:${userId}`;
}

function checkRateLimit(userId, workspaceId) {
  const key = getRateLimitKey(userId, workspaceId);
  const now = Date.now();
  const windowMs = config.rateLimit.windowMs;
  const max = config.rateLimit.max;

  const entry = store.get(key);

  if (!entry || now >= entry.resetAt) {
    // fresh window
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: max - 1 };
  }

  if (entry.count >= max) {
    const retryAfterSec = Math.ceil((entry.resetAt - now) / 1000);
    logger.debug(`Rate limit hit for user ${userId} in workspace ${workspaceId}`);
    return { allowed: false, retryAfterSec };
  }

  entry.count += 1;
  return { allowed: true, remaining: max - entry.count };
}

// clean up expired entries every 5 minutes so the Map doesn't grow forever
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  for (const [key, entry] of store.entries()) {
    if (now >= entry.resetAt) {
      store.delete(key);
      cleaned++;
    }
  }
  if (cleaned > 0) {
    logger.debug(`Rate limiter: cleaned ${cleaned} expired entries`);
  }
}, 5 * 60 * 1000);

/**
 * Middleware-style wrapper for Slack commands
 * Usage: const result = checkRateLimit(userId, workspaceId);
 */
function rateLimitMiddleware(userId, workspaceId) {
  return checkRateLimit(userId, workspaceId);
}

// expose store size for dashboard/health checks
function getStoreSize() {
  return store.size;
}

module.exports = { checkRateLimit, rateLimitMiddleware, getStoreSize };
