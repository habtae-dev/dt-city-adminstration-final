// executive_contents  ·  category: mayor | cabinet | structure | bureau  ·  public: published only
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const CATEGORIES = ['mayor', 'cabinet', 'structure', 'bureau'];
const COLUMNS = 'id, category, title_en, title_am, person_name_en, person_name_am, position_en, position_am, content_en, content_am, image_url, document_url, is_published, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM executive_contents WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', CATEGORIES.includes(qs(req.query.category)) ? qs(req.query.category) : '');
  where.search(['title_en', 'title_am', 'person_name_en', 'person_name_am', 'position_en', 'position_am'], req.query.search);
  return sendPage(res, pool, { table: 'executive_contents', columns: COLUMNS, where, orderBy: 'created_at ASC, id ASC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Executive content')), 'Executive content');
  if (!row.is_published) found(null, 'Executive content');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.enum('category', CATEGORIES, { required: true });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.string('person_name_en', 150);
  f.string('person_name_am', 150);
  f.string('position_en', 150);
  f.string('position_am', 150);
  f.text('content_en');
  f.text('content_am');
  f.bool('is_published');
  if (f.hasErrors()) throw f.failure();

  const values = { ...f.values };
  const replaced = [];
  const image = readSingleFile(req, { field: 'image', column: 'image_url', current });
  if (image) { values.image_url = image.value; replaced.push(...image.replaced); }
  const doc = readSingleFile(req, { field: 'document', column: 'document_url', current });
  if (doc) { values.document_url = doc.value; replaced.push(...doc.replaced); }
  return { values, replaced };
};

const create = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const { values } = readInput(req, null);
    const [result] = await pool.query('INSERT INTO executive_contents SET ?', [values]);
    res.status(201).json({ success: true, message: 'Executive content created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Executive content')), 'Executive content');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE executive_contents SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Executive content updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Executive content')), 'Executive content');
  await pool.query('DELETE FROM executive_contents WHERE id = ?', [current.id]);
  removeFiles([current.image_url, current.document_url]);
  res.status(200).json({ success: true, message: 'Executive content deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
