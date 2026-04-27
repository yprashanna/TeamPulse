const express = require('express');
const path = require('path');
const config = require('../config');
const logger = require('../utils/logger');
const {
  getDashboardStats,
  getCommandStats,
  getRecognitionLeaderboard,
  getDocumentsForWorkspace,
  saveDocument,
} = require('../db/queries');

const router = express.Router();

// serve the dashboard HTML
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// --- API ENDPOINTS ---
// these are used by the dashboard's JS to load data

// overall workspace stats
router.get('/api/stats', (req, res) => {
  try {
    // TODO: in a multi-workspace setup, get workspaceId from query/session
    // for now we aggregate across all workspaces for simplicity
    const stats = getDashboardStats('default');
    res.json(stats);
  } catch (err) {
    logger.error('Stats API error:', err.message);
    res.status(500).json({ error: 'Failed to load stats' });
  }
});

// command usage breakdown
router.get('/api/command-stats', (req, res) => {
  try {
    const stats = getCommandStats('default');
    res.json(stats);
  } catch (err) {
    logger.error('Command stats API error:', err.message);
    res.status(500).json({ error: 'Failed to load command stats' });
  }
});

// recognition leaderboard
router.get('/api/recognition-leaderboard', (req, res) => {
  try {
    const leaderboard = getRecognitionLeaderboard('default');
    res.json(leaderboard);
  } catch (err) {
    logger.error('Leaderboard API error:', err.message);
    res.status(500).json({ error: 'Failed to load leaderboard' });
  }
});

// list uploaded documents
router.get('/api/documents', (req, res) => {
  try {
    const docs = getDocumentsForWorkspace('default');
    // don't return the full content in the list — that'd be huge
    res.json(docs.map(d => ({ id: d.id, name: d.name, uploaded_by: d.uploaded_by, created_at: d.created_at })));
  } catch (err) {
    logger.error('Documents API error:', err.message);
    res.status(500).json({ error: 'Failed to load documents' });
  }
});

// upload a new document — password protected
router.post('/api/documents', (req, res) => {
  const { name, content, password } = req.body;

  if (!name || !content) {
    return res.status(400).json({ error: 'Name and content are required' });
  }

  // simple password check — not enterprise-grade but fine for a team tool
  if (password !== config.dashboard.password) {
    logger.warn('Failed dashboard auth attempt');
    return res.status(401).json({ error: 'Invalid admin password' });
  }

  try {
    saveDocument(name, content, 'default', 'dashboard-admin');
    logger.info(`Document uploaded via dashboard: ${name}`);
    res.json({ success: true, message: 'Document saved' });
  } catch (err) {
    logger.error('Document upload error:', err.message);
    res.status(500).json({ error: 'Failed to save document' });
  }
});

// health check — useful for Render's health check config
router.get('/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0', timestamp: new Date().toISOString() });
});

module.exports = router;
