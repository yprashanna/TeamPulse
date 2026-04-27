const { getFeedbackForUser, getRecentRecognitions, getPendingOneOnOnes } = require('../db/queries');
const logger = require('../utils/logger');

/**
 * Renders the App Home tab when a user opens it
 * This is the bot's personal dashboard for each user
 */
async function handleAppHome({ event, client }) {
  const userId = event.user;

  // app_home_opened fires for DMs too — we only want the Home tab
  if (event.tab !== 'home') {
    return;
  }

  try {
    // we need the workspace ID — grab it from the auth info
    const authInfo = await client.auth.test();
    const workspaceId = authInfo.team_id;

    const myFeedback = getFeedbackForUser(userId, workspaceId);
    const recentRecognitions = getRecentRecognitions(workspaceId, 5);
    const pendingMeetings = getPendingOneOnOnes(userId, workspaceId);

    const feedbackBlocks =
      myFeedback.length === 0
        ? [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: '_No feedback received yet. Ask your teammates to try `/tp-feedback @you`!_',
              },
            },
          ]
        : myFeedback.slice(0, 5).map(f => ({
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `💬 _"${f.message}"_\n_Received: ${new Date(f.created_at).toLocaleDateString()}_`,
            },
          }));

    const recognitionBlocks =
      recentRecognitions.length === 0
        ? [
            {
              type: 'section',
              text: { type: 'mrkdwn', text: '_No recognitions yet. Be the first with `/recognize`!_' },
            },
          ]
        : recentRecognitions.map(r => ({
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `🏆 <@${r.from_user_id}> recognized <@${r.to_user_id}>: _"${r.message.slice(0, 80)}${r.message.length > 80 ? '...' : ''}"_`,
            },
          }));

    await client.views.publish({
      user_id: userId,
      view: {
        type: 'home',
        blocks: [
          {
            type: 'header',
            text: { type: 'plain_text', text: '👋 Welcome to TeamPulse!' },
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: 'Your AI-powered workspace intelligence hub. Use the commands below in any channel.',
            },
          },
          { type: 'divider' },
          {
            type: 'header',
            text: { type: 'plain_text', text: '📬 Your Anonymous Feedback' },
          },
          ...feedbackBlocks,
          { type: 'divider' },
          {
            type: 'header',
            text: { type: 'plain_text', text: '🏆 Recent Recognitions' },
          },
          ...recognitionBlocks,
          { type: 'divider' },
          {
            type: 'header',
            text: { type: 'plain_text', text: '⚡ Available Commands' },
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text:
                '• `/tp-feedback @user <message>` — Send anonymous feedback\n' +
                '• `/recognize @user <message>` — Publicly recognize someone\n' +
                '• `/workload` — Get your AI workload summary\n' +
                '• `/ask <question>` — Ask about team norms and policies\n' +
                '• `/schedule-1on1 @user` — Schedule a 1:1 meeting\n\n' +
                'Or just *@mention me* in any channel to chat!',
            },
          },
          ...(pendingMeetings.length > 0
            ? [
                { type: 'divider' },
                {
                  type: 'header',
                  text: { type: 'plain_text', text: '📅 Pending 1:1 Requests' },
                },
                ...pendingMeetings.map(m => ({
                  type: 'section',
                  text: {
                    type: 'mrkdwn',
                    text: `📅 1:1 between <@${m.requester_id}> and <@${m.target_user_id}> — _Pending_`,
                  },
                })),
              ]
            : []),
        ],
      },
    });
  } catch (err) {
    logger.error('App Home render error:', err.message);
  }
}

module.exports = { handleAppHome };
