# RBAC setup: Debre Tabor City Administration Portal

The portal moved from one central admin model (`Admin` / `Editor` / `Viewer`) to **six scoped roles**. The API is
the real gatekeeper (it answers **401** when nobody is signed in and **403** when the role is not allowed); the
admin dashboard mirrors the rules to hide menus and show a **403 Access Denied** screen.

## Roles

| Role | Can create / edit / delete |
|---|---|
| `super_admin` (Central Admin) | **Everything**: all modules below, users & roles, About City, City Facts, e-mail subscribers (list / delete / broadcast / test), dashboard counters |
| `council_admin` | Council: overview, administrative structure, speaker, standing committees |
| `gov_admin` | Government: cabinet, mayors, structure, bureau (`/executive`) and sub-cities (`/executive/sub-cities`) |
| `project_admin` | Programs and projects |
| `service_admin` | Citizen complaints (read, handle, delete, private attachments) |
| `comms_admin` | Gallery, video, news, noticeboard, tenders, vacancies, events, Explore (tourism places, doing business) |

* `super_admin` always passes every role check, so a route never has to list it.
* Public `GET` routes (published content, complaint submit/track, newsletter subscribe/unsubscribe) stay public.
* Every `/admin/all` (drafts) route is restricted to the module's role, not just "any signed-in user".
* The role is read from the database on every request (JWT carries it too, but the database wins), so changing a role or deactivating an account takes effect immediately.
* `GET /api/stats` now requires a login (it was public) and returns only the counters the caller's role manages.

## 1. Database migration (existing installs)

Back up first, then run the migration against your existing database (MariaDB 10.4+ / MySQL 8):

```bash
mysqldump -u <user> -p debretaborPortal users > users_backup.sql
mysql -u <user> -p debretaborPortal < database/migrations/001_rbac_roles.sql
```

What it does (safe to run twice):

* `Admin` becomes **`super_admin`**.
* `Editor` / `Viewer` become `comms_admin` but are **deactivated**: the old roles had no module scope, so a super admin must pick the right new role and re-activate each one (Dashboard > Users & Roles).
* `users.role` becomes `ENUM('super_admin','council_admin','gov_admin','project_admin','service_admin','comms_admin') NOT NULL`.
* The last query shows the number of active super admins. If it is `0`, run `cd backend && npm run create-admin`.

Fresh installs: `database/schema.sql` already has the new column (no migration needed). Note that it drops and recreates all tables.

## 2. Run

```bash
# backend
cd backend
npm install
npm run create-admin                 # first super_admin (asks for username, e-mail, password). Also promotes an existing e-mail.
npm run dev                          # http://localhost:5000  (/health)

# admin dashboard
cd ../admin && npm install && npm run dev      # http://localhost:5174/admin/login

# public site
cd ../client && npm install && npm run dev
```

Sign in as the super admin, open **Users & Roles**, and create one account per module admin.
Non-interactive: `ADMIN_PASSWORD='...' npm run create-admin -- admin you@example.org`.

## 3. API additions (super_admin only)

| Method & path | Purpose |
|---|---|
| `GET /api/auth/roles` | the six roles |
| `GET /api/auth/users` | list accounts |
| `POST /api/auth/users` | `{username, email, password, role, is_active?}` |
| `PUT /api/auth/users/:id` | partial update: username, email, role, is_active, new_password |
| `DELETE /api/auth/users/:id` | delete an account |

Safety rules enforced by the server: you cannot change your own role, deactivate or delete yourself, and the last
active `super_admin` can never be demoted, deactivated or deleted. Login and profile responses include `role`.

## 4. What was cleaned up / changed

* `routes/index.js`: removed ~200 lines of commented-out legacy routes and stale imports; mounts are grouped by module and **`sub-citiesRoutes` is mounted before `executiveCabinetRoutes`**, so `/executive/sub-cities` is never captured by `/executive/:id`.
* **Bug fixed, sub-cities:** the backend served `/api/sub-cities` while the admin dashboard and docs used `/api/executive/sub-cities`, which `/executive/:id` swallowed. Sub-cities now live at `/api/executive/sub-cities`; the public client (`client/src/api/publicApi.js`) was updated to match. `/api/sub-cities` no longer exists.
* **Bug fixed, vacancies:** `vacanciesRoutes.js` used `upload.single()` but the controller reads `req.files`, so an attached document was silently ignored. It now uses `upload.fields()` like every other route.
* Removed the legacy `verifyEditor` / `verifyAdmin` guards and unused imports (`verifyAdmin`, `upload`) from route files. All 19 route files are still needed (each one is a mounted module), so none were deleted.
* Replaced the commented-out `register` in `authController.js` with real user management; `authMiddleware.js` now exports `verifyToken`, `requireRole(...roles)` and `guard(...roles)` (both chained).
* `POST /api/subscribers/test` (controller and rate limit existed, route was commented out) is enabled for `super_admin`.
* Added `backend/scripts/createAdmin.js`. `package.json` and the README referenced `npm run create-admin`, but the script was missing.
* New `backend/src/config/roles.js` is the single source of truth; an unknown role name in a route throws at start-up.
* Admin: `auth.js` (role map), `ProtectedRoute`, `AccessDenied` (403 screen), role-filtered sidebar, role-filtered dashboard counters/charts, `UserManagement` page, `/admin/subcities` route (the dashboard card linked to it but no route existed). The sidebar re-reads the role from the server on load.

## 5. Notes and decisions

* **System Settings / Online Services:** the project has no such modules, so no placeholders were added. `super_admin` has the system tools that do exist (mail status, test e-mail, broadcast, stats). `service_admin` manages complaints, the only service module that exists in the backend.
* Dashboard counters are filtered per role instead of being `super_admin`-only, so each module admin still gets a useful home page.
* Keep `admin/src/auth.js` in step with the backend guards if you add modules; a page missing from its map is denied by default.

## 6. Verification performed

Against a real MariaDB 10.11: the migration was applied to the previous schema with Admin / Editor / Viewer rows (and run twice); then a script exercised 6 roles x every admin endpoint (GET, plus guard checks on POST/PUT/DELETE), anonymous and invalid-token 401s, public routes, the sub-cities ordering, per-role stats, and the user-management safety rules. All checks passed. The admin app builds with Vite and lints with 0 errors.
