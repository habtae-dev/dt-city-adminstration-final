const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const noticeboard = require('../controllers/noticeboardController');

const staff = guard(ROLES.COMMS_ADMIN);
const withDocument = upload.fields([{ name: 'document', maxCount: 1 }]);

// ---- noticeboard (document) -------------------------------------------------------------------------
router.get('/noticeboard', noticeboard.list);
router.get('/noticeboard/admin/all', staff, noticeboard.adminList);
router.get('/noticeboard/:id', noticeboard.getById);
router.post('/noticeboard', staff, withDocument, noticeboard.create);
router.put('/noticeboard/:id', staff, withDocument, noticeboard.update);
router.delete('/noticeboard/:id', staff, noticeboard.remove);

module.exports = router;
