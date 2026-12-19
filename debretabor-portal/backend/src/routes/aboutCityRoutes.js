const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const about = require('../controllers/aboutCityController');

const centralOnly = guard();                             // super_admin only
const withImage = upload.fields([{ name: 'image', maxCount: 1 }]);

// ---- about city: static city information. One row per category, saved with upsert, never deleted -----
router.get('/about', about.list);                                      // public
router.get('/about/admin/all', centralOnly, about.adminList);
router.get('/about/:category', about.getByCategory);                   // public
router.post('/about', centralOnly, withImage, about.save);
router.put('/about/:category', centralOnly, withImage, about.save);

module.exports = router;
