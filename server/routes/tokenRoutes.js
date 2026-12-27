const express = require('express');
const {
  getDepartments,
  createToken,
  getTokenByNumber,
  getPublicQueueByDepartment,
} = require('../controllers/tokenController');
const { tokenCreationLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.get('/departments', getDepartments);
router.post('/tokens', tokenCreationLimiter, createToken);
router.get('/tokens/:tokenNumber', getTokenByNumber);
router.get('/queue/:department', getPublicQueueByDepartment);

module.exports = router;
