/**
 * Extract Slack user ID from a mention string like <@U12345678>
 * slack's API is inconsistent about whether you get the mention string or the raw ID
 */
function extractUserId(mention) {
  if (!mention) {
    return null;
  }
  // handles <@U123>, <@U123|username>, or just U123
  const match = mention.match(/<@([UW][A-Z0-9]+)(?:\|[^>]+)?>/);
  if (match) {
    return match[1];
  }
  // if it's already a raw user ID
  if (/^[UW][A-Z0-9]+$/.test(mention)) {
    return mention;
  }
  return null;
}

/**
 * Format a Slack user mention from a user ID
 */
function mentionUser(userId) {
  return `<@${userId}>`;
}

/**
 * Get today's date in YYYY-MM-DD format (for activity cache)
 */
function todayString() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Truncate a string to a max length, adding "..." if needed
 * useful for keeping AI responses from blowing up block limits
 */
function truncate(str, maxLen = 2900) {
  if (!str || str.length <= maxLen) {
    return str;
  }
  return str.slice(0, maxLen - 3) + '...';
}

/**
 * Simple sleep utility for retry logic
 */
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Parse the text after a slash command, extracting @mention and remaining message
 * e.g. "/tp-feedback @john great work!" => { userId: "U123", message: "great work!" }
 */
function parseCommandArgs(text) {
  if (!text || !text.trim()) {
    return { userId: null, message: null };
  }

  const parts = text.trim().split(/\s+/);
  const firstPart = parts[0];
  const userId = extractUserId(firstPart);

  if (userId) {
    const message = parts.slice(1).join(' ').trim();
    return { userId, message: message || null };
  }

  // no mention, everything is the message
  return { userId: null, message: text.trim() };
}

module.exports = { extractUserId, mentionUser, todayString, truncate, sleep, parseCommandArgs };
