const Token = require('../models/Token');
const Counter = require('../models/Counter');
const { DEPARTMENTS, DEPARTMENT_MAP } = require('../config/constants');
const {
  getHospitalTimezone,
  getDateKey,
  formatTokenNumber,
  maskPatientName,
} = require('../utils/dateUtils');
const {
  sanitizeString,
  validateTokenRegistration,
  isValidDepartment,
  isValidDateKey,
  isValidTokenNumber,
} = require('../utils/validators');

/**
 * Atomically allocates the next sequential number for a department + dateKey.
 * Retries briefly if two requests race on the very first upsert of the day.
 */
async function allocateNextSequence(department, dateKey, maxRetries = 5) {
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      const counter = await Counter.findOneAndUpdate(
        { department, dateKey },
        { $inc: { sequence: 1 } },
        {
          new: true,
          upsert: true,
          setDefaultsOnInsert: true,
        }
      );
      return counter.sequence;
    } catch (err) {
      if (err.code === 11000 && attempt < maxRetries) {
        continue;
      }
      throw err;
    }
  }
  throw new Error('Could not allocate a unique token sequence number.');
}

/**
 * GET /api/departments
 * Returns public list of supported hospital departments.
 */
function getDepartments(_req, res) {
  return res.status(200).json({
    success: true,
    data: DEPARTMENTS,
    timezone: getHospitalTimezone(),
  });
}

/**
 * POST /api/tokens
 * Validates patient visit details, persists the visit, and generates a
 * unique department- and date-specific token number atomically.
 */
async function createToken(req, res, next) {
  try {
    const { isValid, errors, data } = validateTokenRegistration(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted fields and try again.',
        errors,
      });
    }

    const now = new Date();
    const timezone = getHospitalTimezone();
    const dateKey = getDateKey(now, timezone);

    let createdToken = null;
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const sequence = await allocateNextSequence(data.department, dateKey);
      const tokenNumber = formatTokenNumber(data.department, sequence);

      try {
        createdToken = await Token.create({
          tokenNumber,
          department: data.department,
          dateKey,
          sequence,
          patientName: data.patientName,
          mobileNumber: data.mobileNumber,
          age: data.age,
          gender: data.gender,
          visitType: data.visitType,
          visitDate: now,
          status: 'Waiting',
        });
        break;
      } catch (err) {
        if (err.code === 11000 && attempt < 5) {
          continue;
        }
        throw err;
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Token generated successfully.',
      data: {
        id: createdToken._id,
        tokenNumber: createdToken.tokenNumber,
        patientName: createdToken.patientName,
        department: createdToken.department,
        visitType: createdToken.visitType,
        dateKey: createdToken.dateKey,
        visitDate: createdToken.visitDate,
        createdAt: createdToken.createdAt,
        status: createdToken.status,
        timezone,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/tokens/:tokenNumber
 * Public token status lookup. Strictly omits mobile number, age, gender,
 * and full patient name to protect patient privacy.
 */
async function getTokenByNumber(req, res, next) {
  try {
    const rawTokenNumber = sanitizeString(req.params.tokenNumber).toUpperCase();
    if (!isValidTokenNumber(rawTokenNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid token number format. Example: GM-001.',
      });
    }

    const timezone = getHospitalTimezone();
    const queryDate = sanitizeString(req.query.date);
    if (queryDate && !isValidDateKey(queryDate)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Use YYYY-MM-DD.',
      });
    }
    const dateKey = queryDate || getDateKey(new Date(), timezone);

    const token = await Token.findOne({ tokenNumber: rawTokenNumber, dateKey }).select(
      'tokenNumber department dateKey sequence patientName visitType visitDate status createdAt calledAt completedAt'
    );

    if (!token) {
      return res.status(404).json({
        success: false,
        message: `Token ${rawTokenNumber} was not found for ${dateKey}.`,
      });
    }

    let waitingAhead = 0;
    if (token.status === 'Waiting') {
      waitingAhead = await Token.countDocuments({
        department: token.department,
        dateKey: token.dateKey,
        status: 'Waiting',
        sequence: { $lt: token.sequence },
      });
    }

    const currentlyCalled = await Token.findOne({
      department: token.department,
      dateKey: token.dateKey,
      status: 'Called',
    })
      .sort({ calledAt: -1, sequence: 1 })
      .select('tokenNumber calledAt');

    return res.status(200).json({
      success: true,
      data: {
        tokenNumber: token.tokenNumber,
        patientDisplay: maskPatientName(token.patientName),
        department: token.department,
        visitType: token.visitType,
        dateKey: token.dateKey,
        visitDate: token.visitDate,
        createdAt: token.createdAt,
        calledAt: token.calledAt,
        completedAt: token.completedAt,
        status: token.status,
        waitingAhead,
        currentlyCalledToken: currentlyCalled ? currentlyCalled.tokenNumber : null,
        timezone,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/queue/:department
 * Public queue display for a selected department.
 * Exposes NO mobile numbers, ages, genders, or full patient names.
 */
async function getPublicQueueByDepartment(req, res, next) {
  try {
    const department = sanitizeString(decodeURIComponent(req.params.department));
    if (!isValidDepartment(department)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department name.',
      });
    }

    const timezone = getHospitalTimezone();
    const dateKey = getDateKey(new Date(), timezone);

    const [currentlyCalledList, waitingList, completedCount] = await Promise.all([
      Token.find({ department, dateKey, status: 'Called' })
        .sort({ calledAt: -1, sequence: 1 })
        .select('tokenNumber department status patientName createdAt calledAt sequence'),
      Token.find({ department, dateKey, status: 'Waiting' })
        .sort({ sequence: 1 })
        .select('tokenNumber department status patientName createdAt sequence'),
      Token.countDocuments({ department, dateKey, status: 'Completed' }),
    ]);

    const toPublicItem = (doc) => ({
      tokenNumber: doc.tokenNumber,
      department: doc.department,
      status: doc.status,
      patientDisplay: maskPatientName(doc.patientName),
      createdAt: doc.createdAt,
      calledAt: doc.calledAt || null,
    });

    const currentlyCalled = currentlyCalledList.length > 0 ? toPublicItem(currentlyCalledList[0]) : null;
    const otherCalled = currentlyCalledList.slice(1).map(toPublicItem);

    return res.status(200).json({
      success: true,
      data: {
        department,
        prefix: DEPARTMENT_MAP[department].prefix,
        dateKey,
        timezone,
        updatedAt: new Date().toISOString(),
        currentlyCalled,
        otherCalled,
        waitingQueue: waitingList.map(toPublicItem),
        counts: {
          waiting: waitingList.length,
          called: currentlyCalledList.length,
          completed: completedCount,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  allocateNextSequence,
  getDepartments,
  createToken,
  getTokenByNumber,
  getPublicQueueByDepartment,
};
