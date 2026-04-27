// In-memory conversation history for natural chat flow
// Map of channelId:userId -> [ {role, content}, ... ]
// This is intentionally ephemeral — resets on restart, which is fine for a bot

const MAX_HISTORY = 10; // keep last N messages per conversation
const TTL_MS = 30 * 60 * 1000; // 30 min of inactivity clears the context

const conversations = new Map();

function getConversationKey(channelId, userId) {
  return `${channelId}:${userId}`;
}

function addMessage(channelId, userId, role, content) {
  const key = getConversationKey(channelId, userId);
  const existing = conversations.get(key) || { messages: [], lastActive: Date.now() };

  existing.messages.push({ role, content });
  existing.lastActive = Date.now();

  // trim to max history — keep the conversation from ballooning the prompt
  if (existing.messages.length > MAX_HISTORY) {
    existing.messages = existing.messages.slice(-MAX_HISTORY);
  }

  conversations.set(key, existing);
}

function getHistory(channelId, userId) {
  const key = getConversationKey(channelId, userId);
  const entry = conversations.get(key);
  if (!entry) {
    return [];
  }
  return entry.messages;
}

function clearHistory(channelId, userId) {
  const key = getConversationKey(channelId, userId);
  conversations.delete(key);
}

// clean up stale conversations every 15 minutes
setInterval(() => {
  const now = Date.now();
  let cleared = 0;
  for (const [key, entry] of conversations.entries()) {
    if (now - entry.lastActive > TTL_MS) {
      conversations.delete(key);
      cleared++;
    }
  }
  if (cleared > 0) {
    // using process.stdout to avoid circular dep with logger
    process.stdout.write(`[context] Cleared ${cleared} stale conversations\n`);
  }
}, 15 * 60 * 1000);

module.exports = { addMessage, getHistory, clearHistory };
