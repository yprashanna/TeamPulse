const { checkRateLimit } = require('../middleware/rateLimiter');
const { getDocumentsForWorkspace, logCommand } = require('../db/queries');
const { complete } = require('../ai/groq');
const { truncate } = require('../utils/helpers');
const prompts = require('../ai/prompts');
const logger = require('../utils/logger');

/**
 * /ask <question>
 * Answers questions about team norms and company policies from uploaded docs.
 * Falls back to general knowledge if no docs are uploaded.
 */
async function handleAsk({ command, ack, respond }) {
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

  const question = text?.trim();
  if (!question) {
    await respond({
      text: '❌ Usage: `/ask <your question>`\n\nExample: `/ask What is our vacation policy?`\n\nAdmins can upload docs to give me context via the dashboard.',
      response_type: 'ephemeral',
    });
    return;
  }

  // let user know we're thinking
  await respond({
    text: '🤔 Looking that up...',
    response_type: 'ephemeral',
  });

  try {
    const documents = getDocumentsForWorkspace(workspaceId);

    logCommand(userId, workspaceId, 'ask');

    const promptData = prompts.answerFromDocs(question, documents);
    const answer = await complete(promptData.system, promptData.user, {
      maxTokens: 600,
      temperature: 0.3, // lower temp for factual Q&A
    });

    const docNote =
      documents.length === 0
        ? '\n\n_💡 Tip: Admins can upload company docs via the TeamPulse dashboard to get better, policy-specific answers._'
        : `\n\n_📚 Based on ${documents.length} uploaded document${documents.length !== 1 ? 's' : ''}_`;

    await respond({
      text: `❓ *${question}*\n\n${truncate(answer)}${docNote}`,
      response_type: 'ephemeral',
      replace_original: true,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `❓ *${question}*`,
          },
        },
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: truncate(answer),
          },
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text:
                documents.length === 0
                  ? `_No documents uploaded yet — admin can add them via the TeamPulse dashboard_`
                  : `_Based on ${documents.length} uploaded document${documents.length !== 1 ? 's' : ''} • Only visible to you_`,
            },
          ],
        },
      ],
    });
  } catch (err) {
    logger.error('ask command error:', err.message);
    const errMsg =
      err.code === 'GROQ_RATE_LIMIT'
        ? '⏳ The AI is busy right now. Try again in 30 seconds.'
        : '❌ Failed to get an answer. Please try again.';
    await respond({ text: errMsg, response_type: 'ephemeral', replace_original: true });
  }
}

module.exports = { handleAsk };
