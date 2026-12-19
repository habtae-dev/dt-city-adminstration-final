// doing_business  ·  category: Investment Guide | Business License | Incentives | Opportunities  ·  public: published only
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const CATEGORIES = ['Investment Guide', 'Business License', 'Incentives', 'Opportunities'];
const COLUMNS = 'id, title_en, title_am, category, content_en, content_am, document_url, is_published, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM doing_business WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', CATEGORIES.includes(qs(req.query.category)) ? qs(req.query.category) : '');
  where.search(['title_en', 'title_am', 'content_en', 'content_am'], req.query.search);
  return sendPage(res, pool, { table: 'doing_business', columns: COLUMNS, where, orderBy: 'created_at DESC, id DESC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Business guide')), 'Business guide');
  if (!row.is_published) found(null, 'Business guide');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.enum('category', CATEGORIES, { required: true });
  f.text('content_en', { required: true });
  f.text('content_am');
  f.bool('is_published');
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
    const [result] = await pool.query('INSERT INTO doing_business SET ?', [values]);
    res.status(201).json({ success: true, message: 'Business guide created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Business guide')), 'Business guide');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE doing_business SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Business guide updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Business guide')), 'Business guide');
  await pool.query('DELETE FROM doing_business WHERE id = ?', [current.id]);
  removeFiles(current.document_url);
  res.status(200).json({ success: true, message: 'Business guide deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
