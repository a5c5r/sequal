const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = path.join(__dirname, 'seq.db');

let data = { users: [], products: [], settings: {} };

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return key === hash;
}

function load() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    data = JSON.parse(raw);
  } catch {
    data = { users: [], products: [], settings: {} };
  }
}

function save() {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function initDB() {
  load();

  let owner = data.users.find(u => u.username === 'awxlt');
  if (!owner) {
    data.users.push({
      id: Date.now(),
      username: 'awxlt',
      password_hash: hashPassword('1975'),
      name: 'Owner',
      role: 'owner',
      created_at: new Date().toISOString()
    });
    save();
    console.log('Owner account created: awxlt');
  }
}

function nextId(arr) {
  return arr.length > 0 ? Math.max(...arr.map(x => x.id)) + 1 : 1;
}

function findUserByUsername(username) {
  load();
  return data.users.find(u => u.username === username) || null;
}

function authenticateUser(username, password) {
  load();
  const user = data.users.find(u => u.username === username);
  if (!user) return null;
  if (!verifyPassword(password, user.password_hash)) return null;
  return { id: user.id, username: user.username, name: user.name, role: user.role, created_at: user.created_at };
}

function createUser(username, password, name, role) {
  load();
  if (data.users.find(u => u.username === username)) return null;
  const user = {
    id: nextId(data.users),
    username,
    password_hash: hashPassword(password),
    name: name || username,
    role: role || 'admin',
    created_at: new Date().toISOString()
  };
  data.users.push(user);
  save();
  return { id: user.id, username: user.username, name: user.name, role: user.role, created_at: user.created_at };
}

function getAllUsers() {
  load();
  return data.users.map(u => ({ id: u.id, username: u.username, name: u.name, role: u.role, created_at: u.created_at }));
}

function getUserById(id) {
  load();
  const u = data.users.find(u => u.id === id);
  if (!u) return null;
  return { id: u.id, username: u.username, name: u.name, role: u.role, created_at: u.created_at };
}

function updateUserRole(id, role) {
  load();
  const u = data.users.find(u => u.id === id);
  if (u) u.role = role;
  save();
}

function deleteUser(id) {
  load();
  const idx = data.users.findIndex(u => u.id === id && u.role !== 'owner');
  if (idx !== -1) data.users.splice(idx, 1);
  save();
}

function getAllProducts() {
  load();
  return [...data.products].sort((a, b) => b.id - a.id);
}

function getProductById(id) {
  load();
  return data.products.find(p => p.id === id) || null;
}

function createProduct(name, category, price, emoji, image, description, sticker) {
  load();
  const product = {
    id: nextId(data.products),
    name, category, price: parseFloat(price),
    emoji: emoji || '', image: image || '', description: description || '', sticker: sticker || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  data.products.push(product);
  save();
  return product;
}

function updateProduct(id, name, category, price, emoji, image, description, sticker) {
  load();
  const p = data.products.find(p => p.id === id);
  if (!p) return null;
  p.name = name || p.name;
  p.category = category || p.category;
  p.price = price !== undefined ? parseFloat(price) : p.price;
  p.emoji = emoji !== undefined ? emoji : p.emoji;
  p.image = image !== undefined ? image : p.image;
  p.description = description !== undefined ? description : p.description;
  p.sticker = sticker !== undefined ? sticker : p.sticker;
  p.updated_at = new Date().toISOString();
  save();
  return p;
}

function deleteProduct(id) {
  load();
  const idx = data.products.findIndex(p => p.id === id);
  if (idx !== -1) data.products.splice(idx, 1);
  save();
}

function getSetting(key) {
  load();
  return data.settings[key] || null;
}

function setSetting(key, value) {
  load();
  data.settings[key] = value;
  save();
}

module.exports = {
  initDB,
  findUserByUsername, authenticateUser, createUser,
  getAllUsers, getUserById, updateUserRole, deleteUser,
  getAllProducts, getProductById, createProduct, updateProduct, deleteProduct,
  getSetting, setSetting
};
