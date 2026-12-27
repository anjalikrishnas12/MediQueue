const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), override: true });

const { connectDB, disconnectDB } = require('../config/db');
const StaffUser = require('../models/StaffUser');

/**
 * Safely creates or updates the initial admin staff user using environment variables.
 * Never hardcodes credentials.
 */
async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'Demo Staff Admin').trim();

  if (!email || !password) {
    console.error(
      'ERROR: ADMIN_EMAIL and ADMIN_PASSWORD must be set in your environment or .env file.'
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ERROR: ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDB(process.env.MONGODB_URI);

  const existing = await StaffUser.findOne({ email });
  if (existing) {
    console.log(`Admin account already exists for ${email}. No changes made.`);
    await disconnectDB();
    return;
  }

  const saltRounds = 10;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  await StaffUser.create({
    name,
    email,
    passwordHash,
    role: 'admin',
  });

  console.log(`Created admin account for ${email}.`);
  await disconnectDB();
}

seedAdmin().catch(async (err) => {
  console.error('Failed to seed admin account:', err.message);
  await disconnectDB();
  process.exit(1);
});
