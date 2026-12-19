// vacancies  ·  no draft flag in the schema  ·  Open first (soonest deadline first), then closed ones
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const STATUSES = ['Open', 'Closed'];
const TYPES = ['Permanent', 'Contract'];
const COLUMNS = 'id, job_code, position_title_en, position_title_am, department, employment_type, quantity, description_en, description_am, qualifications_en, qualifications_am, document_url, application_place, deadline, status, created_at, updated_at';
const ORDER = "(status = 'Open') DESC, CASE WHEN status = 'Open' THEN deadline END ASC, deadline DESC, id DESC";

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM vacancies WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const buildWhere = (req) => {
  const where = whereBuilder();
  where.eq('status', STATUSES.includes(qs(req.query.status)) ? qs(req.query.status) : '');
  where.eq('employment_type', TYPES.includes(qs(req.query.employment_type)) ? qs(req.query.employment_type) : '');
  where.eq('department', qs(req.query.department));
  where.search(['job_code', 'position_title_en', 'position_title_am', 'department'], req.query.search);
  return where;
};

const list = (req, res) => sendPage(res, pool, { table: 'vacancies', columns: COLUMNS, where: buildWhere(req), orderBy: ORDER, paging: pageParams(req.query, 100) });
const adminList = (req, res) => sendPage(res, pool, { table: 'vacancies', columns: COLUMNS, where: buildWhere(req), orderBy: ORDER, paging: pageParams(req.query, 500) });

const getById = async (req, res) => {
  res.status(200).json({ success: true, data: found(await fetchById(parseId(req.params.id, 'Vacancy')), 'Vacancy') });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('job_code', 50, { required: true });
  f.string('position_title_en', 255, { required: true });
  f.string('position_title_am', 255);
  f.string('department', 150, { required: true });
  f.enum('employment_type', TYPES, { notNull: true });
  f.int('quantity', { min: 1, notNull: true });
  f.text('description_en');
  f.text('description_am');
  f.text('qualifications_en');
  f.text('qualifications_am');
  f.string('application_place', 255, { notNull: true });
  f.date('deadline', { required: true });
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
    const [result] = await pool.query('INSERT INTO vacancies SET ?', [values]);
    res.status(201).json({ success: true, message: 'Vacancy created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Vacancy')), 'Vacancy');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE vacancies SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Vacancy updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Vacancy')), 'Vacancy');
  await pool.query('DELETE FROM vacancies WHERE id = ?', [current.id]);
  removeFiles(current.document_url);
  res.status(200).json({ success: true, message: 'Vacancy deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
