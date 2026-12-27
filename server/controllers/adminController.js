const Token = require('../models/Token');
const { DEPARTMENTS, TOKEN_STATUSES } = require('../config/constants');
const { getHospitalTimezone, getDateKey } = require('../utils/dateUtils');
const {
  sanitizeString,
  escapeRegex,
  isValidDepartment,
  isValidStatus,
  isValidDateKey,
  isValidObjectId,
} = require('../utils/validators');

/**
 * GET /api/admin/tokens
 * Lists today's tokens (or a requested dateKey) with optional department,
 * status, and search filters. Protected by staff authentication.
 */
async function getAdminTokens(req, res, next) {
  try {
    const timezone = getHospitalTimezone();
    const requestedDate = sanitizeString(req.query.date);

    if (requestedDate && !isValidDateKey(requestedDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date parameter. Use YYYY-MM-DD.',
      });
    }

    const dateKey = requestedDate || getDateKey(new Date(), timezone);
    const filter = { dateKey };

    const department = sanitizeString(req.query.department);
    if (department && department !== 'All') {
      if (!isValidDepartment(department)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department filter.',
        });
      }
      filter.department = department;
    }

    const status = sanitizeString(req.query.status);
    if (status && status !== 'All') {
      if (!isValidStatus(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status filter.',
        });
      }
      filter.status = status;
    }

    const search = sanitizeString(req.query.search);
    if (search) {
      const safePattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ patientName: safePattern }, { tokenNumber: safePattern }];
    }

    const tokens = await Token.find(filter)
      .sort({ createdAt: 1, sequence: 1 })
      .select(
        'tokenNumber department dateKey sequence patientName mobileNumber age gender visitType visitDate status calledAt completedAt createdAt updatedAt'
      );

    return res.status(200).json({
      success: true,
      data: tokens,
      meta: {
        dateKey,
        timezone,
        count: tokens.length,
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/admin/tokens/:id/status
 * Updates a token's status to Waiting, Called, Completed, or Cancelled.
 */
async function updateTokenStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid token ID.',
      });
    }

    const status = sanitizeString(req.body?.status);
    if (!isValidStatus(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${TOKEN_STATUSES.join(', ')}.`,
      });
    }

    const update = { status };
    if (status === 'Called') {
      update.calledAt = new Date();
    } else if (status === 'Completed') {
      update.completedAt = new Date();
    } else if (status === 'Waiting') {
      update.calledAt = null;
      update.completedAt = null;
    }

    const updatedToken = await Token.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });

    if (!updatedToken) {
      return res.status(404).json({
        success: false,
        message: 'Token not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Token ${updatedToken.tokenNumber} updated to ${status}.`,
      data: updatedToken,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/admin/tokens/call-next
 * Atomically marks the earliest Waiting token for today (optionally scoped
 * to a specific department) as Called.
 */
async function callNextToken(req, res, next) {
  try {
    const timezone = getHospitalTimezone();
    const dateKey = getDateKey(new Date(), timezone);
    const department = sanitizeString(req.body?.department);

    const filter = { dateKey, status: 'Waiting' };
    if (department && department !== 'All') {
      if (!isValidDepartment(department)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid department selected.',
        });
      }
      filter.department = department;
    }

    const nextToken = await Token.findOneAndUpdate(
      filter,
      {
        status: 'Called',
        calledAt: new Date(),
      },
      {
        sort: { createdAt: 1, sequence: 1 },
        new: true,
      }
    );

    if (!nextToken) {
      return res.status(404).json({
        success: false,
        message: department && department !== 'All'
          ? `No waiting patients in ${department} right now.`
          : 'No waiting patients in the queue right now.',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Now calling token ${nextToken.tokenNumber} (${nextToken.department}).`,
      data: nextToken,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/admin/summary
 * Returns daily queue counts overall and broken down by department.
 */
async function getAdminSummary(req, res, next) {
  try {
    const timezone = getHospitalTimezone();
    const requestedDate = sanitizeString(req.query.date);

    if (requestedDate && !isValidDateKey(requestedDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date parameter. Use YYYY-MM-DD.',
      });
    }

    const dateKey = requestedDate || getDateKey(new Date(), timezone);

    const grouped = await Token.aggregate([
      { $match: { dateKey } },
      {
        $group: {
          _id: { department: '$department', status: '$status' },
          count: { $sum: 1 },
        },
      },
    ]);

    const totals = {
      total: 0,
      Waiting: 0,
      Called: 0,
      Completed: 0,
      Cancelled: 0,
    };

    const byDepartment = DEPARTMENTS.reduce((acc, dept) => {
      acc[dept.name] = {
        department: dept.name,
        prefix: dept.prefix,
        total: 0,
        Waiting: 0,
        Called: 0,
        Completed: 0,
        Cancelled: 0,
      };
      return acc;
    }, {});

    grouped.forEach(({ _id, count }) => {
      if (totals[_id.status] !== undefined) {
        totals[_id.status] += count;
        totals.total += count;
      }
      if (byDepartment[_id.department]) {
        byDepartment[_id.department][_id.status] += count;
        byDepartment[_id.department].total += count;
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        dateKey,
        timezone,
        updatedAt: new Date().toISOString(),
        totals,
        departments: Object.values(byDepartment),
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminTokens,
  updateTokenStatus,
  callNextToken,
  getAdminSummary,
};
