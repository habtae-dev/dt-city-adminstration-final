// sub_cities  ·  public: is_active = 1  ·  A-Z by English name
// Schema note: the table only has head_office_location_am (no _en column).
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { parseId, pageParams, whereBuilder, sendPage, found } = require('../utils/query');

const COLUMNS = 'id, name_en, name_am, description_en, description_am, head_office_location_am, contact_phone, is_active, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM sub_cities WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_active = 1');
  where.search(['name_en', 'name_am'], req.query.search);
  return sendPage(res, pool, { table: 'sub_cities', columns: COLUMNS, where, orderBy: 'name_en ASC, id ASC', paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Sub-city')), 'Sub-city');
  if (!row.is_active) found(null, 'Sub-city');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.string('name_en', 150, { required: true });
  f.string('name_am', 150);
  f.text('description_en');
  f.text('description_am');
  f.string('head_office_location_am', 255);
  f.string('contact_phone', 50);
  f.bool('is_active');
  if (f.hasErrors()) throw f.failure();
  return f.values;
};

const create = async (req, res) => {
  const values = readInput(req, null);
  const [result] = await pool.query('INSERT INTO sub_cities SET ?', [values]);
  res.status(201).json({ success: true, message: 'Sub-city created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
};

const update = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Sub-city')), 'Sub-city');
  const values = readInput(req, current);
  if (Object.keys(values).length) await pool.query('UPDATE sub_cities SET ? WHERE id = ?', [values, current.id]);
  res.status(200).json({ success: true, message: 'Sub-city updated successfully.', data: await fetchById(current.id) });
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Sub-city')), 'Sub-city');
  await pool.query('DELETE FROM sub_cities WHERE id = ?', [current.id]);
  res.status(200).json({ success: true, message: 'Sub-city deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
