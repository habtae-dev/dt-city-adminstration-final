-- =====================================================================================================
-- Migration 001: single-admin model  ->  Role-Based Access Control (6 roles)
-- Target: MariaDB 10.4+ / MySQL 8, database `debretaborPortal`.
--
--   mysql -u <user> -p debretaborPortal < database/migrations/001_rbac_roles.sql
--
-- Safe to run more than once. Takes no data away:
--   Admin   -> super_admin   (the central admin keeps full access)
--   Editor / Viewer -> comms_admin, but DEACTIVATED. The old roles had no module scope, so a super_admin
--                      must choose the right new role and re-activate each of them (Admin Portal > Users).
-- Back up first:  mysqldump -u <user> -p debretaborPortal users > users_backup.sql
-- =====================================================================================================

-- 1) Widen the ENUM so old and new values can coexist while rows are converted.
ALTER TABLE users
  MODIFY COLUMN role ENUM('Admin','Editor','Viewer',
                          'super_admin','council_admin','gov_admin','project_admin','service_admin','comms_admin')
  NOT NULL DEFAULT 'Editor';

-- 2) Convert existing rows.
UPDATE users SET role = 'super_admin' WHERE role = 'Admin';
UPDATE users SET role = 'comms_admin', is_active = 0 WHERE role IN ('Editor','Viewer');

-- 3) Lock the column down to the six RBAC roles (no default: every account is created with an explicit role).
ALTER TABLE users
  MODIFY COLUMN role ENUM('super_admin','council_admin','gov_admin','project_admin','service_admin','comms_admin')
  NOT NULL;

-- 4) Check the result. You need at least one ACTIVE super_admin to sign in and manage users.
SELECT id, username, email, role, is_active FROM users ORDER BY id;
SELECT COUNT(*) AS active_super_admins FROM users WHERE role = 'super_admin' AND is_active = 1;
-- If that count is 0, run:  cd backend && npm run create-admin
