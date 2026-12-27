const express = require('express');
const { login, getCurrentUser } = require('../controllers/authController');
const { authenticateStaff } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/login', loginLimiter, login);
router.get('/me', authenticateStaff, getCurrentUser);

module.exports = router;
