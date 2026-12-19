const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const news = require('../controllers/newsController');

const staff = guard(ROLES.COMMS_ADMIN);                  // comms_admin (and super_admin)
const withImages = upload.fields([{ name: 'images', maxCount: 5 }]);

// ---- news (up to 5 images) --------------------------------------------------------------------------
router.get('/news', news.list);                                  // public
router.get('/news/admin/all', staff, news.adminList);            // drafts included
router.get('/news/:id', news.getById);                           // public
router.post('/news', staff, withImages, news.create);
router.put('/news/:id', staff, withImages, news.update);
router.delete('/news/:id', staff, news.remove);

module.exports = router;
