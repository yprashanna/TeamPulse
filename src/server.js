const express = require('express');
const { setupDatabase } = require('./db/setup');
const { createSlackApp } = require('./app');
const dashboardRoutes = require('./dashboard/routes');
const config = require('./config');
const logger = require('./utils/logger');

async function start() {
  // db first — everything else depends on it
  logger.info('Setting up database...');
  setupDatabase();

  // create the slack bolt app
  const slackApp = createSlackApp();

  // create express server for dashboard + webhooks
  const expressApp = express();
  expressApp.use(express.json({ limit: '5mb' }));
  expressApp.use(express.urlencoded({ extended: true }));

  // dashboard routes
  expressApp.use('/', dashboardRoutes);

  // if NOT using socket mode, slack sends events via HTTP
  // bolt's express receiver handles this — mount it at /slack
  if (!config.slack.appToken) {
    expressApp.use('/slack/events', slackApp.receiver.router);
  }

  const port = config.app.port;

  if (config.slack.appToken) {
    // socket mode — bolt manages its own connection, we just run express for dashboard
    await slackApp.start();
    logger.info('⚡ Slack bot started in Socket Mode');

    expressApp.listen(port, () => {
      logger.info(`🌐 Dashboard running at http://localhost:${port}`);
    });
  } else {
    // HTTP mode — bolt's receiver IS the express app (kinda)
    // we start the slack app which starts the receiver on the same port
    await slackApp.start(port);
    logger.info(`⚡ Slack bot + dashboard running at http://localhost:${port}`);
  }

  logger.info('🚀 TeamPulse is live!');
  logger.info(`📊 Dashboard: http://localhost:${port}`);
  logger.info(`❤️  Health: http://localhost:${port}/health`);

  // graceful shutdown
  function shutdown(signal) {
    logger.info(`${signal} received — shutting down gracefully`);
    const { closeDb } = require('./config/database');
    closeDb();
    process.exit(0);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch(err => {
  // if we can't start, log and die — let the process manager restart us
  // eslint-disable-next-line no-console
  console.error('Failed to start TeamPulse:', err);
  process.exit(1);
});
