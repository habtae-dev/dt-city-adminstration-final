const express = require('express');
const router = express.Router();
const { guard } = require('../middleware/authMiddleware');
const subscribers = require('../controllers/subscribersController');

const centralOnly = guard();                             // super_admin only

// ---- e-mail subscribers -----------------------------------------------------------------------------
// citizens (public)
router.post('/subscribers', subscribers.subscribe);
router.post('/subscribers/unsubscribe', subscribers.unsubscribe);
// staff (super_admin): fixed paths BEFORE "/:id"
router.post('/subscribers/broadcast', centralOnly, subscribers.broadcast);
router.post('/subscribers/test', centralOnly, subscribers.testMail);
router.get('/subscribers/mail-status', centralOnly, subscribers.mailStatus);
router.get('/subscribers', centralOnly, subscribers.list);
router.delete('/subscribers/:id', centralOnly, subscribers.remove);

module.exports = router;
