const fs = require('fs').promises;
const path = require('path');
const { MongoClient } = require('mongodb');
const { DATA_DIR } = require('../config/env');

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const RUNTIME_DIR = IS_VERCEL ? '/tmp/asopalav-data' : DATA_DIR;
const COLLECTION_NAME = 'app_store';

const SEED_ONLY_FILES = new Set([
  'products.json',
  'stores.json',
  'siteConfig.json',
  'coupons.json'
]);

// Cache MongoClient across warm serverless invocations (Vercel + Atlas best practice)
let cachedClientPromise = null;

function hasMongo() {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());
}

function getDbName() {
  return (process.env.MONGODB_DB_NAME || 'asopalav').trim();
}

async function getCollection() {
  if (!cachedClientPromise) {
    const uri = process.env.MONGODB_URI.trim();
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000
    });
    cachedClientPromise = client.connect().catch((err) => {
      cachedClientPromise = null;
      throw err;
    });
  }
  const client = await cachedClientPromise;
  return client.db(getDbName()).collection(COLLECTION_NAME);
}

async function readBundledSeed(filename, fallback) {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, filename), 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function resolveLocalPath(filename) {
  return path.join(IS_VERCEL ? RUNTIME_DIR : DATA_DIR, filename);
}

async function ensureLocalFile(filename, fallback) {
  const targetPath = resolveLocalPath(filename);
  try {
    await fs.access(targetPath);
    return targetPath;
  } catch {
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    if (IS_VERCEL) {
      try {
        const bundledContent = await fs.readFile(path.join(DATA_DIR, filename), 'utf8');
        await fs.writeFile(targetPath, bundledContent, 'utf8');
        return targetPath;
      } catch {
        // Runtime-only file
      }
    }
    await fs.writeFile(targetPath, JSON.stringify(fallback, null, 2), 'utf8');
    return targetPath;
  }
}

async function readJSON(filename, fallback = []) {
  // 1. Primary: MongoDB Atlas (persistent across Mobile, Laptop, and Vercel containers)
  if (hasMongo()) {
    const col = await getCollection();
    const doc = await col.findOne({ _id: filename });
    if (doc && doc.data !== undefined) {
      return doc.data;
    }
    // Auto-seed catalog files from bundled JSON (or fallback for runtime collections)
    const initialData = await readBundledSeed(filename, fallback);
    await col.updateOne(
      { _id: filename },
      {
        $setOnInsert: {
          data: initialData,
          updatedAt: new Date().toISOString()
        }
      },
      { upsert: true }
    );
    return initialData;
  }

  // 2. Fallback: Local filesystem (or /tmp on Vercel if MONGODB_URI is not set)
  try {
    const filePath = await ensureLocalFile(filename, fallback);
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    if (IS_VERCEL && SEED_ONLY_FILES.has(filename)) {
      return readBundledSeed(filename, fallback);
    }
    return fallback;
  }
}

async function writeJSON(filename, data) {
  if (hasMongo()) {
    const col = await getCollection();
    await col.updateOne(
      { _id: filename },
      {
        $set: {
          data,
          updatedAt: new Date().toISOString()
        }
      },
      { upsert: true }
    );
    return;
  }

  const filePath = path.join(RUNTIME_DIR, filename);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, filePath);
}

module.exports = { readJSON, writeJSON, IS_VERCEL, hasMongo };
