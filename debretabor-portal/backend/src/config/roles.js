// Single source of truth for the RBAC model. Every route file and controller takes role names from here,
// so a typo in a role name fails at start-up instead of silently locking people out (or letting them in).
//
//   super_admin    Central admin (Mayor Office / IT). Passes EVERY role check, plus is the only role that may
//                  manage users, About City, City Facts, e-mail subscribers and the system tools.
//   council_admin  Council modules.
//   gov_admin      Government modules: executive cabinet, mayors, structure, bureau, sub-cities.
//   project_admin  Programs and projects.
//   service_admin  Citizen complaints (and online services).
//   comms_admin    Media (photos, videos), announcements (news, noticeboard, tenders, vacancies, events)
//                  and Explore (tourism places, doing business).
const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  COUNCIL_ADMIN: 'council_admin',
  GOV_ADMIN: 'gov_admin',
  PROJECT_ADMIN: 'project_admin',
  SERVICE_ADMIN: 'service_admin',
  COMMS_ADMIN: 'comms_admin'
});

const ALL_ROLES = Object.freeze(Object.values(ROLES));

const ROLE_LABELS = Object.freeze({
  super_admin: 'Central Admin',
  council_admin: 'Council Admin',
  gov_admin: 'Government Admin',
  project_admin: 'Projects Admin',
  service_admin: 'Services Admin',
  comms_admin: 'Communications Admin'
});

const isRole = (value) => typeof value === 'string' && ALL_ROLES.includes(value);

// true when `role` may use something that `allowed` lists. super_admin always may.
// const hasAccess = (role, allowed) => role === ROLES.SUPER_ADMIN || (Array.isArray(allowed) && allowed.includes(role));

// true when `role` may use something that `allowed` lists. super_admin always may.
const hasAccess = (role, allowed) =>
  role === ROLES.SUPER_ADMIN || (Array.isArray(allowed) && allowed.includes(role));

// const hasAccess = (role, allowed) => Array.isArray(allowed) && allowed.includes(role);
module.exports = { ROLES, ALL_ROLES, ROLE_LABELS, isRole, hasAccess };
