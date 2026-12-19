// places  ·  category: Park | Monument | Museum  ·  public: published only
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readMultiFiles, asList } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const CATEGORIES = ['Park', 'Monument', 'Museum'];
const COLUMNS = 'id, name_en, name_am, category, description_en, description_am, location_en, location_am, google_maps_url, images, is_published, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM places WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', CATEGORIES.includes(qs(req.query.category)) ? qs(req.query.category) : '');
  where.search(['name_en', 'name_am', 'description_en', 'description_am'], req.query.search);
  return sendPage(res, pool, { table: 'places', columns: COLUMNS, where, orderBy: 'created_at DESC, id DESC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Place')), 'Place');
  if (!row.is_published) found(null, 'Place');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('name_en', 255, { required: true });
  f.string('name_am', 255);
  f.enum('category', CATEGORIES, { required: true });
  f.text('description_en');
  f.text('description_am');
  f.string('location_en', 255);
  f.string('location_am', 255);
  f.url('google_maps_url', 500);
  f.bool('is_published');
  if (f.hasErrors()) throw f.failure();

  const values = { ...f.values };
  const replaced = [];
  const images = readMultiFiles(req, { field: 'images', column: 'images', current, max: 5 });
  if (images) { values.images = images.value; replaced.push(...images.replaced); }
  return { values, replaced };
};

const create = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const { values } = readInput(req, null);
    const [result] = await pool.query('INSERT INTO places SET ?', [values]);
    res.status(201).json({ success: true, message: 'Place created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Place')), 'Place');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE places SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Place updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Place')), 'Place');
  await pool.query('DELETE FROM places WHERE id = ?', [current.id]);
  removeFiles(asList(current.images));
  res.status(200).json({ success: true, message: 'Place deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
