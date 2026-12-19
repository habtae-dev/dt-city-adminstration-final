const express = require('express');
const router = express.Router();
const { verifyToken, guard } = require('../middleware/authMiddleware');
const auth = require('../controllers/authController');

const centralOnly = guard();                             // super_admin only

// public
router.post('/login', auth.login);

// any signed-in account: own profile (role and is_active can never be changed here)
router.get('/profile', verifyToken, auth.getProfile);
router.put('/profile', verifyToken, auth.updateProfile);

// user & role management: super_admin only
router.get('/roles', centralOnly, auth.listRoles);
router.get('/users', centralOnly, auth.listUsers);
router.post('/users', centralOnly, auth.createUser);
router.put('/users/:id', centralOnly, auth.updateUser);
router.delete('/users/:id', centralOnly, auth.deleteUser);

module.exports = router;
