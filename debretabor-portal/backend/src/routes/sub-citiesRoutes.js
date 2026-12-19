const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const subCities = require('../controllers/subCitiesController');

const staff = guard(ROLES.GOV_ADMIN);
const noFiles = upload.fields([]);

// ---- sub-cities: live under /executive/sub-cities (what the admin dashboard and docs use) ------------
// Must be mounted BEFORE executiveCabinetRoutes (see routes/index.js).
router.get('/executive/sub-cities', subCities.list);
router.get('/executive/sub-cities/admin/all', staff, subCities.adminList);
router.get('/executive/sub-cities/:id', subCities.getById);
router.post('/executive/sub-cities', staff, noFiles, subCities.create);
router.put('/executive/sub-cities/:id', staff, noFiles, subCities.update);
router.delete('/executive/sub-cities/:id', staff, subCities.remove);

module.exports = router;
