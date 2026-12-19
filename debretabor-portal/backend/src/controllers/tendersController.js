// tenders  ·  no draft flag in the schema, so public sees every row  ·  Open tenders first (soonest closing first)
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const STATUSES = ['Open', 'Closed', 'Awarded'];
const COLUMNS = 'id, reference_no, title_en, title_am, description_en, description_am, document_url, submission_place, submission_instructions_en, submission_instructions_am, closing_date, status, created_at, updated_at';
// Open tenders first, the one closing soonest on top; then closed/awarded ones, most recently closed first.
const ORDER = "(status = 'Open') DESC, CASE WHEN status = 'Open' THEN closing_date END ASC, closing_date DESC, id DESC";

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM tenders WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const list = async (req, res) => {
  const where = whereBuilder();
  where.eq('status', STATUSES.includes(qs(req.query.status)) ? qs(req.query.status) : '');
  where.search(['reference_no', 'title_en', 'title_am', 'description_en', 'description_am'], req.query.search);
  await sendPage(res, pool, { table: 'tenders', columns: COLUMNS, where, orderBy: ORDER, paging: pageParams(req.query, 100) });
};
const adminList = async (req, res) => {
  const where = whereBuilder();
  where.eq('status', STATUSES.includes(qs(req.query.status)) ? qs(req.query.status) : '');
  where.search(['reference_no', 'title_en', 'title_am', 'description_en', 'description_am'], req.query.search);
  await sendPage(res, pool, { table: 'tenders', columns: COLUMNS, where, orderBy: ORDER, paging: pageParams(req.query, 500) });
};

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Tender')), 'Tender');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('reference_no', 100, { required: true });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.text('description_en');
  f.text('description_am');
  f.string('submission_place', 255, { notNull: true });
  f.text('submission_instructions_en');
  f.text('submission_instructions_am');
  f.datetime('closing_date', { required: true });
  f.enum('status', STATUSES, { notNull: true });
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
    const [result] = await pool.query('INSERT INTO tenders SET ?', [values]);
    res.status(201).json({ success: true, message: 'Tender created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Tender')), 'Tender');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE tenders SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Tender updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Tender')), 'Tender');
  await pool.query('DELETE FROM tenders WHERE id = ?', [current.id]);
  removeFiles(current.document_url);
  res.status(200).json({ success: true, message: 'Tender deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
