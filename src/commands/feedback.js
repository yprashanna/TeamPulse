const { checkRateLimit } = require('../middleware/rateLimiter');
const { saveFeedback, getFeedbackForUser, logCommand } = require('../db/queries');
const { parseCommandArgs, mentionUser } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * /tp-feedback @user <message>
 * Sends anonymous feedback to a teammate via a DM from the bot
 */
async function handleFeedback({ command, ack, respond, client }) {
  await ack();

  const { user_id: userId, team_id: workspaceId, text } = command;

  const rateCheck = checkRateLimit(userId, workspaceId);
  if (!rateCheck.allowed) {
    await respond({
      text: `⏱️ Slow down! You're sending commands too fast. Try again in ${rateCheck.retryAfterSec} seconds.`,
      response_type: 'ephemeral',
    });
    return;
  }

  const { userId: targetUserId, message } = parseCommandArgs(text);

  if (!targetUserId || !message) {
    await respond({
      text: '❌ Usage: `/tp-feedback @username Your feedback message here`\n\nExample: `/tp-feedback @alice Great work on the presentation yesterday!`',
      response_type: 'ephemeral',
    });
    return;
  }

  if (targetUserId === userId) {
    await respond({
      text: "🤔 You can't send feedback to yourself... but A for effort.",
      response_type: 'ephemeral',
    });
    return;
  }

  try {
    // save to db — notice we DO store from_user_id internally (for abuse prevention)
    // but we never expose it to the recipient
    saveFeedback(userId, targetUserId, message, workspaceId);
    logCommand(userId, workspaceId, 'feedback');

    // DM the recipient — bot sends it so it's anonymous from the user's perspective
    await client.chat.postMessage({
      channel: targetUserId, // slack's API is weird about this — channel = user ID for DMs
      text: `📬 *You received anonymous feedback:*\n\n_"${message}"_\n\n_Use \`/tp-feedback @you\` yourself to give feedback to others._`,
    });

    await respond({
      text: `✅ Your anonymous feedback has been delivered to ${mentionUser(targetUserId)}.`,
      response_type: 'ephemeral',
    });
  } catch (err) {
    logger.error('feedback command error:', err.message);
    await respond({
      text: '❌ Failed to send feedback. Make sure the bot can DM that user.',
      response_type: 'ephemeral',
    });
  }
}

/**
 * Allow users to check feedback they've received
 * This gets called from app home or a separate slash command
 */
async function getMyFeedback(userId, workspaceId) {
  const items = getFeedbackForUser(userId, workspaceId);
  return items;
}

module.exports = { handleFeedback, getMyFeedback };
