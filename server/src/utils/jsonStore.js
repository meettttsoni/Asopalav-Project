const fs = require('fs').promises;
const path = require('path');
const { DATA_DIR } = require('../config/env');

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const RUNTIME_DIR = IS_VERCEL ? '/tmp/asopalav-data' : DATA_DIR;

const SEED_ONLY_FILES = new Set([
  'products.json',
  'stores.json',
  'siteConfig.json',
  'coupons.json'
]);

function resolveReadPath(filename) {
  if (!IS_VERCEL) return path.join(DATA_DIR, filename);
  return path.join(RUNTIME_DIR, filename);
}

async function ensureSeeded(filename, fallback) {
  const targetPath = resolveReadPath(filename);
  try {
    await fs.access(targetPath);
    return targetPath;
  } catch {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    if (IS_VERCEL) {
      const bundledPath = path.join(DATA_DIR, filename);
      try {
        const bundledContent = await fs.readFile(bundledPath, 'utf8');
        await fs.writeFile(targetPath, bundledContent, 'utf8');
        return targetPath;
      } catch {
        // Not bundled (runtime-only files such as users.json / orders.json)
      }
    }
    await fs.writeFile(targetPath, JSON.stringify(fallback, null, 2), 'utf8');
    return targetPath;
  }
}

async function readJSON(filename, fallback = []) {
  try {
    const filePath = await ensureSeeded(filename, fallback);
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    if (IS_VERCEL && SEED_ONLY_FILES.has(filename)) {
      try {
        const raw = await fs.readFile(path.join(DATA_DIR, filename), 'utf8');
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

async function writeJSON(filename, data) {
  const filePath = path.join(RUNTIME_DIR, filename);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, filePath);
}

module.exports = { readJSON, writeJSON, IS_VERCEL };
