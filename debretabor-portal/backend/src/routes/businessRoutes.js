const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const business = require('../controllers/doingBusinessController');

const staff = guard(ROLES.COMMS_ADMIN);
const withDocument = upload.fields([{ name: 'document', maxCount: 1 }]);

// ---- Explore: doing business (document) -------------------------------------------------------------
router.get('/business', business.list);
router.get('/business/admin/all', staff, business.adminList);
router.get('/business/:id', business.getById);
router.post('/business', staff, withDocument, business.create);
router.put('/business/:id', staff, withDocument, business.update);
router.delete('/business/:id', staff, business.remove);

module.exports = router;
