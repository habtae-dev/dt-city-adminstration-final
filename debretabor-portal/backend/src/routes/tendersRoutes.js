const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const tenders = require('../controllers/tendersController');

const staff = guard(ROLES.COMMS_ADMIN);
const withDocument = upload.fields([{ name: 'document', maxCount: 1 }]);

// ---- tenders (document) -----------------------------------------------------------------------------
router.get('/tenders', tenders.list);
router.get('/tenders/admin/all', staff, tenders.adminList);
router.get('/tenders/:id', tenders.getById);
router.post('/tenders', staff, withDocument, tenders.create);
router.put('/tenders/:id', staff, withDocument, tenders.update);
router.delete('/tenders/:id', staff, tenders.remove);

module.exports = router;
