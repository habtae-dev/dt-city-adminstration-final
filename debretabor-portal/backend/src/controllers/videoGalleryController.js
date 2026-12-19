// video_gallery  ·  video = uploaded file (field "video") OR an external link in video_url  ·  public: published only
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const COLUMNS = 'id, title_en, title_am, description_en, description_am, video_url, thumbnail_url, category, is_published, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM video_gallery WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', qs(req.query.category));
  where.search(['title_en', 'title_am', 'description_en', 'description_am'], req.query.search);
  return sendPage(res, pool, { table: 'video_gallery', columns: COLUMNS, where, orderBy: 'created_at DESC, id DESC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Video')), 'Video');
  if (!row.is_published) found(null, 'Video');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.text('description_en');
  f.text('description_am');
  f.string('category', 100, { notNull: true });
  f.bool('is_published');
  if (f.hasErrors()) throw f.failure();

  const values = { ...f.values };
  const replaced = [];
  // video_url is NOT NULL: an upload or a link is required on create, and it can never be cleared afterwards
  const video = readSingleFile(req, { field: 'video', column: 'video_url', current, required: true });
  if (video) { values.video_url = video.value; replaced.push(...video.replaced); }
  const thumb = readSingleFile(req, { field: 'thumbnail', column: 'thumbnail_url', current });
  if (thumb) { values.thumbnail_url = thumb.value; replaced.push(...thumb.replaced); }
  return { values, replaced };
};

const create = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const { values } = readInput(req, null);
    const [result] = await pool.query('INSERT INTO video_gallery SET ?', [values]);
    res.status(201).json({ success: true, message: 'Video created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Video')), 'Video');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE video_gallery SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Video updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Video')), 'Video');
  await pool.query('DELETE FROM video_gallery WHERE id = ?', [current.id]);
  removeFiles([current.video_url, current.thumbnail_url]);
  res.status(200).json({ success: true, message: 'Video deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
