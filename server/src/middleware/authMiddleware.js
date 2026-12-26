const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/env');

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function getOwnerKey(req) {
  if (req.user && req.user.id) return `user:${req.user.id}`;
  const sessionId = req.headers['x-session-id'];
  if (sessionId && typeof sessionId === 'string' && sessionId.trim().length > 0) {
    return `guest:${sessionId.trim()}`;
  }
  return 'guest:default';
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
}

function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch {
      req.user = null;
    }
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required' });
  }
  return next();
}

module.exports = { requireAuth, requireAdmin, optionalAuth, getOwnerKey };
