const test = require('node:test');
const assert = require('node:assert/strict');

const {
  validateTokenRegistration,
  validateLoginInput,
  escapeRegex,
  isValidDateKey,
  isValidTokenNumber,
} = require('../utils/validators');
const {
  formatTokenNumber,
  getDateKey,
  maskPatientName,
} = require('../utils/dateUtils');

test('validateTokenRegistration accepts valid walk-in payload', () => {
  const result = validateTokenRegistration({
    patientName: '  Sample   Patient  ',
    mobileNumber: '+91 98765-43210',
    age: '32',
    gender: 'Female',
    department: 'General Medicine',
    visitType: 'Walk-in',
  });

  assert.equal(result.isValid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.data.patientName, 'Sample Patient');
  assert.equal(result.data.mobileNumber, '+919876543210');
  assert.equal(result.data.age, 32);
  assert.equal(result.data.visitType, 'Walk-in');
});

test('validateTokenRegistration rejects missing and invalid fields', () => {
  const result = validateTokenRegistration({
    patientName: '',
    mobileNumber: '12345',
    age: -4,
    gender: 'InvalidOption',
    department: 'Unknown Dept',
    visitType: 'Emergency',
  });

  assert.equal(result.isValid, false);
  assert.ok(result.errors.patientName);
  assert.ok(result.errors.mobileNumber);
  assert.ok(result.errors.age);
  assert.ok(result.errors.gender);
  assert.ok(result.errors.department);
  assert.ok(result.errors.visitType);
});

test('validateTokenRegistration allows optional blank gender', () => {
  const result = validateTokenRegistration({
    patientName: 'Demo Visitor',
    mobileNumber: '9000000001',
    age: 25,
    gender: '',
    department: 'Dental',
  });

  assert.equal(result.isValid, true);
  assert.equal(result.data.gender, '');
  assert.equal(result.data.visitType, 'Walk-in');
});

test('validateLoginInput validates email and password presence', () => {
  const invalid = validateLoginInput({ email: 'not-an-email', password: '' });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.password);

  const valid = validateLoginInput({ email: 'ADMIN@EXAMPLE.COM', password: 'demo-password' });
  assert.equal(valid.isValid, true);
  assert.equal(valid.data.email, 'admin@example.com');
});

test('formatTokenNumber formats department prefixes with zero padding', () => {
  assert.equal(formatTokenNumber('General Medicine', 1), 'GM-001');
  assert.equal(formatTokenNumber('Pediatrics', 12), 'PED-012');
  assert.equal(formatTokenNumber('Dental', 105), 'DEN-105');
  assert.equal(formatTokenNumber('Cardiology', 1004), 'CAR-1004');
  assert.throws(() => formatTokenNumber('Nonexistent', 1));
});

test('getDateKey returns YYYY-MM-DD in the specified timezone', () => {
  const sampleDate = new Date('2026-05-10T23:30:00.000Z');
  assert.equal(getDateKey(sampleDate, 'UTC'), '2026-05-10');
  assert.equal(getDateKey(sampleDate, 'Asia/Kolkata'), '2026-05-11');
});

test('maskPatientName hides full patient identity for public displays', () => {
  assert.equal(maskPatientName('Rahul Sharma'), 'R*** S***');
  assert.equal(maskPatientName('A'), 'A***');
  assert.equal(maskPatientName(''), 'Patient');
});

test('regex and format helper guards work correctly', () => {
  assert.equal(escapeRegex('a+b(c)?.*'), 'a\\+b\\(c\\)\\?\\.\\*');
  assert.equal(isValidDateKey('2026-12-23'), true);
  assert.equal(isValidDateKey('2026-02-31'), false);
  assert.equal(isValidTokenNumber('GM-001'), true);
  assert.equal(isValidTokenNumber('BAD'), false);
});
