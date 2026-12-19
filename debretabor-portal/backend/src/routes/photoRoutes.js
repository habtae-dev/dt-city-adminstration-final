const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const photos = require('../controllers/photoGalleryController');

const staff = guard(ROLES.COMMS_ADMIN);
const withImages = upload.fields([{ name: 'images', maxCount: 10 }]);

// ---- photo albums (1-10 images) ---------------------------------------------------------------------
router.get('/photos', photos.list);
router.get('/photos/admin/all', staff, photos.adminList);
router.get('/photos/:id', photos.getById);
router.post('/photos', staff, withImages, photos.create);
router.put('/photos/:id', staff, withImages, photos.update);
router.delete('/photos/:id', staff, photos.remove);

module.exports = router;
