const express = require('express');
const path = require('path');
const { isAdmin } = require('../middleware/auth');
const {
  getAllProducts, getProductById, createProduct, updateProduct, deleteProduct
} = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  const products = getAllProducts();
  res.json(products);
});

router.get('/:id', (req, res) => {
  const product = getProductById(parseInt(req.params.id));
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

router.post('/', isAdmin, (req, res, next) => {
  req.upload.single('file')(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    const { name, category, price, emoji, description, sticker } = req.body;
    if (!name || !category || price === undefined) {
      return res.status(400).json({ error: 'name, category, and price are required' });
    }
    const image = req.file ? '/uploads/' + req.file.filename : (req.body.image || '');
    const product = createProduct(name, category, parseFloat(price), emoji || '', image, description || '', sticker || '');
    res.status(201).json(product);
  });
});

router.put('/:id', isAdmin, (req, res, next) => {
  req.upload.single('file')(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    const existing = getProductById(parseInt(req.params.id));
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    const { name, category, price, emoji, description, sticker } = req.body;
    const image = req.file ? '/uploads/' + req.file.filename : (req.body.image !== undefined ? req.body.image : existing.image);
    const product = updateProduct(
      parseInt(req.params.id),
      name || existing.name,
      category || existing.category,
      price !== undefined ? parseFloat(price) : existing.price,
      emoji !== undefined ? emoji : existing.emoji,
      image,
      description !== undefined ? description : existing.description,
      sticker !== undefined ? sticker : existing.sticker
    );
    res.json(product);
  });
});

router.delete('/:id', isAdmin, (req, res) => {
  const existing = getProductById(parseInt(req.params.id));
  if (!existing) return res.status(404).json({ error: 'Product not found' });
  deleteProduct(parseInt(req.params.id));
  res.json({ message: 'Product deleted' });
});

module.exports = router;
