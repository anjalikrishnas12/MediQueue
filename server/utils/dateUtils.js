const { DEPARTMENT_MAP, DEFAULT_TIMEZONE } = require('../config/constants');

/**
 * Resolves the configured hospital timezone safely, falling back to UTC
 * if the value is unset or not a valid IANA timezone identifier.
 */
function getHospitalTimezone() {
  const configured = (process.env.HOSPITAL_TIMEZONE || DEFAULT_TIMEZONE).trim();
  try {
    Intl.DateTimeFormat(undefined, { timeZone: configured });
    return configured;
  } catch (_err) {
    return DEFAULT_TIMEZONE;
  }
}

/**
 * Returns a YYYY-MM-DD date key representing the given date in the
 * hospital's configured timezone.
 */
function getDateKey(date = new Date(), timeZone = getHospitalTimezone()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  return `${year}-${month}-${day}`;
}

/**
 * Formats a department prefix and positive integer sequence into a token number.
 * Example: ("General Medicine", 1) => "GM-001"
 */
function formatTokenNumber(department, sequence) {
  const deptInfo = DEPARTMENT_MAP[department];
  if (!deptInfo) {
    throw new Error(`Unknown department: ${department}`);
  }
  const padded = String(sequence).padStart(3, '0');
  return `${deptInfo.prefix}-${padded}`;
}

/**
 * Masks a patient's full name for public queue displays so personal
 * identity is protected while remaining recognizable to the patient.
 * Example: "Rahul Sharma" => "R*** S***"
 */
function maskPatientName(fullName) {
  if (!fullName || typeof fullName !== 'string') {
    return 'Patient';
  }
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => {
      if (part.length <= 1) return `${part.toUpperCase()}***`;
      return `${part[0].toUpperCase()}${'*'.repeat(Math.min(part.length - 1, 3))}`;
    })
    .join(' ');
}

module.exports = {
  getHospitalTimezone,
  getDateKey,
  formatTokenNumber,
  maskPatientName,
};
