const express = require('express');
const router = express.Router();
const { db } = require('../db');

// GET all vocabulary (with optional filters)
router.get('/', (req, res) => {
  const { language, status, search } = req.query;
  let query = 'SELECT * FROM vocabulary WHERE 1=1';
  const params = [];

  if (language) { query += ' AND language = ?'; params.push(language); }
  if (status)   { query += ' AND status = ?';   params.push(status); }
  if (search)   { query += ' AND word LIKE ?';  params.push(`%${search}%`); }

  query += ' ORDER BY created_at DESC';
  res.json(db.prepare(query).all(...params));
});

// GET stats (must be before /:id)
router.get('/stats/summary', (req, res) => {
  const total    = db.prepare('SELECT COUNT(*) as count FROM vocabulary').get().count;
  const mastered = db.prepare("SELECT COUNT(*) as count FROM vocabulary WHERE status='mastered'").get().count;
  const learning = db.prepare("SELECT COUNT(*) as count FROM vocabulary WHERE status='learning'").get().count;
  const newWords = db.prepare("SELECT COUNT(*) as count FROM vocabulary WHERE status='new'").get().count;
  const avgRow   = db.prepare('SELECT AVG(progress) as avg FROM vocabulary').get();
  const avgProg  = avgRow && avgRow.avg ? avgRow.avg : 0;
  res.json({ total, mastered, learning, new: newWords, averageProgress: Math.round(avgProg) });
});

// GET single word
router.get('/:id', (req, res) => {
  const word = db.prepare('SELECT * FROM vocabulary WHERE id = ?').get(req.params.id);
  if (!word) return res.status(404).json({ error: 'Word not found' });
  const logs = db.prepare('SELECT * FROM progress_log WHERE vocab_id = ? ORDER BY logged_at DESC').all(req.params.id);
  res.json({ ...word, logs });
});

// POST add new word
router.post('/', (req, res) => {
  const { word, description, language } = req.body;
  if (!word || !language) return res.status(400).json({ error: 'word and language are required' });

  const result = db.prepare(
    'INSERT INTO vocabulary (word, description, language) VALUES (?, ?, ?)'
  ).run(word, description || '', language);

  res.status(201).json({ id: result.lastInsertRowid, word, description, language, status: 'new', progress: 0 });
});

// PATCH update word / progress
router.patch('/:id', (req, res) => {
  const { word, description, status, progress } = req.body;
  const existing = db.prepare('SELECT * FROM vocabulary WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Word not found' });

  const updated = {
    word:        word        ?? existing.word,
    description: description ?? existing.description,
    status:      status      ?? existing.status,
    progress:    progress    ?? existing.progress,
  };

  db.prepare(`UPDATE vocabulary SET word=?, description=?, status=?, progress=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(updated.word, updated.description, updated.status, updated.progress, req.params.id);

  res.json({ id: Number(req.params.id), ...updated });
});

// DELETE word
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM vocabulary WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Word not found' });
  res.json({ message: 'Deleted successfully' });
});

// POST log a practice session
router.post('/:id/log', (req, res) => {
  const { score, note } = req.body;
  if (score === undefined) return res.status(400).json({ error: 'score is required' });

  const vocab = db.prepare('SELECT * FROM vocabulary WHERE id = ?').get(req.params.id);
  if (!vocab) return res.status(404).json({ error: 'Word not found' });

  db.prepare('INSERT INTO progress_log (vocab_id, score, note) VALUES (?, ?, ?)').run(req.params.id, score, note || '');

  const avgRow = db.prepare('SELECT AVG(score) as avg FROM progress_log WHERE vocab_id = ?').get(req.params.id);
  const newProgress = Math.round(avgRow && avgRow.avg ? avgRow.avg : 0);
  const newStatus = newProgress >= 80 ? 'mastered' : newProgress >= 30 ? 'learning' : 'new';

  db.prepare('UPDATE vocabulary SET progress=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?')
    .run(newProgress, newStatus, req.params.id);

  res.status(201).json({ vocab_id: Number(req.params.id), score, progress: newProgress, status: newStatus });
});

module.exports = router;
