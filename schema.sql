-- ============================================================
--  RhythmCloud – MySQL Schema
--  Run this on your RDS instance after creation:
--    mysql -h <RDS_ENDPOINT> -u admin -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS rhythmcloud;
USE rhythmcloud;

CREATE TABLE IF NOT EXISTS songs (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(255) NOT NULL,
  artist      VARCHAR(255) NOT NULL,
  genre       VARCHAR(50)  DEFAULT 'pop',
  emoji       VARCHAR(10)  DEFAULT '🎵',
  color1      VARCHAR(30)  DEFAULT '#1a1a2a',
  color2      VARCHAR(30)  DEFAULT '#2d2d5a',
  -- ⚠️ audio_url: either an S3 presigned URL base path or relative path
  -- Example S3:  https://REPLACE_WITH_S3_BUCKET.s3.amazonaws.com/songs/thriller.mp3
  -- Example local: /songs/thriller.mp3
  audio_url   VARCHAR(512) NOT NULL,
  play_count  INT          DEFAULT 0,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Seed Data ──
INSERT INTO songs (title, artist, genre, emoji, color1, color2, audio_url) VALUES
(
  'He Is Just a Boy',
  'Unknown Artist',
  'folk',
  '🎸',
  '#1a2a1a',
  '#2d5a2d',
  -- ⚠️ CHANGE: replace with actual S3 URL or path
  'https://REPLACE_WITH_S3_BUCKET.s3.amazonaws.com/songs/he-is-just-a-boy.mp3'
),
(
  'Garoon Garoon',
  'Unknown Artist',
  'indie',
  '🌙',
  '#1a1a2a',
  '#2d2d5a',
  -- ⚠️ CHANGE: replace with actual S3 URL or path
  'https://REPLACE_WITH_S3_BUCKET.s3.amazonaws.com/songs/garoon-garoon.mp3'
),
(
  'Thriller',
  'Michael Jackson',
  'mj',
  '🕺',
  '#2a0a0a',
  '#5a1a1a',
  -- ⚠️ CHANGE: replace with actual S3 URL or path
  'https://REPLACE_WITH_S3_BUCKET.s3.amazonaws.com/songs/thriller.mp3'
),
(
  'Billie Jean',
  'Michael Jackson',
  'mj',
  '🎩',
  '#0a1a2a',
  '#1a2a5a',
  -- ⚠️ CHANGE: replace with actual S3 URL or path
  'https://REPLACE_WITH_S3_BUCKET.s3.amazonaws.com/songs/billie-jean.mp3'
),
(
  'Beat It',
  'Michael Jackson',
  'mj',
  '🥊',
  '#1a0a2a',
  '#3a1a5a',
  -- ⚠️ CHANGE: replace with actual S3 URL or path
  'https://REPLACE_WITH_S3_BUCKET.s3.amazonaws.com/songs/beat-it.mp3'
);
