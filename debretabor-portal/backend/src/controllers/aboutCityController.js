// about_city  ·  exactly ONE row per category (UNIQUE): history | geography | community | city_administration
// Addressed by category, saved with "upsert" (create the row the first time, update it afterwards). No delete.
const pool = require('../config/db');
const HttpError = require('../utils/HttpError');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const CATEGORIES = ['history', 'geography', 'community', 'city_administration'];
const COLUMNS = 'id, category, title_en, title_am, content_en, content_am, image_url, is_published, created_at, updated_at';

const fetchByCategory = async (category) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM about_city WHERE category = ? LIMIT 1`, [category]);
  return rows[0] || null;
};

const categoryParam = (raw) => {
  if (!CATEGORIES.includes(raw)) throw new HttpError(404, 'About section not found.');
  return raw;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', CATEGORIES.includes(qs(req.query.category)) ? qs(req.query.category) : '');
  return sendPage(res, pool, { table: 'about_city', columns: COLUMNS, where, orderBy: 'id ASC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getByCategory = async (req, res) => {
  const row = found(await fetchByCategory(categoryParam(req.params.category)), 'About section');
  if (!row.is_published) found(null, 'About section');
  res.status(200).json({ success: true, data: row });
};

// POST /api/about {category,...}   or   PUT /api/about/:category
const save = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const category = categoryParam(req.params.category ?? (req.body || {}).category);
    const current = await fetchByCategory(category);

    const f = readBody(req.body, { partial: !!current });
    f.string('title_en', 255, { required: true });
    f.string('title_am', 255);
    f.text('content_en', { required: true });
    f.text('content_am');
    f.bool('is_published');
    if (f.hasErrors()) throw f.failure();

    const values = { ...f.values };
    const replaced = [];
    const image = readSingleFile(req, { field: 'image', column: 'image_url', current });
    if (image) { values.image_url = image.value; replaced.push(...image.replaced); }

    if (current) {
      if (Object.keys(values).length) {
        await pool.query('UPDATE about_city SET ? WHERE id = ?', [values, current.id]);
        removeFiles(replaced);
      }
      return res.status(200).json({ success: true, message: 'About section updated successfully.', data: await fetchByCategory(category) });
    }
    await pool.query('INSERT INTO about_city SET ?', [{ ...values, category }]);
    res.status(201).json({ success: true, message: 'About section created successfully.', data: await fetchByCategory(category) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

module.exports = { list, adminList, getByCategory, save };
