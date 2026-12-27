const mongoose = require('mongoose');
const {
  DEPARTMENT_NAMES,
  TOKEN_STATUSES,
  GENDER_OPTIONS,
  VISIT_TYPES,
} = require('../config/constants');

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_NUMBER_REGEX = /^[A-Z]{2,5}-\d{1,6}$/;

/**
 * Trims strings, removes control characters, and collapses excess spaces.
 */
function sanitizeString(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Escapes special regex characters for safe MongoDB search queries.
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validates and normalizes patient token registration payload.
 */
function validateTokenRegistration(payload = {}) {
  const errors = {};

  const patientName = sanitizeString(payload.patientName);
  if (!patientName) {
    errors.patientName = 'Patient full name is required.';
  } else if (patientName.length < 2) {
    errors.patientName = 'Patient full name must be at least 2 characters.';
  } else if (patientName.length > 100) {
    errors.patientName = 'Patient full name must be 100 characters or fewer.';
  }

  const rawMobile = sanitizeString(payload.mobileNumber);
  const cleanedMobile = rawMobile.replace(/[\s\-()]/g, '');
  const digitsOnly = cleanedMobile.replace(/^\+/, '');
  if (!rawMobile) {
    errors.mobileNumber = 'Mobile number is required.';
  } else if (!/^\+?\d{10,15}$/.test(cleanedMobile) || !/^\d{10,15}$/.test(digitsOnly)) {
    errors.mobileNumber = 'Enter a valid mobile number (10 to 15 digits).';
  }

  const ageNumber = Number(payload.age);
  if (payload.age === '' || payload.age === null || payload.age === undefined) {
    errors.age = 'Age is required.';
  } else if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
    errors.age = 'Age must be a whole number between 1 and 120.';
  }

  const gender = sanitizeString(payload.gender);
  if (gender && !GENDER_OPTIONS.includes(gender)) {
    errors.gender = 'Selected gender option is invalid.';
  }

  const department = sanitizeString(payload.department);
  if (!department) {
    errors.department = 'Department is required.';
  } else if (!DEPARTMENT_NAMES.includes(department)) {
    errors.department = 'Please select a valid hospital department.';
  }

  const visitType = sanitizeString(payload.visitType) || 'Walk-in';
  if (!VISIT_TYPES.includes(visitType)) {
    errors.visitType = 'Only Walk-in visits are supported in this demo.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      patientName,
      mobileNumber: cleanedMobile,
      age: ageNumber,
      gender,
      department,
      visitType,
    },
  };
}

function validateLoginInput(payload = {}) {
  const errors = {};
  const email = sanitizeString(payload.email).toLowerCase();
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: { email, password },
  };
}

function isValidDepartment(department) {
  return DEPARTMENT_NAMES.includes(department);
}

function isValidStatus(status) {
  return TOKEN_STATUSES.includes(status);
}

function isValidDateKey(dateKey) {
  if (!DATE_KEY_REGEX.test(dateKey)) return false;
  const parsed = new Date(`${dateKey}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateKey);
}

function isValidTokenNumber(tokenNumber) {
  return TOKEN_NUMBER_REGEX.test(tokenNumber);
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

module.exports = {
  sanitizeString,
  escapeRegex,
  validateTokenRegistration,
  validateLoginInput,
  isValidDepartment,
  isValidStatus,
  isValidDateKey,
  isValidTokenNumber,
  isValidObjectId,
};
