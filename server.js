const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { initDB, findUserByUsername, authenticateUser } = require('./db');

// Load .env manually
try {
  const envFile = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
  envFile.split('\n').forEach(line => {
    line = line.trim();
    if (line && !line.startsWith('#')) {
      const idx = line.indexOf('=');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (!process.env[key]) process.env[key] = val;
      }
    }
  });
} catch(e) { console.warn('Could not load .env file:', e.message); }

const app = express();
const PORT = process.env.PORT || 3000;

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.random().toString(36).substring(2, 8) + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp|mp4|webm|mov|avi|mkv)$/i;
    if (allowed.test(path.extname(file.originalname))) return cb(null, true);
    cb(new Error('Only images and videos are allowed'));
  }
});

const stickersDir = path.join(__dirname, 'stickers');
['website','pieces'].forEach(d => {
  const p = path.join(stickersDir, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});
function sanitizeFilename(name) {
  const ext = path.extname(name);
  const base = path.basename(name, ext)
    .replace(/[<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^_|_$/g, '')
    .substring(0, 80);
  return (base || 'sticker') + ext;
}

const stickerStorage = (subdir) => multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(stickersDir, subdir)),
  filename: (req, file, cb) => {
    let name = sanitizeFilename(file.originalname);
    const fullPath = path.join(stickersDir, subdir, name);
    if (fs.existsSync(fullPath)) {
      const ext = path.extname(name);
      const base = path.basename(name, ext);
      name = base + '-' + Date.now() + ext;
    }
    cb(null, name);
  }
});

const stickerFilter = (req, file, cb) => {
  const allowed = /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i;
  if (allowed.test(path.extname(file.originalname))) return cb(null, true);
  cb(new Error('Only image files are allowed for stickers'));
};

const stickerUpload = multer({
  storage: stickerStorage('website'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: stickerFilter
});

const piecesStickerUpload = multer({
  storage: stickerStorage('pieces'),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: stickerFilter
});

initDB();

app.use((req, res, next) => { req.upload = upload; req.stickerUpload = stickerUpload; req.piecesStickerUpload = piecesStickerUpload; next(); });

const owner = findUserByUsername('awxlt');
console.log('Owner check:', owner ? 'found (' + owner.role + ')' : 'MISSING!');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: 'sequal-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 }
}));

const HIDDEN_FILES = ['.env', 'seq.db', 'package.json', 'package-lock.json', 'db.js', 'server.js'];
app.use((req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/auth/')) return next();
  for (const f of HIDDEN_FILES) {
    if (req.path === '/' + f || req.path.startsWith('/' + f + '?')) {
      return res.status(403).send('Forbidden');
    }
  }
  next();
});
app.use(express.static(__dirname));
app.use('/uploads', express.static(uploadsDir));
app.use('/stickers', express.static(path.join(__dirname, 'stickers')));

app.use('/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/stickers', require('./routes/stickers'));
app.use('/api/chat', require('./routes/chat'));

app.get('/api/me', (req, res) => {
  if (req.session.userId) {
    const { getUserById } = require('./db');
    const user = getUserById(req.session.userId);
    if (user) return res.json({ user: { id: user.id, username: user.username, name: user.name, role: user.role } });
  }
  res.json({ user: null });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log('====================================');
  console.log('  Sequal Shop Server Running');
  console.log('  http://localhost:' + PORT);
  const isDev = process.env.NODE_ENV !== 'production';
  if (isDev) console.log('  Login: awxlt / 1975');
  console.log('  Mode: ' + (isDev ? 'Development' : 'Production'));
  console.log('====================================');
});
