require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
  const email = (process.env.ADMIN_SEED_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD || '';
  const fullName = process.env.ADMIN_SEED_NAME || 'CoolCare Admin';
  const mobile = process.env.ADMIN_SEED_MOBILE || '9999999999';

  if (!email || !password) {
    throw new Error('Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in backend/.env before running seed:admin.');
  }
  if (password.length < 8) {
    throw new Error('ADMIN_SEED_PASSWORD must be at least 8 characters.');
  }

  await connectDB();

  const existing = await User.findOne({ $or: [{ email }, { role: 'admin' }] });
  if (existing) {
    console.log(`Admin account already exists: ${existing.email}`);
    process.exit(0);
  }

  const admin = await User.create({
    fullName,
    email,
    mobile,
    password,
    role: 'admin',
    address: 'CoolCare Head Office, Madurai, Tamil Nadu',
    isVerified: true,
    isActive: true
  });

  console.log(`Initial Admin account created securely: ${admin.email}`);
  process.exit(0);
};

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err.message);
  process.exit(1);
});
