const { completeWithHistory } = require('../ai/groq');
const { addMessage, getHistory } = require('../ai/context');
const { checkRateLimit } = require('../middleware/rateLimiter');
const { truncate } = require('../utils/helpers');
const prompts = require('../ai/prompts');
const logger = require('../utils/logger');

/**
 * Handle @mentions of the bot in channels
 * Provides context-aware conversational AI responses
 */
async function handleMention({ event, say, client }) {
  const { user: userId, text, channel: channelId, team: workspaceId } = event;

  // ignore messages from bots (including ourselves) to avoid loops
  if (event.bot_id || event.subtype === 'bot_message') {
    return;
  }

  const rateCheck = checkRateLimit(userId, workspaceId || 'default');
  if (!rateCheck.allowed) {
    await say({
      text: `⏱️ <@${userId}> Slow down! Try again in ${rateCheck.retryAfterSec} seconds.`,
      thread_ts: event.thread_ts || event.ts,
    });
    return;
  }

  // strip the bot mention from the message text
  // the mention looks like <@U12345678> in the raw text
  const cleanText = text.replace(/<@[UW][A-Z0-9]+>/g, '').trim();

  if (!cleanText) {
    await say({
      text: `Hey <@${userId}>! 👋 I'm TeamPulse. Try asking me something or use one of these commands:\n• \`/tp-feedback @user <message>\`\n• \`/recognize @user <message>\`\n• \`/workload\`\n• \`/ask <question>\`\n• \`/schedule-1on1 @user\``,
      thread_ts: event.thread_ts || event.ts,
    });
    return;
  }

  try {
    // get channel info for context — helps the AI give more relevant answers
    let channelContext = '';
    try {
      const channelInfo = await client.conversations.info({ channel: channelId });
      const channelName = channelInfo.channel?.name;
      if (channelName) {
        channelContext = `You're in the #${channelName} channel.`;
      }
    } catch (_) {
      // channel info is nice to have but not critical
    }

    // build up conversation history
    addMessage(channelId, userId, 'user', cleanText);
    const history = getHistory(channelId, userId);

    const systemPrompt = prompts.channelMention(cleanText, channelContext).system;
    const aiResponse = await completeWithHistory(systemPrompt, history, {
      maxTokens: 500,
      temperature: 0.7,
    });

    // save the assistant response to history too
    addMessage(channelId, userId, 'assistant', aiResponse);

    await say({
      text: truncate(aiResponse, 3000),
      thread_ts: event.thread_ts || event.ts, // reply in thread if already in one
    });
  } catch (err) {
    logger.error('mention handler error:', err.message);

    if (err.code === 'GROQ_RATE_LIMIT') {
      await say({
        text: `⏳ <@${userId}> The AI is a bit busy right now — try again in 30 seconds.`,
        thread_ts: event.thread_ts || event.ts,
      });
    } else {
      await say({
        text: `<@${userId}> Sorry, something went wrong on my end. Try again in a moment!`,
        thread_ts: event.thread_ts || event.ts,
      });
    }
  }
}

module.exports = { handleMention };
