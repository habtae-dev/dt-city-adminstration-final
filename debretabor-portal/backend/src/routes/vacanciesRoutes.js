const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const vacancies = require('../controllers/vacanciesController');

const staff = guard(ROLES.COMMS_ADMIN);
// fields() (not single()): the controller reads req.files.document, so single() silently dropped the attachment.
const withDocument = upload.fields([{ name: 'document', maxCount: 1 }]);

// ---- vacancies (document) ---------------------------------------------------------------------------
router.get('/vacancies', vacancies.list);
router.get('/vacancies/admin/all', staff, vacancies.adminList);
router.get('/vacancies/:id', vacancies.getById);
router.post('/vacancies', staff, withDocument, vacancies.create);
router.put('/vacancies/:id', staff, withDocument, vacancies.update);
router.delete('/vacancies/:id', staff, vacancies.remove);

module.exports = router;
