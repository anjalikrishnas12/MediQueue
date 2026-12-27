const express = require('express');
const {
  getAdminTokens,
  updateTokenStatus,
  callNextToken,
  getAdminSummary,
} = require('../controllers/adminController');
const { authenticateStaff } = require('../middleware/auth');

const router = express.Router();

// Protect every admin route behind staff authentication
router.use(authenticateStaff);

router.get('/tokens', getAdminTokens);
router.post('/tokens/call-next', callNextToken);
router.patch('/tokens/:id/status', updateTokenStatus);
router.get('/summary', getAdminSummary);

module.exports = router;
