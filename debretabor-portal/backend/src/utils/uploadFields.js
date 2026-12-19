// Turns uploaded files (multer) + posted text fields into column values, and reports which OLD files
// are no longer referenced so the controller can delete them after the SQL succeeded.
//
// Single file column (image_url, document_url, video_url ...):
//   - a newly uploaded file wins
//   - a posted external link (http/https) is accepted
//   - a posted "/uploads/..." path is accepted ONLY when it is the record's own current file (never another record's)
//   - an empty posted value clears the column
//   - nothing posted -> column untouched
// Multiple files (JSON array column, e.g. images): the dashboard posts `existing_<field>` = JSON list of the
// files to keep; new uploads are appended.
const HttpError = require('./HttpError');
const { toUrl } = require('./files');

const filesOf = (req, field) => (req.files && !Array.isArray(req.files) ? req.files[field] || [] : []);

// -> null (leave the column alone) | { value, replaced: [old urls] }
function readSingleFile(req, { field, column, current = null, required = false }) {
  const body = req.body || {};
  const old = current ? current[column] : null;
  const upload = filesOf(req, field)[0];

  if (upload) return { value: toUrl(upload), replaced: old ? [old] : [] };

  const posted = body[column];
  if (posted === undefined) {
    if (required && !current) throw new HttpError(400, `${column} is required`, { [column]: `${column} is required` });
    return null;
  }
  if (typeof posted !== 'string') throw new HttpError(400, `${column} is not valid`, { [column]: `${column} is not valid` });

  const s = posted.trim();
  if (s === '') {
    if (required) throw new HttpError(400, `${column} is required`, { [column]: `${column} is required` });
    return { value: null, replaced: old ? [old] : [] };
  }
  if (s.startsWith('/uploads/')) {
    if (s !== old) throw new HttpError(400, `${column} must be an uploaded file or an http(s) link`, { [column]: 'must be an uploaded file or an http(s) link' });
    return null;
  }
  if (!/^https?:\/\//i.test(s) || s.length > 500) {
    throw new HttpError(400, `${column} must be an http(s) link`, { [column]: 'must be an http(s) link' });
  }
  return { value: s, replaced: old && old !== s ? [old] : [] };
}

const asList = (v) => {
  if (Array.isArray(v)) return v;
  if (typeof v !== 'string') return [];
  try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
};

// -> null (leave the column alone) | { value: JSON string, replaced: [removed urls] }
function readMultiFiles(req, { field, column, current = null, max = 10, required = false }) {
  const body = req.body || {};
  const fresh = filesOf(req, field).map(toUrl);
  const keepRaw = body[`existing_${field}`];
  const currentList = current ? asList(current[column]) : [];

  let finalList;
  if (!current) finalList = fresh;
  else if (fresh.length || keepRaw !== undefined) {
    const keep = keepRaw === undefined ? [] : asList(keepRaw).filter((u) => currentList.includes(u));
    finalList = keep.concat(fresh);
  } else {
    return null;
  }

  if (finalList.length > max) throw new HttpError(400, `${field}: at most ${max} files are allowed`, { [field]: `at most ${max} files` });
  if (required && finalList.length === 0) throw new HttpError(400, `${field}: at least one file is required`, { [field]: 'at least one file is required' });
  return { value: JSON.stringify(finalList), replaced: currentList.filter((u) => !finalList.includes(u)) };
}

module.exports = { readSingleFile, readMultiFiles, asList };
