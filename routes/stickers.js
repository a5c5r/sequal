const express = require('express');
const path = require('path');
const fs = require('fs');
const { isOwner } = require('../middleware/auth');

const router = express.Router();
const stickersDir = path.join(__dirname, '..', 'stickers');

const imageFilter = f => /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(f) || !path.extname(f);

function listStickers(subdir) {
  const dir = path.join(stickersDir, subdir);
  try {
    return fs.readdirSync(dir).filter(imageFilter).map(f => ({
      name: f, url: '/stickers/' + subdir + '/' + f
    }));
  } catch { return []; }
}

router.get('/website', (req, res) => {
  res.json(listStickers('website'));
});

router.get('/pieces', (req, res) => {
  res.json(listStickers('pieces'));
});

router.post('/website', isOwner, (req, res, next) => {
  req.stickerUpload.single('sticker')(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ success: true, name: req.file.filename, url: '/stickers/website/' + req.file.filename });
  });
});

router.post('/pieces', isOwner, (req, res, next) => {
  req.piecesStickerUpload.single('sticker')(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({ success: true, name: req.file.filename, url: '/stickers/pieces/' + req.file.filename });
  });
});

router.delete('/website/:name', isOwner, (req, res) => {
  const file = path.join(stickersDir, 'website', req.params.name);
  if (fs.existsSync(file) && imageFilter(req.params.name)) fs.unlinkSync(file);
  res.json({ success: true });
});

router.delete('/pieces/:name', isOwner, (req, res) => {
  const file = path.join(stickersDir, 'pieces', req.params.name);
  if (fs.existsSync(file) && imageFilter(req.params.name)) fs.unlinkSync(file);
  res.json({ success: true });
});

module.exports = router;
