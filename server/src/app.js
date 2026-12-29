const express = require('express');
const cors = require('cors');
const { CLIENT_ORIGIN } = require('./config/env');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const orderRoutes = require('./routes/orderRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const chatRoutes = require('./routes/chatRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { ensureDefaultAdmin } = require('./scripts/seedAdmin');
const { hasMongo } = require('./utils/jsonStore');

const app = express();

const allowedOrigins = [
  ...String(CLIENT_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean),
  'https://asopalav-project.vercel.app',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(cleanOrigin) || cleanOrigin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

let adminSeedPromise = null;
app.use('/api', async (_req, _res, next) => {
  try {
    if (!adminSeedPromise) {
      adminSeedPromise = ensureDefaultAdmin().catch((err) => {
        adminSeedPromise = null;
        console.error('[Seed Admin Error]', err.message);
      });
    }
    await adminSeedPromise;
    return next();
  } catch (err) {
    return next(err);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Asopalav API',
    status: 'running',
    storage: hasMongo() ? 'mongodb' : 'json',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api', orderRoutes);
app.use('/api', inquiryRoutes);
app.use('/api', chatRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
