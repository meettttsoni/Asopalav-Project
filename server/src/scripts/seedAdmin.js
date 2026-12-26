const bcrypt = require('bcryptjs');
const { readJSON, writeJSON } = require('../utils/jsonStore');

const USERS_FILE = 'users.json';

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@asopalav.com').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@2026';
  const name = process.env.ADMIN_NAME || 'Asopalav Admin';

  const users = await readJSON(USERS_FILE, []);
  const existing = users.find((u) => u.email === email);

  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await writeJSON(USERS_FILE, users);
      console.log(`Promoted existing user to admin: ${email}`);
    } else {
      console.log(`Admin account already exists: ${email}`);
    }
    return;
  }

  users.push({
    id: `usr_admin_${Date.now()}`,
    name,
    email,
    role: 'admin',
    passwordHash: await bcrypt.hash(password, 10),
    createdAt: new Date().toISOString()
  });

  await writeJSON(USERS_FILE, users);
  console.log(`Created admin account: ${email}`);
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err.message);
  process.exit(1);
});
