const { App, LogLevel } = require('@slack/bolt');
const config = require('./config');
const logger = require('./utils/logger');

// command handlers
const { handleFeedback } = require('./commands/feedback');
const { handleRecognize } = require('./commands/recognize');
const { handleWorkload } = require('./commands/workload');
const { handleSchedule } = require('./commands/schedule');
const { handleAsk } = require('./commands/ask');

// event handlers
const { handleMention } = require('./events/message');
const { handleAppHome } = require('./events/appHome');

// activity tracking — we listen to messages to update the activity cache
const { upsertActivity } = require('./db/queries');
const { todayString } = require('./utils/helpers');

function createSlackApp() {
  const appOptions = {
    token: config.slack.botToken,
    signingSecret: config.slack.signingSecret,
    logLevel: config.app.isDev ? LogLevel.DEBUG : LogLevel.ERROR,
    // custom logger so we use winston instead of console
    logger: {
      debug: (...msgs) => logger.debug(msgs.join(' ')),
      info: (...msgs) => logger.info(msgs.join(' ')),
      warn: (...msgs) => logger.warn(msgs.join(' ')),
      error: (...msgs) => logger.error(msgs.join(' ')),
      setLevel: () => {},
      getLevel: () => config.app.isDev ? 'debug' : 'error',
    },
  };

  // Socket Mode if SLACK_APP_TOKEN is set — great for local dev without ngrok
  if (config.slack.appToken) {
    appOptions.socketMode = true;
    appOptions.appToken = config.slack.appToken;
  }

  const app = new App(appOptions);

  // --- SLASH COMMANDS ---
  app.command('/tp-feedback', handleFeedback);
  app.command('/recognize', handleRecognize);
  app.command('/workload', handleWorkload);
  app.command('/schedule-1on1', handleSchedule);
  app.command('/ask', handleAsk);

  // --- EVENTS ---

  // respond when someone @mentions the bot
  app.event('app_mention', handleMention);

  // render the App Home tab
  app.event('app_home_opened', handleAppHome);

  // passively track message activity for workload summaries
  // we only count messages the user sends (not every message in the channel)
  app.event('message', async ({ event }) => {
    // skip bots, deleted messages, etc.
    if (event.bot_id || event.subtype || !event.user) {
      return;
    }

    try {
      // we'd normally get the team_id from context but it's not always in message events
      // so we track it per-channel and associate with user — good enough for workload
      upsertActivity(event.user, event.team || 'unknown', event.channel, todayString(), 1, 0);
    } catch (_) {
      // don't crash on tracking errors — it's non-critical
    }
  });

  // global error handler — catches anything that slips through command handlers
  app.error(async error => {
    logger.error('Slack app error:', error);
  });

  return app;
}

module.exports = { createSlackApp };
