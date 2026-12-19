// photo_gallery  ·  an album = title + 1..10 images  ·  public: published only
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readMultiFiles, asList } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const COLUMNS = 'id, title_en, title_am, images, category, is_published, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM photo_gallery WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', qs(req.query.category));
  where.search(['title_en', 'title_am', 'category'], req.query.search);
  return sendPage(res, pool, { table: 'photo_gallery', columns: COLUMNS, where, orderBy: 'created_at DESC, id DESC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Photo album')), 'Photo album');
  if (!row.is_published) found(null, 'Photo album');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.string('category', 100, { notNull: true });
  f.bool('is_published');
  if (f.hasErrors()) throw f.failure();

  const values = { ...f.values };
  const replaced = [];
  const images = readMultiFiles(req, { field: 'images', column: 'images', current, max: 10, required: true });
  if (images) { values.images = images.value; replaced.push(...images.replaced); }
  return { values, replaced };
};

const create = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const { values } = readInput(req, null);
    const [result] = await pool.query('INSERT INTO photo_gallery SET ?', [values]);
    res.status(201).json({ success: true, message: 'Photo album created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Photo album')), 'Photo album');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE photo_gallery SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Photo album updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Photo album')), 'Photo album');
  await pool.query('DELETE FROM photo_gallery WHERE id = ?', [current.id]);
  removeFiles(asList(current.images));
  res.status(200).json({ success: true, message: 'Photo album deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
