// news  ·  public: published only  ·  dashboard: everything  ·  newest first
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readMultiFiles, asList } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const PUBLIC_COLUMNS = 'id, title_en, title_am, content_en, content_am, category, images, is_published, created_at, updated_at';
const ADMIN_COLUMNS = `${PUBLIC_COLUMNS}, author_id`;

const fetchById = async (id, columns = ADMIN_COLUMNS) => {
  const [rows] = await pool.query(`SELECT ${columns} FROM news WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => async (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', qs(req.query.category));
  where.search(['title_en', 'title_am', 'content_en', 'content_am'], req.query.search);
  await sendPage(res, pool, {
    table: 'news', columns: admin ? ADMIN_COLUMNS : PUBLIC_COLUMNS, where,
    orderBy: 'created_at DESC, id DESC', paging: pageParams(req.query, admin ? 500 : 100)
  });
};

const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'News article'), `${PUBLIC_COLUMNS}`), 'News article');
  if (!row.is_published) found(null, 'News article');
  res.status(200).json({ success: true, data: row });
};

// Reads the allow-listed fields. `current` = existing row (update) or null (create).
const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.text('content_en', { required: true });
  f.text('content_am');
  f.string('category', 100, { notNull: true });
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
    values.author_id = req.user.id;
    const [result] = await pool.query('INSERT INTO news SET ?', [values]);
    res.status(201).json({ success: true, message: 'News article created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'News article')), 'News article');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE news SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced); // old files are deleted only after the SQL succeeded
    }
    res.status(200).json({ success: true, message: 'News article updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'News article')), 'News article');
  await pool.query('DELETE FROM news WHERE id = ?', [current.id]);
  removeFiles(asList(current.images));
  res.status(200).json({ success: true, message: 'News article deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
