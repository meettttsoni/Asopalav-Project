const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { readJSON, writeJSON } = require('../utils/jsonStore');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');
const { ensureDefaultAdmin } = require('../scripts/seedAdmin');

const USERS_FILE = 'users.json';

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role || 'user' },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function safeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    createdAt: user.createdAt
  };
}

async function register(req, res, next) {
  try {
    const name = String(req.body.name || '').trim();
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (name.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your full name (min 2 characters).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (!/[A-Z]/.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must include at least one uppercase letter (A-Z).'
      });
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must include at least one special character (e.g. @, #, $, !).'
      });
    }

    const users = await readJSON(USERS_FILE, []);
    if (users.some((u) => normalizeEmail(u.email) === email)) {
      return res.status(409).json({
        success: false,
        code: 'EMAIL_EXISTS',
        message: 'An account with this email already exists. Please sign in instead.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser = {
      id: `usr_${Date.now()}`,
      name,
      email,
      role: 'user',
      passwordHash,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    await writeJSON(USERS_FILE, users);

    const token = signToken(newUser);
    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: safeUser(newUser)
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }

    let users = await readJSON(USERS_FILE, []);
    let user = users.find((u) => normalizeEmail(u.email) === email);

    // Self-heal default admin if serverless /tmp was cold-reset
    const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL || 'admin@asopalav.com');
    if (!user && email === adminEmail) {
      await ensureDefaultAdmin();
      users = await readJSON(USERS_FILE, []);
      user = users.find((u) => normalizeEmail(u.email) === email);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password. Please check your credentials and try again.'
      });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password. Please check your credentials and try again.'
      });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: safeUser(user)
    });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const users = await readJSON(USERS_FILE, []);
    const user = users.find((u) => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.json({ success: true, user: safeUser(user) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, me };
