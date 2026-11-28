const jwt = require('jsonwebtoken');

// Blocks the request unless a valid "Authorization: Bearer <token>" header is sent.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
}

// Use after requireAuth. Example: router.get('/admin/stats', requireAuth, requireRole('ADMIN'), handler)
function requireRole(...roles) {
  return (req, res, next) => {
    if (req.user && roles.includes(req.user.role)) return next();
    return res.status(403).json({ error: 'You do not have access to this.' });
  };
}

module.exports = { requireAuth, requireRole };