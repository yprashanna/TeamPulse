require('dotenv').config();

// validate that we have the critical stuff before starting
const required = ['SLACK_BOT_TOKEN', 'SLACK_SIGNING_SECRET', 'GROQ_API_KEY'];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(
      `Missing required env var: ${key}\nCopy .env.example to .env and fill it in.`
    );
  }
}

const config = {
  slack: {
    botToken: process.env.SLACK_BOT_TOKEN,
    signingSecret: process.env.SLACK_SIGNING_SECRET,
    appToken: process.env.SLACK_APP_TOKEN, // optional — only for socket mode
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY,
    // llama3-8b is fast as hell on groq's free tier. switch to 70b if you want smarter responses
    model: process.env.GROQ_MODEL || 'llama3-8b-8192',
  },
  app: {
    port: parseInt(process.env.PORT || '3000', 10),
    env: process.env.NODE_ENV || 'development',
    isDev: process.env.NODE_ENV !== 'production',
  },
  db: {
    path: process.env.DB_PATH || './data/teampulse.db',
  },
  dashboard: {
    password: process.env.DASHBOARD_PASSWORD || 'changeme123',
  },
  rateLimit: {
    max: parseInt(process.env.RATE_LIMIT_MAX || '10', 10),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  },
};

module.exports = config;
