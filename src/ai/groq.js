const Groq = require('groq-sdk');
const config = require('../config');
const logger = require('../utils/logger');

// groq's free tier is generously fast — LLaMA3 70B hits like 500+ tokens/sec
const groq = new Groq({ apiKey: config.groq.apiKey });

/**
 * Core completion function — all AI calls go through here
 * @param {string} systemPrompt
 * @param {string} userMessage
 * @param {object} options - max_tokens, temperature, etc.
 */
async function complete(systemPrompt, userMessage, options = {}) {
  const { maxTokens = 800, temperature = 0.7 } = options;

  try {
    const response = await groq.chat.completions.create({
      model: config.groq.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      max_tokens: maxTokens,
      temperature,
    });

    const text = response.choices[0]?.message?.content;
    if (!text) {
      throw new Error('Groq returned an empty response');
    }

    logger.debug(`Groq response: ${text.slice(0, 100)}...`);
    return text.trim();
  } catch (err) {
    // groq throws a structured error on rate limit
    if (err.status === 429) {
      const rateErr = new Error('Groq rate limit reached');
      rateErr.code = 'GROQ_RATE_LIMIT';
      throw rateErr;
    }

    logger.error('Groq API error:', err.message);
    throw err;
  }
}

/**
 * Multi-turn conversation — takes a messages array directly
 * used for the natural conversation flow in channels
 */
async function completeWithHistory(systemPrompt, messages, options = {}) {
  const { maxTokens = 600, temperature = 0.7 } = options;

  try {
    const response = await groq.chat.completions.create({
      model: config.groq.model,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: maxTokens,
      temperature,
    });

    return response.choices[0]?.message?.content?.trim() || '';
  } catch (err) {
    if (err.status === 429) {
      const rateErr = new Error('Groq rate limit reached');
      rateErr.code = 'GROQ_RATE_LIMIT';
      throw rateErr;
    }
    throw err;
  }
}

module.exports = { complete, completeWithHistory };
