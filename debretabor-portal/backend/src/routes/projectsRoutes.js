const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const projects = require('../controllers/projectsController');

const staff = guard(ROLES.PROJECT_ADMIN);
const withImagesAndDocument = upload.fields([{ name: 'images', maxCount: 5 }, { name: 'document', maxCount: 1 }]);

// ---- programs & projects (up to 5 images + document) ------------------------------------------------
router.get('/projects', projects.list);
router.get('/projects/admin/all', staff, projects.adminList);
router.get('/projects/:id', projects.getById);
router.post('/projects', staff, withImagesAndDocument, projects.create);
router.put('/projects/:id', staff, withImagesAndDocument, projects.update);
router.delete('/projects/:id', staff, projects.remove);

module.exports = router;
