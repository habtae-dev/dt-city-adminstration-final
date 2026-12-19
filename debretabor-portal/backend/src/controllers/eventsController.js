// events  ·  public: published only  ·  newest event date first
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readSingleFile } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, whereBuilder, sendPage, found } = require('../utils/query');

const COLUMNS = 'id, title_en, title_am, description_en, description_am, event_date, start_time, end_time, location_en, location_am, image_url, is_published, created_at, updated_at';
const ORDER = 'event_date DESC, start_time DESC, id DESC';
const SEARCH = ['title_en', 'title_am', 'location_en', 'location_am'];

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM events WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.search(SEARCH, req.query.search);
  return sendPage(res, pool, { table: 'events', columns: COLUMNS, where, orderBy: ORDER, paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Event')), 'Event');
  if (!row.is_published) found(null, 'Event');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.text('description_en');
  f.text('description_am');
  f.date('event_date', { required: true });
  f.time('start_time');
  f.time('end_time');
  f.string('location_en', 255, { required: true });
  f.string('location_am', 255);
  f.bool('is_published');
  if (!f.hasErrors()) {
    const merged = { ...(current || {}), ...f.values };
    if (merged.start_time && merged.end_time && merged.end_time < merged.start_time) f.check({ end_time: 'end_time must not be before start_time' });
  }
  if (f.hasErrors()) throw f.failure();

  const values = { ...f.values };
  const replaced = [];
  const image = readSingleFile(req, { field: 'image', column: 'image_url', current });
  if (image) { values.image_url = image.value; replaced.push(...image.replaced); }
  return { values, replaced };
};

const create = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const { values } = readInput(req, null);
    const [result] = await pool.query('INSERT INTO events SET ?', [values]);
    res.status(201).json({ success: true, message: 'Event created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Event')), 'Event');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE events SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Event updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Event')), 'Event');
  await pool.query('DELETE FROM events WHERE id = ?', [current.id]);
  removeFiles(current.image_url);
  res.status(200).json({ success: true, message: 'Event deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
