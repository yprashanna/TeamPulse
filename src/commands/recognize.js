const { checkRateLimit } = require('../middleware/rateLimiter');
const { saveRecognition, logCommand } = require('../db/queries');
const { parseCommandArgs, mentionUser } = require('../utils/helpers');
const { complete } = require('../ai/groq');
const prompts = require('../ai/prompts');
const logger = require('../utils/logger');

/**
 * /recognize @user <message>
 * Publicly recognizes someone's work in the channel where it's called
 */
async function handleRecognize({ command, ack, respond, say, client }) {
  await ack();

  const { user_id: userId, team_id: workspaceId, channel_id: channelId, text } = command;

  const rateCheck = checkRateLimit(userId, workspaceId);
  if (!rateCheck.allowed) {
    await respond({
      text: `⏱️ Too many requests! Try again in ${rateCheck.retryAfterSec} seconds.`,
      response_type: 'ephemeral',
    });
    return;
  }

  const { userId: targetUserId, message } = parseCommandArgs(text);

  if (!targetUserId || !message) {
    await respond({
      text: '❌ Usage: `/recognize @username What they did`\n\nExample: `/recognize @bob Stayed late to fix the deployment issue — saved the launch!`',
      response_type: 'ephemeral',
    });
    return;
  }

  if (targetUserId === userId) {
    await respond({
      text: "😅 You can't recognize yourself (that's called a LinkedIn post).",
      response_type: 'ephemeral',
    });
    return;
  }

  try {
    // get the sender's display name for the AI prompt
    const senderInfo = await client.users.info({ user: userId });
    const senderName = senderInfo.user?.profile?.display_name || senderInfo.user?.real_name || 'A teammate';

    const recipientInfo = await client.users.info({ user: targetUserId });
    const recipientName =
      recipientInfo.user?.profile?.display_name || recipientInfo.user?.real_name || mentionUser(targetUserId);

    // let the AI write a slightly more polished version of the recognition
    const promptData = prompts.formatRecognition(senderName, recipientName, message);
    const aiMessage = await complete(promptData.system, promptData.user, {
      maxTokens: 150,
      temperature: 0.8,
    });

    // save to DB
    saveRecognition(userId, targetUserId, message, channelId, workspaceId);
    logCommand(userId, workspaceId, 'recognize');

    // post publicly in the channel — this is the whole point
    await say({
      text: aiMessage,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: aiMessage,
          },
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `🏆 Recognized by ${mentionUser(userId)} via TeamPulse`,
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error('recognize command error:', err.message);
    await respond({
      text: '❌ Something went wrong. The recognition was saved but the announcement failed.',
      response_type: 'ephemeral',
    });
  }
}

module.exports = { handleRecognize };
