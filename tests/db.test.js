/**
 * Database tests — uses an in-memory SQLite DB so nothing hits disk
 */

// mock the config before anything imports it
jest.mock('../src/config', () => ({
  db: { path: ':memory:' },
  app: { isDev: true, port: 3000, env: 'test' },
  slack: { botToken: 'xoxb-test', signingSecret: 'test-secret', appToken: null },
  groq: { apiKey: 'gsk_test', model: 'llama3-8b-8192' },
  dashboard: { password: 'test123' },
  rateLimit: { max: 10, windowMs: 60000 },
}));

// mock logger to keep test output clean
jest.mock('../src/utils/logger', () => ({
  info: jest.fn(),
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const { setupDatabase } = require('../src/db/setup');
const {
  saveFeedback,
  getFeedbackForUser,
  saveRecognition,
  getRecentRecognitions,
  getRecognitionLeaderboard,
  saveOneOnOne,
  getPendingOneOnOnes,
  saveDocument,
  getDocumentsForWorkspace,
  logCommand,
  getCommandStats,
  upsertActivity,
  getUserActivity,
  getDashboardStats,
} = require('../src/db/queries');

const WORKSPACE = 'W_TEST';
const USER_A = 'U_ALICE';
const USER_B = 'U_BOB';

beforeAll(() => {
  setupDatabase();
});

describe('Feedback', () => {
  test('saves and retrieves feedback', () => {
    saveFeedback(USER_A, USER_B, 'Great job on the demo!', WORKSPACE);
    const items = getFeedbackForUser(USER_B, WORKSPACE);
    expect(items.length).toBeGreaterThan(0);
    expect(items[0].message).toBe('Great job on the demo!');
  });

  test('does not expose sender in feedback retrieval', () => {
    const items = getFeedbackForUser(USER_B, WORKSPACE);
    // from_user_id should not be in the returned fields
    expect(items[0].from_user_id).toBeUndefined();
  });

  test('returns empty array for user with no feedback', () => {
    const items = getFeedbackForUser('U_NOBODY', WORKSPACE);
    expect(items).toEqual([]);
  });
});

describe('Recognitions', () => {
  test('saves and retrieves recognitions', () => {
    saveRecognition(USER_A, USER_B, 'Shipped the feature!', 'C_GENERAL', WORKSPACE);
    const items = getRecentRecognitions(WORKSPACE, 10);
    expect(items.length).toBeGreaterThan(0);
  });

  test('recognition leaderboard returns correct structure', () => {
    const board = getRecognitionLeaderboard(WORKSPACE);
    expect(Array.isArray(board)).toBe(true);
    if (board.length > 0) {
      expect(board[0]).toHaveProperty('to_user_id');
      expect(board[0]).toHaveProperty('count');
    }
  });
});

describe('1:1 Scheduling', () => {
  test('saves and retrieves pending 1:1s', () => {
    saveOneOnOne(USER_A, USER_B, WORKSPACE, '2024-12-20T14:00:00Z');
    const pending = getPendingOneOnOnes(USER_A, WORKSPACE);
    expect(pending.length).toBeGreaterThan(0);
    expect(pending[0].requester_id).toBe(USER_A);
    expect(pending[0].status).toBe('pending');
  });
});

describe('Documents', () => {
  test('saves and retrieves documents', () => {
    saveDocument('Vacation Policy', 'Employees get 15 days PTO.', WORKSPACE, USER_A);
    const docs = getDocumentsForWorkspace(WORKSPACE);
    expect(docs.length).toBeGreaterThan(0);
    expect(docs[0].content).toBe('Employees get 15 days PTO.');
  });
});

describe('Command Logging', () => {
  test('logs commands and retrieves stats', () => {
    logCommand(USER_A, WORKSPACE, 'tp-feedback');
    logCommand(USER_A, WORKSPACE, 'tp-feedback');
    logCommand(USER_B, WORKSPACE, 'workload');

    const stats = getCommandStats(WORKSPACE);
    expect(stats.length).toBeGreaterThan(0);

    const feedbackStat = stats.find(s => s.command === 'tp-feedback');
    expect(feedbackStat).toBeDefined();
    expect(feedbackStat.count).toBeGreaterThanOrEqual(2);
  });
});

describe('Activity Cache', () => {
  test('upserts and retrieves activity', () => {
    upsertActivity(USER_A, WORKSPACE, 'C_GENERAL', '2024-12-18', 5, 2);
    upsertActivity(USER_A, WORKSPACE, 'C_GENERAL', '2024-12-18', 3, 1);

    const activity = getUserActivity(USER_A, WORKSPACE, 30);
    expect(activity.length).toBeGreaterThan(0);

    const general = activity.find(a => a.channel_id === 'C_GENERAL');
    expect(general).toBeDefined();
    expect(general.messages).toBe(8); // 5 + 3
  });
});

describe('Dashboard Stats', () => {
  test('returns correct stat structure', () => {
    const stats = getDashboardStats(WORKSPACE);
    expect(stats).toHaveProperty('totalFeedback');
    expect(stats).toHaveProperty('totalRecognitions');
    expect(stats).toHaveProperty('totalCommands');
    expect(stats).toHaveProperty('activeUsers');
    expect(typeof stats.totalFeedback).toBe('number');
  });
});
