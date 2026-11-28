const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');

const prisma = require('../db');
const { requireAuth } = require('../middleware/auth');
const { sendPasswordResetEmail } = require('../utils/email');

const router = express.Router();

const BCRYPT_ROUNDS = 10;
const RESET_TOKEN_MINUTES = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Used so a login for an unknown email takes about as long as a real one
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

// Slows down password guessing and reset spam
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
});

// ---------- helpers ----------

function cleanEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

// bcrypt only uses the first 72 bytes, so we cap the length
function isValidPassword(value) {
  return typeof value === 'string' && value.length >= 8 && value.length <= 72;
}

function signToken(user) {
  return jwt.sign({ role: user.role }, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// Never send the password hash or reset fields to the browser
function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    year: user.year,
    createdAt: user.createdAt,
  };
}

// Only a hash of the reset token is stored, so a leaked database cannot be used to reset accounts
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// ---------- POST /auth/register ----------

router.post('/register', async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = cleanEmail(body.email);
    const { password, year } = body;

    const errors = [];
    if (name.length < 2) errors.push('Name must be at least 2 characters.');
    if (!EMAIL_RE.test(email)) errors.push('Enter a valid email address.');
    if (!isValidPassword(password)) errors.push('Password must be between 8 and 72 characters.');

    let yearValue = null;
    if (year !== undefined && year !== null && year !== '') {
      yearValue = Number(year);
      if (!Number.isInteger(yearValue) || yearValue < 1 || yearValue > 5) {
        errors.push('Year of study must be a whole number from 1 to 5.');
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], errors });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // role is never read from the request, so nobody can register as an admin
    const user = await prisma.user.create({
      data: { name, email, passwordHash, year: yearValue },
    });

    return res.status(201).json({ user: publicUser(user), token: signToken(user) });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    return next(err);
  }
});

// ---------- POST /auth/login ----------

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const body = req.body || {};
    const email = cleanEmail(body.email);
    const { password } = body;

    if (!EMAIL_RE.test(email) || typeof password !== 'string') {
      return res.status(400).json({ error: 'Enter your email and password.' });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

    // Same message for "no such email" and "wrong password"
    if (!user || !passwordOk) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    return res.json({ user: publicUser(user), token: signToken(user) });
  } catch (err) {
    return next(err);
  }
});

// ---------- POST /auth/forgot-password ----------

const FORGOT_MESSAGE = {
  message: 'If an account with that email exists, a reset link has been sent.',
};

router.post('/forgot-password', authLimiter, async (req, res, next) => {
  try {
    const email = cleanEmail((req.body || {}).email);

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      const token = crypto.randomBytes(32).toString('hex');

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetTokenHash: hashToken(token),
          resetTokenExpires: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000),
        },
      });

      const frontend = process.env.FRONTEND_URL || 'http://localhost:5173';
      const link = `${frontend}/reset-password?token=${token}`;

      try {
        await sendPasswordResetEmail(user.email, link);
      } catch (mailErr) {
        console.error('Could not send reset email:', mailErr.message);
      }
    }

    // Same answer whether or not the email exists, so nobody can check who has an account
    return res.json(FORGOT_MESSAGE);
  } catch (err) {
    return next(err);
  }
});

// ---------- POST /auth/reset-password ----------

router.post('/reset-password', authLimiter, async (req, res, next) => {
  try {
    const { token, password } = req.body || {};

    if (typeof token !== 'string' || token.length === 0) {
      return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ error: 'Password must be between 8 and 72 characters.' });
    }

    const user = await prisma.user.findFirst({
      where: {
        resetTokenHash: hashToken(token),
        resetTokenExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
        resetTokenHash: null,      // the link works only once
        resetTokenExpires: null,
      },
    });

    return res.json({ message: 'Password updated. You can now log in.' });
  } catch (err) {
    return next(err);
  }
});

// ---------- GET /auth/me ----------

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please log in again.' });
    }

    return res.json({ user: publicUser(user) });
  } catch (err) {
    return next(err);
  }
});

// ---------- DELETE /auth/me (delete account and all data) ----------

router.delete('/me', requireAuth, async (req, res, next) => {
  try {
    const { password } = req.body || {};
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please log in again.' });
    }
    if (typeof password !== 'string' || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Password is incorrect.' });
    }

    // Profile, answers, tracks and progress are removed too (cascade in the schema)
    await prisma.user.delete({ where: { id: user.id } });

    return res.json({ message: 'Your account and data have been deleted.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;