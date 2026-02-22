// ============================================================
//  RhythmCloud – Backend API  (Node.js / Express)
//  ⚠️  CHANGE THESE BEFORE DEPLOYING:
//      DB_HOST  → Your RDS endpoint (e.g. rhythmcloud-db.xxxx.us-east-1.rds.amazonaws.com)
//      DB_USER  → Your RDS master username
//      DB_PASS  → Your RDS master password  (use Secrets Manager in prod!)
//      DB_NAME  → rhythmcloud
//      S3_BUCKET → Your S3 bucket name for audio files
//      CORS_ORIGIN → Your external ALB DNS or domain
// ============================================================

require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const mysql    = require('mysql2/promise');
const morgan   = require('morgan');
const helmet   = require('helmet');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ──
app.use(helmet());
app.use(cors({
  // ⚠️ CHANGE: set to your external ALB DNS or domain
  origin: process.env.CORS_ORIGIN || 'http://REPLACE_WITH_EXTERNAL_ALB_DNS',
  methods: ['GET','POST','PUT','DELETE'],
  credentials: true
}));
app.use(express.json());
app.use(morgan('combined'));

// ── DB Pool ──
const dbConfig = {
  // ⚠️ CHANGE: replace with your RDS instance endpoint
  host:     process.env.DB_HOST     || 'REPLACE_WITH_RDS_ENDPOINT.rds.amazonaws.com',
  user:     process.env.DB_USER     || 'admin',
  password: process.env.DB_PASS     || 'REPLACE_WITH_RDS_PASSWORD',
  database: process.env.DB_NAME     || 'rhythmcloud',
  port:     parseInt(process.env.DB_PORT || '3306'),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ssl: { rejectUnauthorized: false }  // RDS requires SSL
};

let pool;
async function getPool() {
  if (!pool) pool = await mysql.createPool(dbConfig);
  return pool;
}

// ── Health Check (used by ALB Target Group) ──
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'RhythmCloud API' });
});

// ── GET /api/songs ──
// Returns all songs with play counts
app.get('/api/songs', async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query(`
      SELECT id, title, artist, genre, emoji, color1, color2,
             audio_url, play_count, created_at
      FROM songs
      ORDER BY id ASC
    `);
    const songs = rows.map(r => ({
      ...r,
      color: [r.color1, r.color2]
    }));
    res.json({ songs });
  } catch (err) {
    console.error('GET /api/songs error:', err.message);
    res.status(500).json({ error: 'Database error', detail: err.message });
  }
});

// ── GET /api/songs/:id ──
app.get('/api/songs/:id', async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM songs WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Song not found' });
    res.json({ song: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ── POST /api/songs/:id/play ──
// Increments play count – called every time a song is played
app.post('/api/songs/:id/play', async (req, res) => {
  try {
    const db = await getPool();
    await db.query('UPDATE songs SET play_count = play_count + 1 WHERE id = ?', [req.params.id]);
    const [rows] = await db.query('SELECT play_count FROM songs WHERE id = ?', [req.params.id]);
    res.json({ play_count: rows[0]?.play_count ?? 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ── GET /api/songs/top ──
// Top songs by play count
app.get('/api/songs/top', async (req, res) => {
  try {
    const db = await getPool();
    const [rows] = await db.query('SELECT * FROM songs ORDER BY play_count DESC LIMIT 5');
    res.json({ songs: rows });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

// ── POST /api/songs (admin – add new song) ──
app.post('/api/songs', async (req, res) => {
  const { title, artist, genre, emoji, color1, color2, audio_url } = req.body;
  if (!title || !artist || !audio_url) {
    return res.status(400).json({ error: 'title, artist and audio_url are required' });
  }
  try {
    const db = await getPool();
    const [result] = await db.query(
      `INSERT INTO songs (title, artist, genre, emoji, color1, color2, audio_url, play_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [title, artist, genre || 'pop', emoji || '🎵',
       color1 || '#1a1a2a', color2 || '#2d2d5a', audio_url]
    );
    res.status(201).json({ id: result.insertId, message: 'Song added' });
  } catch (err) {
    res.status(500).json({ error: 'Database error', detail: err.message });
  }
});

// ── Start server ──
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ RhythmCloud API running on port ${PORT}`);
});

module.exports = app;
