/**
 * AI module tests — mocks Groq so tests don't hit the actual API
 */

jest.mock('../src/config', () => ({
  db: { path: ':memory:' },
  app: { isDev: true, port: 3000, env: 'test' },
  slack: { botToken: 'xoxb-test', signingSecret: 'test-secret', appToken: null },
  groq: { apiKey: 'gsk_test', model: 'llama3-8b-8192' },
  dashboard: { password: 'test123' },
  rateLimit: { max: 10, windowMs: 60000 },
}));

jest.mock('../src/utils/logger', () => ({
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

// mock the groq-sdk so we don't need a real API key in CI
jest.mock('groq-sdk', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn().mockResolvedValue({
          choices: [{ message: { content: 'Mocked AI response' } }],
        }),
      },
    },
  }));
});

const { complete, completeWithHistory } = require('../src/ai/groq');
const { addMessage, getHistory, clearHistory } = require('../src/ai/context');
const prompts = require('../src/ai/prompts');

describe('Groq AI client', () => {
  test('complete() returns a string', async () => {
    const result = await complete('You are helpful.', 'Hello');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  test('completeWithHistory() accepts message array', async () => {
    const history = [{ role: 'user', content: 'Hi there' }];
    const result = await completeWithHistory('You are helpful.', history);
    expect(typeof result).toBe('string');
  });
});

describe('Conversation Context', () => {
  const channel = 'C_TEST';
  const user = 'U_TEST';

  beforeEach(() => {
    clearHistory(channel, user);
  });

  test('starts with empty history', () => {
    const history = getHistory(channel, user);
    expect(history).toEqual([]);
  });

  test('adds messages and retrieves them', () => {
    addMessage(channel, user, 'user', 'Hello bot');
    addMessage(channel, user, 'assistant', 'Hello human');

    const history = getHistory(channel, user);
    expect(history.length).toBe(2);
    expect(history[0].role).toBe('user');
    expect(history[1].role).toBe('assistant');
  });

  test('trims history to MAX_HISTORY', () => {
    // add 15 messages (max is 10)
    for (let i = 0; i < 15; i++) {
      addMessage(channel, user, 'user', `Message ${i}`);
    }

    const history = getHistory(channel, user);
    expect(history.length).toBeLessThanOrEqual(10);
    // should keep the most recent ones
    expect(history[history.length - 1].content).toBe('Message 14');
  });

  test('clearHistory removes conversation', () => {
    addMessage(channel, user, 'user', 'Test message');
    clearHistory(channel, user);
    expect(getHistory(channel, user)).toEqual([]);
  });
});

describe('Prompt Templates', () => {
  test('workloadSummary returns system and user prompts', () => {
    const p = prompts.workloadSummary('Alice', []);
    expect(p).toHaveProperty('system');
    expect(p).toHaveProperty('user');
    expect(p.user).toContain('Alice');
  });

  test('answerFromDocs includes question in prompt', () => {
    const p = prompts.answerFromDocs('What is our vacation policy?', []);
    expect(p.user).toContain('vacation policy');
    expect(p.user).toContain('No documents have been uploaded');
  });

  test('answerFromDocs includes document content', () => {
    const docs = [{ name: 'Policy', content: 'You get 15 PTO days.' }];
    const p = prompts.answerFromDocs('How many PTO days?', docs);
    expect(p.user).toContain('15 PTO days');
  });

  test('formatRecognition includes both user names', () => {
    const p = prompts.formatRecognition('Alice', 'Bob', 'great work');
    expect(p.user).toContain('Alice');
    expect(p.user).toContain('Bob');
  });
});
