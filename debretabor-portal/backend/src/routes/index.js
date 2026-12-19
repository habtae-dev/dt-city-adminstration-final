// Every endpoint of the API. Each file below owns one module and guards its own write / staff routes with
// guard(...roles) from middleware/authMiddleware.js. GET routes of published content stay public.
//
//   Role                Modules
//   super_admin         everything (users & roles, about city, city facts, subscribers, stats, ...)
//   council_admin       /council
//   gov_admin           /executive, /executive/sub-cities
//   project_admin       /projects
//   service_admin       /complaints
//   comms_admin         /news /tenders /vacancies /events /noticeboard /photos /videos /places /business
//
// Standard shape of a content resource <r>:
//   GET    /api/<r>             public list (published / active only)
//   GET    /api/<r>/admin/all   every row incl. drafts            module role
//   GET    /api/<r>/:id         public single row
//   POST   /api/<r>             create                            module role
//   PUT    /api/<r>/:id         partial update                    module role
//   DELETE /api/<r>/:id         delete + remove uploaded files    module role
// "/admin/all" is always declared before "/:id" so it is never mistaken for an id.
const express = require('express');
const api = express.Router();

api.use('/auth', require('./authRoutes'));
api.use('/', require('./dashboardCounterRoutes'));

// Announcements
api.use('/', require('./newsRoutes'));
api.use('/', require('./tendersRoutes'));
api.use('/', require('./vacanciesRoutes'));
api.use('/', require('./eventsRoutes'));
api.use('/', require('./noticeboardRoutes'));

// Media
api.use('/', require('./photoRoutes'));
api.use('/', require('./videosRoutes'));

// Explore
api.use('/', require('./tourismRoutes'));
api.use('/', require('./businessRoutes'));

// Projects
api.use('/', require('./projectsRoutes'));

// Council
api.use('/', require('./councilRoutes'));

// Government. ORDER MATTERS: "/executive/sub-cities" must be registered before "/executive/:id",
// otherwise the :id route captures "sub-cities" and the sub-city endpoints are unreachable.
api.use('/', require('./sub-citiesRoutes'));
api.use('/', require('./executiveCabinetRoutes'));

// Services
api.use('/', require('./complaintRoutes'));

// Central admin
api.use('/', require('./aboutCityRoutes'));
api.use('/', require('./cityFactRoutes'));
api.use('/', require('./subscribersRoutes'));

module.exports = api;
