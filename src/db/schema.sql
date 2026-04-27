-- TeamPulse SQLite Schema
-- Auto-created on first run via setup.js

-- Anonymous feedback between team members
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  message TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Public recognitions (shoutouts)
CREATE TABLE IF NOT EXISTS recognitions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  message TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Scheduled 1:1 meetings
CREATE TABLE IF NOT EXISTS one_on_ones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  requester_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  proposed_time TEXT,  -- stored as ISO string
  status TEXT DEFAULT 'pending',  -- pending | confirmed | cancelled
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Uploaded docs for /ask command context
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Track commands used per user (for rate limiting persistence + analytics)
CREATE TABLE IF NOT EXISTS command_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  command TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Simple workload activity cache — stores recent message counts per user
CREATE TABLE IF NOT EXISTS activity_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  message_count INTEGER DEFAULT 0,
  reaction_count INTEGER DEFAULT 0,
  date TEXT NOT NULL,  -- YYYY-MM-DD
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, workspace_id, channel_id, date)
);

-- Indexes for the queries we actually run
CREATE INDEX IF NOT EXISTS idx_feedback_to_user ON feedback(to_user_id, workspace_id);
CREATE INDEX IF NOT EXISTS idx_recognitions_to_user ON recognitions(to_user_id, workspace_id);
CREATE INDEX IF NOT EXISTS idx_command_logs_user ON command_logs(user_id, workspace_id, created_at);
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_cache(user_id, workspace_id, date);
