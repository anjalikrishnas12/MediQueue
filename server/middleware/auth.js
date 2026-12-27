const jwt = require('jsonwebtoken');
const StaffUser = require('../models/StaffUser');

/**
 * Verifies the Bearer JWT token from the Authorization header and
 * attaches the authenticated staff user to req.user.
 */
async function authenticateStaff(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in to continue.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication token is missing.',
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication is not configured properly.',
      });
    }

    const decoded = jwt.verify(token, secret);
    const staffUser = await StaffUser.findById(decoded.sub).select('-passwordHash');

    if (!staffUser) {
      return res.status(401).json({
        success: false,
        message: 'Staff account no longer exists. Please sign in again.',
      });
    }

    req.user = staffUser;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired. Please sign in again.',
      });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token. Please sign in again.',
      });
    }
    return next(err);
  }
}

module.exports = {
  authenticateStaff,
};
