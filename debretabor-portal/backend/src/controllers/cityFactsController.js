// city_facts  ·  the "City at a glance" cards on the home page  ·  public: published only  ·  sort_order, then id
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { parseId, pageParams, whereBuilder, sendPage, found } = require('../utils/query');

const COLUMNS = 'id, label_en, label_am, value_en, value_am, note_en, note_am, icon, sort_order, is_published, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM city_facts WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.search(['label_en', 'label_am'], req.query.search);
  return sendPage(res, pool, { table: 'city_facts', columns: COLUMNS, where, orderBy: 'sort_order ASC, id ASC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'City fact')), 'City fact');
  if (!row.is_published) found(null, 'City fact');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('label_en', 100, { required: true });
  f.string('label_am', 100);
  f.string('value_en', 100, { required: true });
  f.string('value_am', 100);
  f.string('note_en', 150);
  f.string('note_am', 150);
  f.string('icon', 16);
  f.int('sort_order', { notNull: true });
  f.bool('is_published');
  if (f.hasErrors()) throw f.failure();
  return f.values;
};

const create = async (req, res) => {
  const values = readInput(req, null);
  const [result] = await pool.query('INSERT INTO city_facts SET ?', [values]);
  res.status(201).json({ success: true, message: 'City fact created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
};

const update = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'City fact')), 'City fact');
  const values = readInput(req, current);
  if (Object.keys(values).length) await pool.query('UPDATE city_facts SET ? WHERE id = ?', [values, current.id]);
  res.status(200).json({ success: true, message: 'City fact updated successfully.', data: await fetchById(current.id) });
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'City fact')), 'City fact');
  await pool.query('DELETE FROM city_facts WHERE id = ?', [current.id]);
  res.status(200).json({ success: true, message: 'City fact deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
