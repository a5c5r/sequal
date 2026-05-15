const express = require('express');
const { isAuthenticated, isAdmin, isOwner } = require('../middleware/auth');
const { getAllUsers, getUserById, createUser, updateUserRole, deleteUser, getSetting, setSetting } = require('../db');

const router = express.Router();

router.get('/users', isOwner, (req, res) => {
  res.json(getAllUsers());
});

router.post('/users', isOwner, (req, res) => {
  const { username, password, name, role } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  try {
    const user = createUser(username, password, name || username, role || 'admin');
    res.status(201).json(user);
  } catch (e) {
    res.status(400).json({ error: 'Username already exists' });
  }
});

router.put('/users/:id/role', isOwner, (req, res) => {
  const { role } = req.body;
  if (!['owner', 'admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  const user = getUserById(parseInt(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'owner') return res.status(403).json({ error: 'Cannot change owner role' });
  updateUserRole(parseInt(req.params.id), role);
  res.json({ message: 'Role updated' });
});

router.delete('/users/:id', isOwner, (req, res) => {
  const user = getUserById(parseInt(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'owner') return res.status(403).json({ error: 'Cannot delete owner' });
  deleteUser(parseInt(req.params.id));
  res.json({ message: 'User deleted' });
});

router.get('/settings', isAdmin, (req, res) => {
  res.json({
    site_name: getSetting('site_name') || 'Sequal',
    site_description: getSetting('site_description') || ''
  });
});

router.put('/settings', isOwner, (req, res) => {
  const { site_name, site_description } = req.body;
  if (site_name) setSetting('site_name', site_name);
  if (site_description !== undefined) setSetting('site_description', site_description);
  res.json({ message: 'Settings updated' });
});

router.get('/ai-settings', isAdmin, (req, res) => {
  res.json({
    system_prompt: getSetting('ai_system_prompt') || '',
    training_data: getSetting('ai_training_data') || '[]'
  });
});

router.put('/ai-settings', isOwner, (req, res) => {
  const { system_prompt, training_data } = req.body;
  if (system_prompt !== undefined) setSetting('ai_system_prompt', system_prompt);
  if (training_data !== undefined) setSetting('ai_training_data', training_data);
  res.json({ message: 'AI settings updated' });
});

module.exports = router;
