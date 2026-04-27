const logger = require('../utils/logger');

/**
 * Wraps a Slack command handler with consistent error handling.
 * Slack needs a response within 3 seconds or it shows an error to the user,
 * so we always ack() first and handle the rest async.
 */
function withErrorHandling(handlerFn) {
  return async args => {
    try {
      await handlerFn(args);
    } catch (err) {
      logger.error(`Command handler error: ${err.message}`, {
        stack: err.stack,
        command: args.command?.command,
        userId: args.command?.user_id,
      });

      // try to send a user-friendly error message back to slack
      try {
        const respondFn = args.respond || args.say;
        if (respondFn) {
          await respondFn({
            text: `Something went wrong processing your request. ${
              err.code === 'GROQ_RATE_LIMIT'
                ? 'The AI is a bit busy right now — try again in a moment.'
                : 'Please try again or contact your workspace admin.'
            }`,
            response_type: 'ephemeral',
          });
        }
      } catch (respondErr) {
        logger.error('Failed to send error response to Slack:', respondErr.message);
      }
    }
  };
}

module.exports = { withErrorHandling };
