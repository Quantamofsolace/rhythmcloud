// ============================================================
//  RhythmCloud – Frontend Application Logic
//  ⚠️  CHANGE THIS URL to your actual backend endpoint:
//      For local dev:  http://localhost:5000
//      For AWS ALB:    http://<EXTERNAL-ALB-DNS-NAME>
//      For production: https://api.rhythmcloud.yourdomain.com
// ============================================================
const API_BASE = 'http://REPLACE_WITH_YOUR_EXTERNAL_ALB_DNS'; // ← CHANGE THIS

// ── Song Data (static fallback – also loaded from API on init) ──
const DEFAULT_SONGS = [
  {
    id: 1,
    title: 'He Is Just a Boy',
    artist: 'Unknown Artist',
    genre: 'folk',
    emoji: '🎸',
    color: ['#1a2a1a','#2d5a2d'],
    audio_url: '/songs/he-is-just-a-boy.mp3',   // ← PUT actual S3 or local path
    play_count: 0
  },
  {
    id: 2,
    title: 'Garoon Garoon',
    artist: 'Unknown Artist',
    genre: 'indie',
    emoji: '🌙',
    color: ['#1a1a2a','#2d2d5a'],
    audio_url: '/songs/garoon-garoon.mp3',        // ← PUT actual S3 or local path
    play_count: 0
  },
  {
    id: 3,
    title: 'Thriller',
    artist: 'Michael Jackson',
    genre: 'mj',
    emoji: '🕺',
    color: ['#2a0a0a','#5a1a1a'],
    audio_url: '/songs/thriller.mp3',             // ← PUT actual S3 or local path
    play_count: 0
  },
  {
    id: 4,
    title: 'Billie Jean',
    artist: 'Michael Jackson',
    genre: 'mj',
    emoji: '🎩',
    color: ['#0a1a2a','#1a2a5a'],
    audio_url: '/songs/billie-jean.mp3',          // ← PUT actual S3 or local path
    play_count: 0
  },
  {
    id: 5,
    title: 'Beat It',
    artist: 'Michael Jackson',
    genre: 'mj',
    emoji: '🥊',
    color: ['#1a0a2a','#3a1a5a'],
    audio_url: '/songs/beat-it.mp3',              // ← PUT actual S3 or local path
    play_count: 0
  }
];

// ── State ──
let songs = [];
let currentIndex = -1;
let isPlaying = false;
let favorites = JSON.parse(localStorage.getItem('rc_favorites') || '[]');
const audio = document.getElementById('audioPlayer');

// ── Genre label map ──
const genreLabel = { mj:'Michael Jackson', folk:'Folk', indie:'Indie', pop:'Pop', soul:'Soul' };

// ── Init ──
window.addEventListener('DOMContentLoaded', async () => {
  buildBgCards();
  await loadSongs();
  renderSongs(songs);
  setupAudioEvents();
});

// ── Load songs from API (falls back to defaults) ──
async function loadSongs() {
  try {
    const res = await fetch(`${API_BASE}/api/songs`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    songs = data.songs || DEFAULT_SONGS;
  } catch {
    console.warn('Could not reach API – using default song list.');
    songs = DEFAULT_SONGS;
  }
}

// ── Render song grid ──
function renderSongs(list, containerId = 'songsGrid') {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  grid.innerHTML = '';
  if (!list.length) {
    grid.innerHTML = '<p class="empty-msg">No songs found.</p>';
    return;
  }
  list.forEach((song, idx) => {
    const isFav = favorites.includes(song.id);
    const isActive = currentIndex !== -1 && songs[currentIndex]?.id === song.id;
    const card = document.createElement('div');
    card.className = `song-card${isActive ? ' playing' : ''}`;
    card.id = `card-${song.id}`;
    card.innerHTML = `
      <div class="card-cover" style="background:linear-gradient(135deg,${song.color[0]},${song.color[1]})">
        <span>${song.emoji}</span>
        <div class="play-overlay">▶</div>
      </div>
      <div class="card-body">
        <div class="card-title">${song.title}</div>
        <div class="card-artist">${song.artist}</div>
        <span class="card-genre genre-${song.genre}">${genreLabel[song.genre] || song.genre}</span>
        <div class="card-actions">
          <button class="fav-btn" title="Favorite" onclick="event.stopPropagation();toggleFav(${song.id})">${isFav ? '❤️' : '🤍'}</button>
          <span class="play-count">▶ ${song.play_count ?? 0} plays</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => playSong(songs.findIndex(s => s.id === song.id)));
    grid.appendChild(card);
  });
}

// ── Play song ──
async function playSong(index) {
  if (index < 0 || index >= songs.length) return;
  currentIndex = index;
  const song = songs[currentIndex];

  // Update audio src
  audio.src = song.audio_url;
  audio.volume = parseFloat(document.getElementById('volumeSlider').value);
  audio.play().catch(() => {});
  isPlaying = true;

  // Update now-playing bar
  document.getElementById('nowPlaying').style.display = 'flex';
  document.getElementById('npTitle').textContent = song.title;
  document.getElementById('npArtist').textContent = song.artist;
  document.getElementById('npCover').textContent = song.emoji;
  document.getElementById('playBtn').textContent = '⏸';
  updateNpFavBtn();

  // Highlight active card
  document.querySelectorAll('.song-card').forEach(c => c.classList.remove('playing'));
  const activeCard = document.getElementById(`card-${song.id}`);
  if (activeCard) activeCard.classList.add('playing');

  // Increment play count on backend
  try {
    await fetch(`${API_BASE}/api/songs/${song.id}/play`, { method: 'POST' });
    song.play_count = (song.play_count || 0) + 1;
    const countEl = activeCard?.querySelector('.play-count');
    if (countEl) countEl.textContent = `▶ ${song.play_count} plays`;
  } catch {}
}

function togglePlay() {
  if (currentIndex < 0) return;
  if (isPlaying) { audio.pause(); isPlaying = false; document.getElementById('playBtn').textContent = '▶'; }
  else { audio.play(); isPlaying = true; document.getElementById('playBtn').textContent = '⏸'; }
}

function prevSong() { playSong(currentIndex > 0 ? currentIndex - 1 : songs.length - 1); }
function nextSong() { playSong(currentIndex < songs.length - 1 ? currentIndex + 1 : 0); }

function seek(e) {
  const bar = e.currentTarget;
  const ratio = e.offsetX / bar.offsetWidth;
  audio.currentTime = ratio * audio.duration;
}

function setVolume(v) { audio.volume = parseFloat(v); }

function setupAudioEvents() {
  audio.addEventListener('ended', nextSong);
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    document.getElementById('progressFill').style.width = pct + '%';
    document.getElementById('currentTime').textContent = fmt(audio.currentTime);
    document.getElementById('totalTime').textContent = fmt(audio.duration);
  });
}

function fmt(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2,'0')}`;
}

// ── Favorites ──
function toggleFav(id) {
  const idx = favorites.indexOf(id);
  if (idx === -1) favorites.push(id);
  else favorites.splice(idx, 1);
  localStorage.setItem('rc_favorites', JSON.stringify(favorites));
  renderSongs(songs);
  if (document.getElementById('favorites').style.display !== 'none') renderFavorites();
  updateNpFavBtn();
}

function toggleFavFromPlayer() {
  if (currentIndex < 0) return;
  toggleFav(songs[currentIndex].id);
}

function updateNpFavBtn() {
  if (currentIndex < 0) return;
  document.getElementById('npFavBtn').textContent = favorites.includes(songs[currentIndex].id) ? '❤️' : '🤍';
}

function renderFavorites() {
  const favSongs = songs.filter(s => favorites.includes(s.id));
  document.getElementById('favEmpty').style.display = favSongs.length ? 'none' : 'block';
  renderSongs(favSongs, 'favGrid');
}

// ── Search/Filter ──
function filterSongs() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const filtered = q ? songs.filter(s =>
    s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
  ) : songs;
  renderSongs(filtered);
}

// ── Section Navigation ──
function showSection(name) {
  ['home','songs','favorites'].forEach(s => {
    const el = document.getElementById(s);
    if (el) el.style.display = s === name ? (s === 'home' ? 'flex' : 'block') : 'none';
  });
  document.querySelectorAll('.nav-btn').forEach((b, i) => {
    b.classList.toggle('active', ['home','songs','favorites'][i] === name);
  });
  if (name === 'songs') renderSongs(songs);
  if (name === 'favorites') renderFavorites();
}

// ── Background Flash Cards ──
const FLASH_CONTENT = [
  { emoji:'🎵', label:'Thriller – MJ' },
  { emoji:'🕺', label:'Moonwalk King' },
  { emoji:'🎸', label:'Just a Boy' },
  { emoji:'🌙', label:'Garoon Garoon' },
  { emoji:'🎩', label:'Billie Jean' },
  { emoji:'🥊', label:'Beat It' },
  { emoji:'🎤', label:'MJ Legend' },
  { emoji:'✨', label:'RhythmCloud' },
  { emoji:'🎶', label:'Feel the Beat' },
  { emoji:'🌟', label:'Iconic Hits' },
  { emoji:'💫', label:'Music Vibes' },
  { emoji:'🎼', label:'Pure Sound' },
];

const CARD_COLORS = [
  ['rgba(124,58,237,.18)','rgba(124,58,237,.35)'],
  ['rgba(6,182,212,.18)','rgba(6,182,212,.35)'],
  ['rgba(236,72,153,.18)','rgba(236,72,153,.35)'],
  ['rgba(251,191,36,.18)','rgba(251,191,36,.35)'],
  ['rgba(52,211,153,.18)','rgba(52,211,153,.35)'],
];

function buildBgCards() {
  const container = document.getElementById('bgCards');
  const count = 22;
  for (let i = 0; i < count; i++) {
    const item = FLASH_CONTENT[i % FLASH_CONTENT.length];
    const col = CARD_COLORS[i % CARD_COLORS.length];
    const card = document.createElement('div');
    card.className = 'flash-card';
    card.innerHTML = `${item.emoji} ${item.label}`;
    card.style.cssText = `
      left: ${Math.random() * 95}%;
      animation-delay: ${Math.random() * 18}s;
      animation-duration: ${14 + Math.random() * 12}s;
      background: linear-gradient(135deg, ${col[0]}, ${col[1]});
      color: rgba(255,255,255,.6);
    `;
    container.appendChild(card);
  }
}

// ── Modal ──
function closeModal() { document.getElementById('modalOverlay').classList.remove('open'); }
