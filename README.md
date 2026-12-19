<div align="center">

# 🏛️ Debre Tabor City Administration Portal
### Bilingual (English / አማርኛ) Public Website · Staff Dashboard · REST API

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8%2B-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

</div>

---

## 1. 📌 Overview

A bilingual (**English / አማርኛ**) city portal with three parts: a public website, a staff dashboard, and a REST API backed by MySQL.

| Component | Stack | Dev URL |
| :--- | :--- | :--- |
| **`backend/`** | Express 5, `mysql2`, JWT, `multer`, `nodemailer` | `:5000` |
| **`client/`** | React, Vite, Tailwind *(public site)* | `:5173` |
| **`admin/`** | React, Vite *(staff dashboard)* | `:5174/admin/login` |
| **`database/schema.sql`** | MySQL 8, **18 tables** | `n/a` |

---

## 2. 🏗️ Architecture

```text
citizens ──► client ─┐
                     ├──► backend (Express) ──► MySQL (debretaborPortal)
staff    ──► admin ──┘           │
                                 ├──► uploads/ (public)
                                 └──► private-uploads/ (complaints)
```

* **Hand-written controllers:** Every CRUD operation is in a controller.
* **Middleware:** JWT auth with a DB re-check, file upload checks, rate limiting, and error handling.
* **Bilingual convention:** Text columns come in `x_en` / `x_am` pairs. English is required and Amharic is optional. The client shows Amharic when present, otherwise English.
* **Visibility:** Tables with `is_published` / `is_active` hide drafts from public endpoints. The dashboard reads `/admin/all`. Notices also expire via `expiry_date`.

---

## 3. 🗄️ Data & API Map

| Domain | Tables → API |
| :--- | :--- |
| 📢 **Announcements** | `news`, `tenders`, `vacancies`, `events`, `noticeboard` → `/api/<name>` |
| 🖼️ **Media** | `photo_gallery`, `video_gallery` → `/api/photos`, `/api/videos` |
| 🏙️ **City info** | `about_city`, `places`, `doing_business`, `projects`, `city_facts` |
| 🏛️ **Government** | `council_contents` → `/api/council`<br>`executive_contents`, `sub_cities` → `/api/executive`, `/api/executive/sub-cities` |
| 🤝 **Citizen services** | `complaints` → `/api/complaints/*`<br>`subscribers` → `/api/subscribers/*` |
| 👥 **Staff** | `users` → `/api/auth/*` |

> **📊 Dashboard Counters:** Come from **`GET /api/stats`** (requires authentication and returns only role-scoped counters).

---

## 4. 🔐 Roles (RBAC)

*Role-based access control — details and migration: [`RBAC_SETUP.md`](./RBAC_SETUP.md)*

| Role | Manages |
| :--- | :--- |
| **`super_admin`** | Everything, incl. users & roles, About City, City Facts, subscribers |
| **`council_admin`** | Council *(overview, structure, speaker, standing committees)* |
| **`gov_admin`** | Executive cabinet, mayors, structure, bureau, sub-cities |
| **`project_admin`** | Programs and projects |
| **`service_admin`** | Citizen complaints |
| **`comms_admin`** | News, noticeboard, tenders, vacancies, events, photos, videos, places, doing business |

* Users are managed by a `super_admin` in the dashboard (**Users & Roles**) or via `/api/auth/users`.
* The first `super_admin` is created with `npm run create-admin`.

---

## 5. 🛡️ Security

### 🔑 Authentication
* JWTs are **HS256 only** and last **12 hours**.
* The user is **re-read from MySQL on every request**, so `role` and `is_active` come from the database.
* `JWT_SECRET` must be at least **32 characters**, or the server refuses to start.
* **bcrypt** is used for passwords *(cost 10, length 8–72)*.
* Login returns one generic `401`, always runs one `bcrypt` comparison, and is limited to **8 attempts per 15 minutes per e-mail** on top of the per-IP limit.

### 🧹 Input & SQL
* All SQL is **parameterised**, and column names come only from the resource configs.
* Writes accept only configured fields.
* Object and array injection is blocked *(plain strings only, `urlencoded` with `extended: false`)*.
* `LIKE` wildcards are escaped, and `limit` is capped at **500**.

### 📁 Uploads
* Checks cover the **extension**, the **declared type**, and the **real header bytes** (`JPEG`, `PNG`, `WEBP`, `PDF`, `MP4`, `WEBM`, `MKV`, `MOV`, `AVI`).
* File names are random **64-bit** values.
* Rejected files are deleted.
* Complaint attachments live in **`private-uploads/`** and are served only to staff.
* A posted `/uploads/...` path is accepted only if it is the record's own file.

### 🌐 Headers & Limits
* API headers: `CSP default-src 'none'; sandbox`, `X-Frame-Options DENY`, `Permissions-Policy`, and `HSTS` in production.
* A CORS denial returns **`403`**.
* Rate limits apply to all routes, with a **1 MB JSON limit**.

### ✉️ Subscription Controls
* Signup returns the same **`201`** for new, existing, and re-activated addresses *(limited to 10 per hour per IP)*.
* Every mail has a one-click unsubscribe link with a **256-bit token**.
* Messages are HTML-escaped.
* Broadcasts are limited to **10 per hour**.
* The mailer never throws.

> **⚠️ Known Limits**
> * The admin JWT is in `localStorage`, so XSS would expose it. Mitigate with a CSP, or move to an `HttpOnly` cookie plus CSRF token.
> * The rate limiter is **in memory**. Use Redis for multiple instances.
> * There is no CAPTCHA on complaints.
> * Uploads are not virus-scanned *(add ClamAV if needed)*.
> * Content edits are not audit-logged.
> * Run `npm audit` before each release.

---

## 6. 📧 E-mail

It sends four kinds of mail: **complaint received**, **complaint status/response**, **subscription confirmation**, and **subscriber updates**. All mails are bilingual, and subscribers get their chosen language.

### Gmail Setup
1. Enable **2-Step Verification** on the Google account.
2. Create a **16-character App Password** *(the normal password will not work)*.
3. Set in `backend/.env`:
   ```env
   SMTP_SERVICE=gmail
   SMTP_USER=name@gmail.com
   SMTP_PASS=<app password>
   PUBLIC_SITE_URL=<real site URL>
   ```
4. Run `npm install` and restart *(`.env` is read only at startup)*.
5. Check the startup log, then: **Dashboard → E-mail Subscribers → E-mail status → Send test e-mail**.

*Other providers use `SMTP_HOST`, `SMTP_PORT` (`587`, or `465` with `SMTP_SECURE=true`), `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`.*

| Error | Fix |
| :--- | :--- |
| **`535 / EAUTH`** | Use an App Password |
| **`ENOTFOUND / ETIMEDOUT`** | Check host, port, and firewall |
| **`nodemailer not installed`** | Run `npm install` in `backend/`, then restart |
| **Links point to localhost** | Set `PUBLIC_SITE_URL` and `VITE_PUBLIC_SITE_URL` |
| **Nothing arrives** | Check spam; the sender is always the logged-in address |

> **Quota:** Gmail allows about **500 messages a day**. For larger lists use **Brevo**, **Mailgun**, or **SES** with SPF/DKIM/DMARC.

---

## 7. 💻 Setup (Development)

```bash
# 1. Database
# Fresh install (drops/recreates tables — first run only):
mysql -u <user> -p debretaborPortal < database/schema.sql
# Existing installs (RBAC role migration — back up users table first):
# mysql -u <user> -p debretaborPortal < database/migrations/001_rbac_roles.sql

# 2. Backend & initial super_admin
cd backend
cp .env.example .env      # fill in DB_*, JWT_SECRET, CORS_ORIGINS, SMTP_*
npm install
ADMIN_PASSWORD='...' npm run create-admin -- admin you@example.org
npm run dev               # /health

# 3. Public client
cd ../client && npm install && npm run dev

# 4. Admin dashboard
cd ../admin && npm install && npm run dev
```

### Verification & Builds
```bash
cd backend && npm test && npm audit
cd ../admin && npm run lint && npm run build
cd ../client && npm run build
```

### Environment Keys
* **`backend`:** `DB_*`, `JWT_SECRET`, `CORS_ORIGINS`, `TRUST_PROXY`, `NODE_ENV`, `DB_TIMEZONE`, `SMTP_*`, `MAIL_FROM`, `PUBLIC_SITE_URL`
* **`client`:** `VITE_API_BASE_URL`, `VITE_API_ORIGIN`, `VITE_ADMIN_URL`, `VITE_CONTACT_*`
* **`admin`:** `VITE_API_ORIGIN`, `VITE_PUBLIC_SITE_URL`

---

## 8. 🚀 Production Deployment

**Requirements:** `Node 20+` · `MySQL 8` *(or MariaDB 10.5+)* · `nginx` · Domain with **HTTPS**

* **Database:** Run `schema.sql` once. Create a dedicated user with only `SELECT`, `INSERT`, `UPDATE`, `DELETE` on `debretaborPortal`. Schedule `mysqldump` and back up `uploads/` and `private-uploads/`.
* **API:** Set `NODE_ENV=production` and `TRUST_PROXY=true`. Run `npm ci --omit=dev`, then `create-admin`, then `node src/server.js` *(or `pm2 start src/server.js --name dt-api`)*. The process user must be able to write both upload folders.
* **Front ends:** Set the `VITE_*` values, run `npm ci && npm run build` in `client/` and `admin/`, and serve the `dist/` folders. Both are SPAs and need a fallback to `index.html`.
* **nginx:**
  * Add one server block for the API with `client_max_body_size 110m`, proxying to `127.0.0.1:5000` with `X-Forwarded-For` and `Host`.
  * Add one static block each for the client and admin, using `try_files $uri /index.html`.
  * Add TLS (`certbot`).
  * Add the security headers: `CSP` *(with `API_HOST` filled in)*, `nosniff`, `Referrer-Policy`, and `HSTS`.
  * Set `CORS_ORIGINS` to both front-end origins.

### ✅ Release Checklist
- [ ] New random `JWT_SECRET`, and no `.env` in git
- [ ] Production env vars set
- [ ] Non-root MySQL user, with a tested restore
- [ ] `npm audit` clean and `npm test` passing
- [ ] `VITE_*` contact details filled in, and the two starter city facts edited or deleted and the city area added
- [ ] First `super_admin` created, and one login per role tested
- [ ] Test complaint submitted, tracked, and its attachment opened as staff

---

## 9. 🚧 Not Yet Built

* An audit log
* CAPTCHA
* A scheduled digest e-mail *(broadcasts are manual)*

---

## 📄 License

....................................
