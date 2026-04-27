const { getDb } = require('../config/database');

// --- FEEDBACK ---

function saveFeedback(fromUserId, toUserId, message, workspaceId) {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO feedback (from_user_id, to_user_id, message, workspace_id) VALUES (?, ?, ?, ?)'
  );
  return stmt.run(fromUserId, toUserId, message, workspaceId);
}

function getFeedbackForUser(userId, workspaceId) {
  const db = getDb();
  // only return message + date — we intentionally never return from_user_id to keep it anonymous
  return db
    .prepare(
      'SELECT id, message, created_at FROM feedback WHERE to_user_id = ? AND workspace_id = ? ORDER BY created_at DESC LIMIT 20'
    )
    .all(userId, workspaceId);
}

function getFeedbackStats(workspaceId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT to_user_id, COUNT(*) as count FROM feedback 
       WHERE workspace_id = ? 
       GROUP BY to_user_id 
       ORDER BY count DESC 
       LIMIT 10`
    )
    .all(workspaceId);
}

// --- RECOGNITIONS ---

function saveRecognition(fromUserId, toUserId, message, channelId, workspaceId) {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO recognitions (from_user_id, to_user_id, message, channel_id, workspace_id) VALUES (?, ?, ?, ?, ?)'
  );
  return stmt.run(fromUserId, toUserId, message, channelId, workspaceId);
}

function getRecentRecognitions(workspaceId, limit = 10) {
  const db = getDb();
  return db
    .prepare(
      `SELECT from_user_id, to_user_id, message, created_at 
       FROM recognitions WHERE workspace_id = ? 
       ORDER BY created_at DESC LIMIT ?`
    )
    .all(workspaceId, limit);
}

function getRecognitionLeaderboard(workspaceId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT to_user_id, COUNT(*) as count FROM recognitions 
       WHERE workspace_id = ? 
       AND created_at >= datetime('now', '-30 days')
       GROUP BY to_user_id ORDER BY count DESC LIMIT 10`
    )
    .all(workspaceId);
}

// --- 1:1 SCHEDULING ---

function saveOneOnOne(requesterId, targetUserId, workspaceId, proposedTime) {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO one_on_ones (requester_id, target_user_id, workspace_id, proposed_time) VALUES (?, ?, ?, ?)'
  );
  return stmt.run(requesterId, targetUserId, workspaceId, proposedTime);
}

function getPendingOneOnOnes(userId, workspaceId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM one_on_ones 
       WHERE (requester_id = ? OR target_user_id = ?) 
       AND workspace_id = ? 
       AND status = 'pending'
       ORDER BY created_at DESC`
    )
    .all(userId, userId, workspaceId);
}

// --- DOCUMENTS (for /ask context) ---

function saveDocument(name, content, workspaceId, uploadedBy) {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO documents (name, content, workspace_id, uploaded_by) VALUES (?, ?, ?, ?)'
  );
  return stmt.run(name, content, workspaceId, uploadedBy);
}

function getDocumentsForWorkspace(workspaceId) {
  const db = getDb();
  return db
    .prepare('SELECT id, name, content, uploaded_by, created_at FROM documents WHERE workspace_id = ?')
    .all(workspaceId);
}

// --- COMMAND LOGGING ---

function logCommand(userId, workspaceId, command) {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO command_logs (user_id, workspace_id, command) VALUES (?, ?, ?)'
  );
  return stmt.run(userId, workspaceId, command);
}

function getCommandStats(workspaceId) {
  const db = getDb();
  return db
    .prepare(
      `SELECT command, COUNT(*) as count FROM command_logs 
       WHERE workspace_id = ?
       AND created_at >= datetime('now', '-7 days')
       GROUP BY command ORDER BY count DESC`
    )
    .all(workspaceId);
}

function getTotalUsers(workspaceId) {
  const db = getDb();
  const row = db
    .prepare('SELECT COUNT(DISTINCT user_id) as count FROM command_logs WHERE workspace_id = ?')
    .get(workspaceId);
  return row ? row.count : 0;
}

// --- ACTIVITY CACHE ---

function upsertActivity(userId, workspaceId, channelId, date, messageCount, reactionCount) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO activity_cache (user_id, workspace_id, channel_id, date, message_count, reaction_count)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, workspace_id, channel_id, date)
    DO UPDATE SET 
      message_count = message_count + excluded.message_count,
      reaction_count = reaction_count + excluded.reaction_count,
      updated_at = CURRENT_TIMESTAMP
  `);
  return stmt.run(userId, workspaceId, channelId, date, messageCount, reactionCount);
}

function getUserActivity(userId, workspaceId, days = 7) {
  const db = getDb();
  return db
    .prepare(
      `SELECT channel_id, SUM(message_count) as messages, SUM(reaction_count) as reactions
       FROM activity_cache 
       WHERE user_id = ? AND workspace_id = ?
       AND date >= date('now', '-${days} days')
       GROUP BY channel_id`
    )
    .all(userId, workspaceId);
}

// --- DASHBOARD STATS ---

function getDashboardStats(workspaceId) {
  const db = getDb();

  const totalFeedback = db
    .prepare('SELECT COUNT(*) as count FROM feedback WHERE workspace_id = ?')
    .get(workspaceId);

  const totalRecognitions = db
    .prepare('SELECT COUNT(*) as count FROM recognitions WHERE workspace_id = ?')
    .get(workspaceId);

  const totalCommands = db
    .prepare('SELECT COUNT(*) as count FROM command_logs WHERE workspace_id = ?')
    .get(workspaceId);

  const activeUsers = db
    .prepare(
      `SELECT COUNT(DISTINCT user_id) as count FROM command_logs 
       WHERE workspace_id = ? AND created_at >= datetime('now', '-7 days')`
    )
    .get(workspaceId);

  return {
    totalFeedback: totalFeedback?.count || 0,
    totalRecognitions: totalRecognitions?.count || 0,
    totalCommands: totalCommands?.count || 0,
    activeUsers: activeUsers?.count || 0,
  };
}

module.exports = {
  saveFeedback,
  getFeedbackForUser,
  getFeedbackStats,
  saveRecognition,
  getRecentRecognitions,
  getRecognitionLeaderboard,
  saveOneOnOne,
  getPendingOneOnOnes,
  saveDocument,
  getDocumentsForWorkspace,
  logCommand,
  getCommandStats,
  getTotalUsers,
  upsertActivity,
  getUserActivity,
  getDashboardStats,
};
