// Role model of the dashboard. The API is the real gatekeeper (it answers 401 / 403); this file only decides
// what the UI shows, and MUST be kept in step with backend/src/config/roles.js and the route guards.
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  COUNCIL_ADMIN: 'council_admin',
  GOV_ADMIN: 'gov_admin',
  PROJECT_ADMIN: 'project_admin',
  SERVICE_ADMIN: 'service_admin',
  COMMS_ADMIN: 'comms_admin'
};

export const ROLE_LABELS = {
  super_admin: 'Central Admin',
  council_admin: 'Council Admin',
  gov_admin: 'Government Admin',
  project_admin: 'Projects Admin',
  service_admin: 'Services Admin',
  comms_admin: 'Communications Admin'
};

// Roles allowed per dashboard page, besides super_admin who may open everything.
// An empty array = every signed-in account; ['super_admin'] style pages use CENTRAL.
const { COUNCIL_ADMIN, GOV_ADMIN, PROJECT_ADMIN, SERVICE_ADMIN, COMMS_ADMIN } = ROLES;
const ANY = null;
const CENTRAL = [];

export const PAGE_ACCESS = {
  '/admin/dashboard': ANY,
  '/admin/profile': ANY,
  '/admin/news': [COMMS_ADMIN],
  '/admin/tenders': [COMMS_ADMIN],
  '/admin/vacancies': [COMMS_ADMIN],
  '/admin/events': [COMMS_ADMIN],
  '/admin/noticeboard': [COMMS_ADMIN],
  '/admin/photogallery': [COMMS_ADMIN],
  '/admin/videogallery': [COMMS_ADMIN],
  '/admin/places': [COMMS_ADMIN],
  '/admin/business': [COMMS_ADMIN],
  '/admin/projects': [PROJECT_ADMIN],
  '/admin/council': [COUNCIL_ADMIN],
  '/admin/executive': [GOV_ADMIN],
  '/admin/subcities': [GOV_ADMIN],
  '/admin/complaints': [SERVICE_ADMIN],
  '/admin/about': CENTRAL,
  '/admin/cityfacts': CENTRAL,
  '/admin/subscribers': CENTRAL,
  '/admin/users': CENTRAL
};

export const getUser = () => {
  try { return JSON.parse(localStorage.getItem('adminUser') || 'null'); } catch { return null; }
};

export const isSignedIn = () => !!localStorage.getItem('adminToken') && !!getUser();

export const canAccess = (user, path) => {
  if (!user || !user.role) return false;
  if (user.role === ROLES.SUPER_ADMIN) return true;
  const allowed = PAGE_ACCESS[path];
  if (allowed === undefined) return false;   // unknown page: deny
  if (allowed === ANY) return true;
  return allowed.includes(user.role);
};

export const clearSession = () => {
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminUser');
};
