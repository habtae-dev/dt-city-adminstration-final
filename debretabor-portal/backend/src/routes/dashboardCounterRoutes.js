const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const dashboardCounterController = require('../controllers/statsController');

// Dashboard counters. Any signed-in staff account may call it, but the controller only returns the counters of
// the modules that account's role can manage (super_admin gets everything). Previously this route was public.
router.get('/stats', verifyToken, dashboardCounterController.getStats);

module.exports = router;
