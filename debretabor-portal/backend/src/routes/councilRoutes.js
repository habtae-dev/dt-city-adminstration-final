const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const council = require('../controllers/councilController');

const staff = guard(ROLES.COUNCIL_ADMIN);
const withImageAndDocument = upload.fields([{ name: 'image', maxCount: 1 }, { name: 'document', maxCount: 1 }]);

// ---- city council: overview, structure, speaker, standing committees (image + document) -------------
router.get('/council', council.list);
router.get('/council/admin/all', staff, council.adminList);
router.get('/council/:id', council.getById);
router.post('/council', staff, withImageAndDocument, council.create);
router.put('/council/:id', staff, withImageAndDocument, council.update);
router.delete('/council/:id', staff, council.remove);

module.exports = router;
