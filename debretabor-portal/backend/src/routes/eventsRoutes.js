const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const events = require('../controllers/eventsController');

const staff = guard(ROLES.COMMS_ADMIN);
const withImage = upload.fields([{ name: 'image', maxCount: 1 }]);

// ---- events (poster image) --------------------------------------------------------------------------
router.get('/events', events.list);
router.get('/events/admin/all', staff, events.adminList);
router.get('/events/:id', events.getById);
router.post('/events', staff, withImage, events.create);
router.put('/events/:id', staff, withImage, events.update);
router.delete('/events/:id', staff, events.remove);

module.exports = router;
