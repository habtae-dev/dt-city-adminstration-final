// users  ·  login, own profile, and (super_admin only) user & role management
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const HttpError = require('../utils/HttpError');
const { ROLES, ALL_ROLES, ROLE_LABELS, isRole } = require('../config/roles');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_TTL = process.env.JWT_EXPIRES_IN || '12h';

// Request values must be plain strings: objects/arrays in a JSON body would otherwise reach the SQL layer.
const str = (v) => (typeof v === 'string' ? v.trim() : '');

// bcrypt only uses the first 72 bytes; cap the length so huge passwords cannot be used to burn CPU.
const checkPassword = (pw) => {
  if (typeof pw !== 'string' || pw.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
  if (pw.length > 72) throw new HttpError(400, 'Password must be at most 72 characters.');
};

const parseId = (raw) => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, 'User not found.');
  return id;
};

const parseBool = (v, name) => {
  if (v === true || v === 1 || v === '1' || v === 'true') return true;
  if (v === false || v === 0 || v === '0' || v === 'false') return false;
  throw new HttpError(400, `${name} must be true or false.`);
};

const USER_COLUMNS = 'id, username, email, role, is_active, created_at, updated_at';

// Spend the same time on unknown e-mails as on real ones (stops account enumeration by response time).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

// POST /api/auth/login  -> { token, user: { id, username, email, role } }; the JWT carries { id, username, role }
const login = async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  const password = req.body?.password;
  if (!email || typeof password !== 'string' || !password) throw new HttpError(400, 'Please provide email and password.');

  const [users] = await pool.query('SELECT id, username, email, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1', [email]);
  const user = users[0];

  // always run one bcrypt comparison, whether or not the account exists
  const isMatch = await bcrypt.compare(password.slice(0, 72), user ? user.password_hash : DUMMY_HASH);

  // same answer for "unknown e-mail", "wrong password" and "deactivated account"
  if (!user || !isMatch || !user.is_active) throw new HttpError(401, 'Invalid email or password.');
  // a row left over from before the RBAC migration (old 'Admin' / 'Editor' / 'Viewer') has no valid role
  if (!isRole(user.role)) throw new HttpError(403, 'This account has no valid role. Ask a super admin to assign one.');

  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL, algorithm: 'HS256' });
  res.status(200).json({
    success: true, message: 'Login successful', token,
    user: { id: user.id, username: user.username, email: user.email, role: user.role }
  });
};

// GET /api/auth/profile
const getProfile = async (req, res) => {
  const [users] = await pool.query('SELECT id, username, email, role, is_active, created_at FROM users WHERE id = ? LIMIT 1', [req.user.id]);
  if (!users.length) throw new HttpError(404, 'User not found.');
  res.status(200).json({ success: true, user: users[0] });
};

// PUT /api/auth/profile  (own username / email / password; role and is_active can never be changed here)
const updateProfile = async (req, res) => {
  const userId = req.user.id;
  const [users] = await pool.query('SELECT id, username, email, password_hash FROM users WHERE id = ? LIMIT 1', [userId]);
  const user = users[0];
  if (!user) throw new HttpError(404, 'User not found.');

  const username = str(req.body?.username) || user.username;
  const email = (str(req.body?.email) || user.email).toLowerCase();
  const { current_password, new_password } = req.body || {};
  if (username.length > 100 || email.length > 150 || !EMAIL_RE.test(email)) throw new HttpError(400, 'Invalid username or email.');

  let password_hash = user.password_hash;
  if (new_password !== undefined && new_password !== '') {
    checkPassword(new_password);
    if (typeof current_password !== 'string' || !current_password) throw new HttpError(400, 'Current password is required to set a new password.');
    if (!(await bcrypt.compare(current_password.slice(0, 72), user.password_hash))) throw new HttpError(401, 'Incorrect current password.');
    password_hash = await bcrypt.hash(new_password, 10);
  }

  const [clash] = await pool.query('SELECT id FROM users WHERE (email = ? OR username = ?) AND id <> ? LIMIT 1', [email, username, userId]);
  if (clash.length) throw new HttpError(409, 'Username or Email already in use.');

  await pool.query('UPDATE users SET username = ?, email = ?, password_hash = ? WHERE id = ?', [username, email, password_hash, userId]);
  res.status(200).json({ success: true, message: 'Profile updated successfully.' });
};

// ---------------------------------------------------------------------------------------------------------
// User & role management (routes are guarded: super_admin only)
// ---------------------------------------------------------------------------------------------------------

// GET /api/auth/roles
const listRoles = (req, res) => {
  res.status(200).json({ success: true, data: ALL_ROLES.map((value) => ({ value, label: ROLE_LABELS[value] })) });
};

// GET /api/auth/users
const listUsers = async (req, res) => {
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS} FROM users ORDER BY id ASC`);
  res.status(200).json({ success: true, count: rows.length, data: rows });
};

// POST /api/auth/users  {username, email, password, role, is_active?}
const createUser = async (req, res) => {
  const username = str(req.body?.username);
  const email = str(req.body?.email).toLowerCase();
  const { password, role } = req.body || {};

  if (!username || !email || !password) throw new HttpError(400, 'Please provide username, email, password and role.');
  if (username.length > 100 || email.length > 150 || !EMAIL_RE.test(email)) throw new HttpError(400, 'Invalid username or email.');
  checkPassword(password);
  if (!isRole(role)) throw new HttpError(400, `role must be one of: ${ALL_ROLES.join(', ')}`);
  const isActive = req.body.is_active === undefined ? true : parseBool(req.body.is_active, 'is_active');

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1', [email, username]);
  if (existing.length) throw new HttpError(409, 'Username or Email already exists.');

  const password_hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    'INSERT INTO users (username, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?)',
    [username, email, password_hash, role, isActive ? 1 : 0]
  );
  const [rows] = await pool.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [result.insertId]);
  res.status(201).json({ success: true, message: 'User created.', data: rows[0] });
};

// Runs `work(conn, target)` in a transaction with the active super_admin rows locked, so two simultaneous requests
// can never remove the last active super_admin between them.
const withUserLock = async (id, work) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('SELECT id FROM users WHERE role = ? AND is_active = 1 FOR UPDATE', [ROLES.SUPER_ADMIN]);
    const [rows] = await conn.query(`SELECT ${USER_COLUMNS}, password_hash FROM users WHERE id = ? LIMIT 1 FOR UPDATE`, [id]);
    if (!rows.length) throw new HttpError(404, 'User not found.');
    const result = await work(conn, rows[0]);
    await conn.commit();
    return result;
  } catch (err) {
    try { await conn.rollback(); } catch { /* connection already gone */ }
    throw err;
  } finally {
    conn.release();
  }
};

const otherActiveSuperAdmins = async (conn, excludeId) => {
  const [rows] = await conn.query('SELECT COUNT(*) AS n FROM users WHERE role = ? AND is_active = 1 AND id <> ?', [ROLES.SUPER_ADMIN, excludeId]);
  return Number(rows[0].n);
};

// PUT /api/auth/users/:id  {username?, email?, role?, is_active?, new_password?}   (partial update)
const updateUser = async (req, res) => {
  const id = parseId(req.params.id);
  const body = req.body || {};
  const isSelf = id === req.user.id;

  const updated = await withUserLock(id, async (conn, target) => {
    const username = body.username !== undefined ? str(body.username) : target.username;
    const email = body.email !== undefined ? str(body.email).toLowerCase() : target.email;
    if (!username || username.length > 100 || !email || email.length > 150 || !EMAIL_RE.test(email)) throw new HttpError(400, 'Invalid username or email.');

    let role = target.role;
    if (body.role !== undefined) {
      if (!isRole(body.role)) throw new HttpError(400, `role must be one of: ${ALL_ROLES.join(', ')}`);
      role = body.role;
    }
    let isActive = !!target.is_active;
    if (body.is_active !== undefined) isActive = parseBool(body.is_active, 'is_active');

    if (isSelf && (role !== target.role || !isActive)) {
      throw new HttpError(400, 'You cannot change your own role or deactivate your own account. Ask another super admin.');
    }
    const losesSuperAdmin = target.role === ROLES.SUPER_ADMIN && target.is_active && (role !== ROLES.SUPER_ADMIN || !isActive);
    if (losesSuperAdmin && (await otherActiveSuperAdmins(conn, id)) === 0) {
      throw new HttpError(400, 'There must always be at least one active super_admin.');
    }

    let password_hash = target.password_hash;
    if (body.new_password !== undefined && body.new_password !== '') {
      checkPassword(body.new_password);
      password_hash = await bcrypt.hash(body.new_password, 10);
    }

    const [clash] = await conn.query('SELECT id FROM users WHERE (email = ? OR username = ?) AND id <> ? LIMIT 1', [email, username, id]);
    if (clash.length) throw new HttpError(409, 'Username or Email already in use.');

    await conn.query('UPDATE users SET username = ?, email = ?, role = ?, is_active = ?, password_hash = ? WHERE id = ?',
      [username, email, role, isActive ? 1 : 0, password_hash, id]);
    const [rows] = await conn.query(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, [id]);
    return rows[0];
  });

  res.status(200).json({ success: true, message: 'User updated.', data: updated });
};

// DELETE /api/auth/users/:id
const deleteUser = async (req, res) => {
  const id = parseId(req.params.id);
  if (id === req.user.id) throw new HttpError(400, 'You cannot delete your own account.');

  await withUserLock(id, async (conn, target) => {
    if (target.role === ROLES.SUPER_ADMIN && target.is_active && (await otherActiveSuperAdmins(conn, id)) === 0) {
      throw new HttpError(400, 'There must always be at least one active super_admin.');
    }
    await conn.query('DELETE FROM users WHERE id = ?', [id]);
  });

  res.status(200).json({ success: true, message: 'User deleted.' });
};

module.exports = { login, getProfile, updateProfile, listRoles, listUsers, createUser, updateUser, deleteUser };
