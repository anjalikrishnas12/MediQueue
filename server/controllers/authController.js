const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const StaffUser = require('../models/StaffUser');
const { validateLoginInput } = require('../utils/validators');

/**
 * POST /api/auth/login
 * Authenticates staff using email and bcrypt-hashed password.
 */
async function login(req, res, next) {
  try {
    const { isValid, errors, data } = validateLoginInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email and password.',
        errors,
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication is not configured properly.',
      });
    }

    const staffUser = await StaffUser.findOne({ email: data.email }).select('+passwordHash');
    if (!staffUser) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const passwordMatches = await bcrypt.compare(data.password, staffUser.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const expiresIn = process.env.JWT_EXPIRES_IN || '1d';
    const token = jwt.sign(
      {
        sub: staffUser._id.toString(),
        role: staffUser.role,
      },
      secret,
      { expiresIn }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: {
          id: staffUser._id,
          name: staffUser.name,
          email: staffUser.email,
          role: staffUser.role,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns basic details of the currently authenticated staff user.
 */
async function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
}

module.exports = {
  login,
  getCurrentUser,
};
