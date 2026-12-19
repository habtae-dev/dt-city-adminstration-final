const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const executive = require('../controllers/executiveController');

const staff = guard(ROLES.GOV_ADMIN);
const withImageAndDocument = upload.fields([{ name: 'image', maxCount: 1 }, { name: 'document', maxCount: 1 }]);

// ---- executive: cabinet, mayors, structure, bureau (image + document) -------------------------------
// IMPORTANT: routes/index.js mounts sub-citiesRoutes BEFORE this file, otherwise "/executive/:id" below would
// capture "/executive/sub-cities" as if "sub-cities" were an id.
router.get('/executive', executive.list);
router.get('/executive/admin/all', staff, executive.adminList);
router.get('/executive/:id', executive.getById);
router.post('/executive', staff, withImageAndDocument, executive.create);
router.put('/executive/:id', staff, withImageAndDocument, executive.update);
router.delete('/executive/:id', staff, executive.remove);

module.exports = router;
