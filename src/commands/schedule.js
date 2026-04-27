const { checkRateLimit } = require('../middleware/rateLimiter');
const { saveOneOnOne, logCommand } = require('../db/queries');
const { parseCommandArgs, mentionUser } = require('../utils/helpers');
const { complete } = require('../ai/groq');
const prompts = require('../ai/prompts');
const logger = require('../utils/logger');

/**
 * /schedule-1on1 @user
 * Suggests meeting times and notifies the other user
 */
async function handleSchedule({ command, ack, respond, client }) {
  await ack();

  const { user_id: userId, team_id: workspaceId, text } = command;

  const rateCheck = checkRateLimit(userId, workspaceId);
  if (!rateCheck.allowed) {
    await respond({
      text: `⏱️ Too many requests! Try again in ${rateCheck.retryAfterSec} seconds.`,
      response_type: 'ephemeral',
    });
    return;
  }

  const { userId: targetUserId } = parseCommandArgs(text);

  if (!targetUserId) {
    await respond({
      text: '❌ Usage: `/schedule-1on1 @username`\n\nExample: `/schedule-1on1 @sarah`',
      response_type: 'ephemeral',
    });
    return;
  }

  if (targetUserId === userId) {
    await respond({
      text: "🤔 Scheduling a 1:1 with yourself? That's just journaling.",
      response_type: 'ephemeral',
    });
    return;
  }

  try {
    const [senderInfo, recipientInfo] = await Promise.all([
      client.users.info({ user: userId }),
      client.users.info({ user: targetUserId }),
    ]);

    const senderName =
      senderInfo.user?.profile?.display_name || senderInfo.user?.real_name || 'A teammate';
    const recipientName =
      recipientInfo.user?.profile?.display_name || recipientInfo.user?.real_name || 'you';

    // ask the AI for suggested time slots
    const promptData = prompts.suggestMeetingTimes(senderName, recipientName);
    const timeSuggestions = await complete(promptData.system, promptData.user, {
      maxTokens: 250,
      temperature: 0.5,
    });

    // save the request to DB
    saveOneOnOne(userId, targetUserId, workspaceId, null);
    logCommand(userId, workspaceId, 'schedule-1on1');

    // notify the target user via DM
    await client.chat.postMessage({
      channel: targetUserId,
      text: `📅 *${senderName} wants to schedule a 1:1 with you!*\n\n*Suggested times:*\n${timeSuggestions}\n\nReply to ${mentionUser(userId)} directly to confirm a time.`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `📅 *${senderName} wants to schedule a 1:1 with you!*`,
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*AI-suggested time slots:*\n${timeSuggestions}`,
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `Reply to ${mentionUser(userId)} directly to confirm a time that works for you.`,
          },
        },
      ],
    });

    await respond({
      text: `✅ *1:1 request sent to ${mentionUser(targetUserId)}!*\n\n*Suggested time slots I shared with them:*\n${timeSuggestions}`,
      response_type: 'ephemeral',
    });
  } catch (err) {
    logger.error('schedule-1on1 command error:', err.message);
    const errMsg =
      err.code === 'GROQ_RATE_LIMIT'
        ? '⏳ The AI is busy right now. Try again in 30 seconds.'
        : '❌ Failed to send the 1:1 request. Make sure the bot can DM that user.';
    await respond({ text: errMsg, response_type: 'ephemeral' });
  }
}

module.exports = { handleSchedule };
