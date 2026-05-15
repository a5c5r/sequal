const express = require('express');
const { authenticateUser, findUserByUsername } = require('../db');

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

  const user = authenticateUser(username, password);
  if (!user) {
    const exists = findUserByUsername(username);
    console.log('Login failed for:', username, '- user exists:', !!exists);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  req.session.userId = user.id;
  req.session.role = user.role;
  res.json({ success: true, user });
});

router.get('/status', (req, res) => {
  if (req.session.userId) {
    const { getUserById } = require('../db');
    const user = getUserById(req.session.userId);
    if (user) {
      return res.json({ authenticated: true, user: { id: user.id, username: user.username, name: user.name, role: user.role } });
    }
  }
  res.json({ authenticated: false });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

module.exports = router;
