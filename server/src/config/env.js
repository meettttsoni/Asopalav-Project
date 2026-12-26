const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  PORT: Number(process.env.PORT) || 5001,
  JWT_SECRET: process.env.JWT_SECRET || 'asopalav_dev_secret_key_2026',
  JWT_EXPIRES_IN: '7d',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
  DATA_DIR: path.resolve(__dirname, '../data')
};
