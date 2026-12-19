// Reads and validates the fields of ONE request body.
// Only the names a controller asks for are ever read, so a controller's list of calls IS its allow-list:
// unknown keys in the body are ignored and column names never come from user input.
//
//   const f = readBody(req.body, { partial: false });   // create: required fields are enforced
//   f.string('title_en', 255, { required: true });
//   f.enum('status', ['Open', 'Closed']);
//   if (f.hasErrors()) throw f.failure();
//   pool.query(..., f.values)
//
// partial: true (update) -> only the fields that were actually sent are returned; omitted fields stay untouched.
const HttpError = require("./HttpError");
const { coerce, SKIP } = require("./fields");

function readBody(body, { partial = false } = {}) {
  const src = body && typeof body === "object" ? body : {};
  const values = {};
  const errors = {};

  const add = (name, spec) => {
    try {
      const raw = src[name];
      // on create, a required field that was not sent at all is an error (coerce() skips undefined)
      const v = coerce(
        spec,
        !partial && spec.required && raw === undefined ? "" : raw,
      );
      if (v !== SKIP) values[name] = v;
    } catch (e) {
      errors[name] = `${name} ${e.message}`;
    }
  };

  return {
    values,
    errors,
    string: (name, max, opts = {}) =>
      add(name, { type: "string", max, ...opts }),
    text: (name, opts = {}) => add(name, { type: "text", ...opts }),
    url: (name, max = 500, opts = {}) =>
      add(name, { type: "url", max, ...opts }),
    int: (name, opts = {}) => add(name, { type: "int", ...opts }),
    decimal: (name, opts = {}) => add(name, { type: "decimal", ...opts }),
    bool: (name) => add(name, { type: "bool" }),
    enum: (name, allowed, opts = {}) =>
      add(name, { type: "enum", values: allowed, ...opts }),
    date: (name, opts = {}) => add(name, { type: "date", ...opts }),
    datetime: (name, opts = {}) => add(name, { type: "datetime", ...opts }),
    time: (name, opts = {}) => add(name, { type: "time", ...opts }),
    // extra rule that needs several fields (e.g. end after start); `merged` = current row + new values
    check: (problems) => Object.assign(errors, problems || {}),
    hasErrors: () => Object.keys(errors).length > 0,
    failure: () => new HttpError(400, Object.values(errors).join("; "), errors),
  };
}

module.exports = { readBody };
