require('dotenv').config(); // must stay on the first line so env values are ready for the files below

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Add it to your .env file.');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const onboardingRoutes = require('./routes/onboarding');
const trackRoutes = require('./routes/tracks');
const meRoutes = require('./routes/me');
const { requireAuth, requireRole } = require('./middleware/auth');

const app = express();
const allowedOrigins = new Set(['https://pathwise-umber-zeta.vercel.app']);
for (const value of (process.env.FRONTEND_URL || '').split(',')) {
  if (!value.trim()) continue;
  const url = new URL(value.trim());
  if (url.protocol === 'http:' || url.protocol === 'https:') allowedOrigins.add(url.origin);
}
if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:5173');
  allowedOrigins.add('http://127.0.0.1:5173');
}

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.has(origin)),
}));
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/auth', authRoutes);
app.use('/admin', requireAuth, requireRole('ADMIN'), adminRoutes);
app.use('/onboarding', requireAuth, onboardingRoutes);
app.use('/tracks', requireAuth, trackRoutes);
app.use('/me', requireAuth, meRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});

module.exports = app;
