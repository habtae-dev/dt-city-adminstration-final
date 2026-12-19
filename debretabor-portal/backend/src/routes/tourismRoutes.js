const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const places = require('../controllers/placesController');

const staff = guard(ROLES.COMMS_ADMIN);
const withImages = upload.fields([{ name: 'images', maxCount: 5 }]);

// ---- Explore: tourism places - parks, monuments, museums (up to 5 images) ---------------------------
router.get('/places', places.list);
router.get('/places/admin/all', staff, places.adminList);
router.get('/places/:id', places.getById);
router.post('/places', staff, withImages, places.create);
router.put('/places/:id', staff, withImages, places.update);
router.delete('/places/:id', staff, places.remove);

module.exports = router;
