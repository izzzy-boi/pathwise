const nodemailer = require('nodemailer');

// If SMTP settings are missing (local development), the reset link is printed
// in the terminal instead of being emailed, so you can still test the flow.
let transporter = null;

if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendPasswordResetEmail(to, link) {
  if (!transporter) {
    console.log(`[DEV] Password reset link for ${to}: ${link}`);
    return;
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'PathWise <no-reply@pathwise.app>',
    to,
    subject: 'Reset your PathWise password',
    text:
      'We received a request to reset your PathWise password.\n\n' +
      `Open this link within 1 hour to choose a new password:\n${link}\n\n` +
      'If you did not ask for this, you can ignore this email.',
  });
}

module.exports = { sendPasswordResetEmail };