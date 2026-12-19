// Small SQL helpers shared by the controllers. They never touch user-chosen column names:
// every column below is written by a controller as a string literal.
const HttpError = require('./HttpError');

const MAX_LIMIT = 500;

// "/:id" -> positive integer, otherwise 404 (so "/news/abc" is simply "not found")
const parseId = (raw, label = 'Record') => {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, `${label} not found.`);
  return n;
};

// ?page= &limit=  ->  { page, limit, offset }
// Public lists default to 100 rows, dashboard lists to MAX_LIMIT (the dashboard filters client-side, so it needs everything).
const pageParams = (query, defaultLimit = 100) => {
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), MAX_LIMIT);
  const page = Math.max(parseInt(query.page, 12) || 1, 1);
  return { page, limit, offset: (page - 1) * limit };
};

// A plain-string query value or ''. Arrays/objects (?status[]=x) are ignored.
const qs = (v) => (typeof v === 'string' ? v.trim() : '');

// Collects WHERE conditions + parameters.
const whereBuilder = () => {
  const conds = [];
  const params = [];
  return {
    // fixed SQL condition written by the controller, e.g. 'is_published = 1'
    fixed: (sql) => conds.push(sql),
    // column = ?   (ignored when the value is empty)
    eq(column, value) {
      if (value !== '' && value !== undefined && value !== null) { conds.push(`${column} = ?`); params.push(value); }
    },
    // (colA LIKE ? OR colB LIKE ?)   with % _ \ escaped
    search(columns, term) {
      const t = qs(term).slice(0, 100);
      if (!t) return;
      const like = `%${t.replace(/[\\%_]/g, '\\$&')}%`;
      conds.push(`(${columns.map((c) => `${c} LIKE ?`).join(' OR ')})`);
      columns.forEach(() => params.push(like));
    },
    sql: () => (conds.length ? `WHERE ${conds.join(' AND ')}` : ''),
    params
  };
};

// Runs "SELECT <columns> FROM <table> <where> ORDER BY <orderBy> LIMIT/OFFSET" + the matching COUNT(*)
// and sends ONE response shape for every list endpoint:
//   { success, count, total, page, limit, totalPages, data }
async function sendPage(res, pool, { table, columns, where, orderBy, paging, map }) {
  const [rows] = await pool.query(
    `SELECT ${columns} FROM ${table} ${where.sql()} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...where.params, paging.limit, paging.offset]
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM ${table} ${where.sql()}`, where.params);
  res.status(200).json({
    success: true,
    count: rows.length,
    total,
    page: paging.page,
    limit: paging.limit,
    totalPages: Math.max(Math.ceil(total / paging.limit), 1),
    data: map ? rows.map(map) : rows
  });
}

const found = (row, label) => {
  if (!row) throw new HttpError(404, `${label} not found.`);
  return row;
};

module.exports = { MAX_LIMIT, parseId, pageParams, qs, whereBuilder, sendPage, found };
