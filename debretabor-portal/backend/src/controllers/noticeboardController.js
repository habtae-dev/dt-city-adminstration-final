// noticeboard  ·  public: is_active = 1 AND not expired  ·  Urgent > Important > Normal, then newest
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const PRIORITIES = ['Normal', 'Important', 'Urgent'];
const COLUMNS = 'id, title_en, title_am, notice_body_en, notice_body_am, target_audience, priority, document_url, is_active, expiry_date, created_at, updated_at';
const ORDER = "FIELD(priority, 'Urgent', 'Important', 'Normal'), created_at DESC, id DESC";
const PUBLIC_RULE = 'is_active = 1 AND expiry_date >= CURDATE()';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM noticeboard WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed(PUBLIC_RULE);
  where.eq('priority', PRIORITIES.includes(qs(req.query.priority)) ? qs(req.query.priority) : '');
  where.search(['title_en', 'title_am', 'notice_body_en', 'notice_body_am'], req.query.search);
  return sendPage(res, pool, { table: 'noticeboard', columns: COLUMNS, where, orderBy: ORDER, paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const id = parseId(req.params.id, 'Notice');
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM noticeboard WHERE id = ? AND ${PUBLIC_RULE} LIMIT 1`, [id]);
  res.status(200).json({ success: true, data: found(rows[0], 'Notice') });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.text('notice_body_en', { required: true });
  f.text('notice_body_am');
  f.string('target_audience', 150, { notNull: true });
  f.enum('priority', PRIORITIES, { notNull: true });
  f.bool('is_active');
  f.date('expiry_date', { required: true });
  if (f.hasErrors()) throw f.failure();

  const values = { ...f.values };
  const replaced = [];
  const doc = readSingleFile(req, { field: 'document', column: 'document_url', current });
  if (doc) { values.document_url = doc.value; replaced.push(...doc.replaced); }
  return { values, replaced };
};

const create = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const { values } = readInput(req, null);
    const [result] = await pool.query('INSERT INTO noticeboard SET ?', [values]);
    res.status(201).json({ success: true, message: 'Notice created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Notice')), 'Notice');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE noticeboard SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Notice updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Notice')), 'Notice');
  await pool.query('DELETE FROM noticeboard WHERE id = ?', [current.id]);
  removeFiles(current.document_url);
  res.status(200).json({ success: true, message: 'Notice deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
