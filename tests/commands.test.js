/**
 * Command handler tests — mocks Slack client and DB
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

jest.mock('groq-sdk', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn().mockResolvedValue({
          choices: [{ message: { content: 'AI generated response for testing' } }],
        }),
      },
    },
  }));
});

// setup db before tests
jest.mock('../src/db/setup', () => ({ setupDatabase: jest.fn() }));

// helpers to build mock slack args
function buildCommandArgs(overrides = {}) {
  const respond = jest.fn().mockResolvedValue(undefined);
  const ack = jest.fn().mockResolvedValue(undefined);
  const say = jest.fn().mockResolvedValue(undefined);
  const client = {
    users: {
      info: jest.fn().mockResolvedValue({
        user: { profile: { display_name: 'Test User' }, real_name: 'Test User' },
      }),
    },
    chat: {
      postMessage: jest.fn().mockResolvedValue({ ok: true }),
    },
    conversations: {
      info: jest.fn().mockResolvedValue({ channel: { name: 'general' } }),
    },
    auth: {
      test: jest.fn().mockResolvedValue({ team_id: 'T_TEST' }),
    },
  };

  return {
    command: {
      user_id: 'U_ALICE',
      team_id: 'T_TEST',
      channel_id: 'C_GENERAL',
      text: '',
      ...overrides.command,
    },
    ack,
    respond,
    say,
    client,
    ...overrides,
  };
}

describe('Helpers', () => {
  const { parseCommandArgs, extractUserId, mentionUser, truncate } = require('../src/utils/helpers');

  test('extractUserId parses <@U123> format', () => {
    expect(extractUserId('<@U12345678>')).toBe('U12345678');
  });

  test('extractUserId parses <@U123|username> format', () => {
    expect(extractUserId('<@U12345678|alice>')).toBe('U12345678');
  });

  test('extractUserId returns raw ID if already an ID', () => {
    expect(extractUserId('U12345678')).toBe('U12345678');
  });

  test('extractUserId returns null for invalid input', () => {
    expect(extractUserId('notanid')).toBeNull();
    expect(extractUserId(null)).toBeNull();
  });

  test('mentionUser formats correctly', () => {
    expect(mentionUser('U12345')).toBe('<@U12345>');
  });

  test('parseCommandArgs extracts userId and message', () => {
    const result = parseCommandArgs('<@U12345|alice> Great work!');
    expect(result.userId).toBe('U12345');
    expect(result.message).toBe('Great work!');
  });

  test('parseCommandArgs handles text without mention', () => {
    const result = parseCommandArgs('What is our vacation policy?');
    expect(result.userId).toBeNull();
    expect(result.message).toBe('What is our vacation policy?');
  });

  test('truncate cuts long strings', () => {
    const long = 'a'.repeat(3000);
    const result = truncate(long, 100);
    expect(result.length).toBe(100);
    expect(result.endsWith('...')).toBe(true);
  });

  test('truncate leaves short strings alone', () => {
    const short = 'hello';
    expect(truncate(short, 100)).toBe('hello');
  });
});

describe('Rate Limiter', () => {
  const { checkRateLimit } = require('../src/middleware/rateLimiter');

  test('allows requests under the limit', () => {
    const result = checkRateLimit('U_RATETEST_1', 'W_TEST');
    expect(result.allowed).toBe(true);
  });

  test('blocks requests over the limit', () => {
    const userId = 'U_RATETEST_BLOCK';
    const workspaceId = 'W_TEST';
    // exhaust the rate limit (max=10 from config mock)
    for (let i = 0; i < 10; i++) {
      checkRateLimit(userId, workspaceId);
    }
    const result = checkRateLimit(userId, workspaceId);
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSec).toBeGreaterThan(0);
  });
});

describe('/tp-feedback command', () => {
  // need to set up db for command tests
  beforeAll(() => {
    const { initDb } = require('../src/config/database');
    const { setupDatabase: realSetup } = jest.requireActual('../src/db/setup');
    // re-init with in-memory db
    try { initDb(); } catch (_) { /* already init */ }
    try { realSetup(); } catch (_) { /* schema already applied */ }
  });

  test('acks the command', async () => {
    const { handleFeedback } = require('../src/commands/feedback');
    const args = buildCommandArgs({
      command: { text: '<@U_BOB> Great job!', user_id: 'U_ALICE', team_id: 'T_TEST' },
    });
    await handleFeedback(args);
    expect(args.ack).toHaveBeenCalled();
  });

  test('shows error when no target user provided', async () => {
    const { handleFeedback } = require('../src/commands/feedback');
    const args = buildCommandArgs({ command: { text: '', user_id: 'U_ALICE', team_id: 'T_TEST' } });
    await handleFeedback(args);
    expect(args.ack).toHaveBeenCalled();
    expect(args.respond).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.stringContaining('Usage') })
    );
  });

  test('blocks self-feedback', async () => {
    const { handleFeedback } = require('../src/commands/feedback');
    const args = buildCommandArgs({
      command: { text: '<@U_ALICE> I am great', user_id: 'U_ALICE', team_id: 'T_TEST' },
    });
    await handleFeedback(args);
    expect(args.respond).toHaveBeenCalledWith(
      expect.objectContaining({ text: expect.stringContaining("can't send feedback to yourself") })
    );
  });
});
