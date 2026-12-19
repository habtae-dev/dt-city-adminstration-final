const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { ROLES, isRole } = require('../config/roles');

// verifyToken: 401 unless the request carries a valid Bearer JWT for an account that still exists and is active.
// The account is re-read from the database on every request, so a deactivated user or a changed role takes
// effect immediately instead of when the token expires. The role inside the JWT is informational only: the
// database value always wins. Sets req.user = { id, username, email, role }.
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  let payload;
  try {
    payload = jwt.verify(authHeader.slice(7).trim(), process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }

  try {
    const [rows] = await pool.query('SELECT id, username, email, role, is_active FROM users WHERE id = ? LIMIT 1', [Number(payload.id) || 0]);
    const user = rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'This account no longer has access.' });
    }
    req.user = { id: user.id, username: user.username, email: user.email, role: user.role };
    return next();
  } catch (err) {
    return next(err);
  }
};

// requireRole(...allowedRoles): 401 when nobody is signed in, 403 when the signed-in role is not allowed.
// Use it AFTER verifyToken (or use guard() below, which chains both).
// super_admin is always allowed, so a route never has to remember to list it; requireRole() with no
// arguments therefore means "super_admin only". An unknown role name throws when the route file loads.
const requireRole = (...allowedRoles) => {
  const unknown = allowedRoles.filter((r) => !isRole(r));
  if (unknown.length) throw new Error(`requireRole: unknown role(s) ${unknown.join(', ')}`);
  const allowed = new Set([ROLES.SUPER_ADMIN, ...allowedRoles]);

  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required.' });
    if (allowed.has(req.user.role)) return next();
    return res.status(403).json({ success: false, message: 'Access denied. You do not have permission to perform this action.' });
  };
};

// guard(...roles) = verifyToken + requireRole(...roles), ready to drop into a route:
//   router.post('/news', guard(ROLES.COMMS_ADMIN), upload, news.create)
const guard = (...allowedRoles) => [verifyToken, requireRole(...allowedRoles)];

module.exports = { verifyToken, requireRole, guard };
