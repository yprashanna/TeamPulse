const winston = require('winston');
const config = require('../config');

const logger = winston.createLogger({
  level: config.app.isDev ? 'debug' : 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    config.app.isDev
      ? winston.format.combine(winston.format.colorize(), winston.format.simple())
      : winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    // write errors to a file in production
    ...(config.app.isDev
      ? []
      : [new winston.transports.File({ filename: 'logs/error.log', level: 'error' })]),
  ],
});

module.exports = logger;
