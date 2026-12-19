const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const cityFacts = require('../controllers/cityFactsController');

const centralOnly = guard();                             // super_admin only
const noFiles = upload.fields([]);

// ---- city facts ("City at a glance" on the home page) -----------------------------------------------
router.get('/city-facts', cityFacts.list);
router.get('/city-facts/admin/all', centralOnly, cityFacts.adminList);
router.get('/city-facts/:id', cityFacts.getById);
router.post('/city-facts', centralOnly, noFiles, cityFacts.create);
router.put('/city-facts/:id', centralOnly, noFiles, cityFacts.update);
router.delete('/city-facts/:id', centralOnly, cityFacts.remove);

module.exports = router;
