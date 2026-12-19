// projects  ·  category: Program | Project  ·  public: published only
//
// Program vs Project (reflected in the validation below and in the dashboard / public pages):
//   Scope      Project = one focused deliverable            Program = a family of related projects
//   Duration   Project = clear start AND end date           Program = long-running, end date optional (may be ongoing)
//   Goal       Project = a specific output                  Program = broader strategic / civic outcome
//   Management Project = schedule + budget + execution      Program = coordinates projects towards the overall goal
// The schema has no link between the two, so the rules that can be enforced are about duration:
//   - a Project must have start_date AND end_date (end not before start)
//   - a Program needs no end_date (open-ended); if one is given it must not be before start_date
const pool = require('../config/db');
const { readBody } = require('../utils/input');
const { readMultiFiles, readSingleFile, asList } = require('../utils/uploadFields');
const { removeFiles, uploadedPaths } = require('../utils/files');
const { parseId, pageParams, qs, whereBuilder, sendPage, found } = require('../utils/query');

const CATEGORIES = ['Program', 'Project'];
const STATUSES = ['Planned', 'Ongoing', 'Completed', 'On Hold'];
const COLUMNS = 'id, category, title_en, title_am, description_en, description_am, status, budget, location_en, location_am, start_date, end_date, images, document_url, is_published, created_at, updated_at';

const fetchById = async (id) => {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM projects WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
};

const listWith = (admin) => (req, res) => {
  const where = whereBuilder();
  if (!admin) where.fixed('is_published = 1');
  where.eq('category', CATEGORIES.includes(qs(req.query.category)) ? qs(req.query.category) : '');
  where.eq('status', STATUSES.includes(qs(req.query.status)) ? qs(req.query.status) : '');
  where.search(['title_en', 'title_am', 'description_en', 'description_am'], req.query.search);
  // Ongoing work first, then planned, on hold, completed; newest first inside each group
  const orderBy = "FIELD(status, 'Ongoing', 'Planned', 'On Hold', 'Completed'), created_at DESC, id DESC";
  return sendPage(res, pool, { table: 'projects', columns: COLUMNS, where, orderBy, paging: pageParams(req.query, admin ? 500 : 100) });
};
const list = listWith(false);
const adminList = listWith(true);

const getById = async (req, res) => {
  const row = found(await fetchById(parseId(req.params.id, 'Project')), 'Project');
  if (!row.is_published) found(null, 'Project');
  res.status(200).json({ success: true, data: row });
};

const readInput = (req, current) => {
  const f = readBody(req.body, { partial: !!current });
  f.enum('category', CATEGORIES, { notNull: true });
  f.string('title_en', 255, { required: true });
  f.string('title_am', 255);
  f.text('description_en');
  f.text('description_am');
  f.enum('status', STATUSES, { notNull: true });
  f.decimal('budget', { min: 0 });
  f.string('location_en', 255);
  f.string('location_am', 255);
  f.date('start_date');
  f.date('end_date');
  f.bool('is_published');

  if (!f.hasErrors()) {
    const m = { category: 'Project', ...(current || {}), ...f.values }; // schema default for category is 'Project'
    const problems = {};
    if (m.category === 'Project') {
      if (!m.start_date) problems.start_date = 'start_date is required for a Project (it has a clear start and end)';
      if (!m.end_date) problems.end_date = 'end_date is required for a Project (it has a clear start and end)';
    }
    if (m.start_date && m.end_date && m.end_date < m.start_date) problems.end_date = 'end_date must not be before start_date';
    f.check(problems);
  }
  if (f.hasErrors()) throw f.failure();

  const values = { ...f.values };
  const replaced = [];
  const images = readMultiFiles(req, { field: 'images', column: 'images', current, max: 5 });
  if (images) { values.images = images.value; replaced.push(...images.replaced); }
  const doc = readSingleFile(req, { field: 'document', column: 'document_url', current });
  if (doc) { values.document_url = doc.value; replaced.push(...doc.replaced); }
  return { values, replaced };
};

const create = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const { values } = readInput(req, null);
    const [result] = await pool.query('INSERT INTO projects SET ?', [values]);
    res.status(201).json({ success: true, message: 'Project created successfully.', id: result.insertId, data: await fetchById(result.insertId) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const update = async (req, res) => {
  const uploaded = uploadedPaths(req);
  try {
    const current = found(await fetchById(parseId(req.params.id, 'Project')), 'Project');
    const { values, replaced } = readInput(req, current);
    if (Object.keys(values).length) {
      await pool.query('UPDATE projects SET ? WHERE id = ?', [values, current.id]);
      removeFiles(replaced);
    }
    res.status(200).json({ success: true, message: 'Project updated successfully.', data: await fetchById(current.id) });
  } catch (err) { removeFiles(uploaded); throw err; }
};

const remove = async (req, res) => {
  const current = found(await fetchById(parseId(req.params.id, 'Project')), 'Project');
  await pool.query('DELETE FROM projects WHERE id = ?', [current.id]);
  removeFiles(asList(current.images));
  removeFiles(current.document_url);
  res.status(200).json({ success: true, message: 'Project deleted successfully.' });
};

module.exports = { list, adminList, getById, create, update, remove };
