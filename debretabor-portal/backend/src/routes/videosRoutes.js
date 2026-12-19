const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const videos = require('../controllers/videoGalleryController');

const staff = guard(ROLES.COMMS_ADMIN);
const withVideo = upload.fields([{ name: 'video', maxCount: 1 }, { name: 'thumbnail', maxCount: 1 }]);

// ---- videos (uploaded file or link, optional thumbnail) ---------------------------------------------
router.get('/videos', videos.list);
router.get('/videos/admin/all', staff, videos.adminList);
router.get('/videos/:id', videos.getById);
router.post('/videos', staff, withVideo, videos.create);
router.put('/videos/:id', staff, withVideo, videos.update);
router.delete('/videos/:id', staff, videos.remove);

module.exports = router;
