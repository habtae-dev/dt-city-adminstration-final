const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { guard } = require('../middleware/authMiddleware');
const { ROLES } = require('../config/roles');
const complaints = require('../controllers/complaintsController');

const staff = guard(ROLES.SERVICE_ADMIN);                // service_admin (and super_admin)

// ---- complaints -------------------------------------------------------------------------------------
// citizens (public)
router.post('/complaints/submit', upload.privateSingle('attachment'), complaints.submitComplaint);
router.get('/complaints/track/:tracking_code', complaints.trackComplaint);
// staff: complaints hold phone numbers and private attachments. "/:id/attachment" and "/:id" never clash with "/track/..."
router.get('/complaints', staff, complaints.getAllComplaints);
router.get('/complaints/:id/attachment', staff, complaints.downloadAttachment);
router.get('/complaints/:id', staff, complaints.getComplaintById);
router.put('/complaints/:id', staff, complaints.updateComplaintStatus);
router.delete('/complaints/:id', staff, complaints.deleteComplaint);

module.exports = router;
