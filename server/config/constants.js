const DEPARTMENTS = [
  {
    name: 'General Medicine',
    prefix: 'GM',
    description: 'Routine checkups, fever, general consultations, and follow-ups.',
  },
  {
    name: 'Pediatrics',
    prefix: 'PED',
    description: 'Child health consultations, growth checks, and general pediatric care.',
  },
  {
    name: 'Dental',
    prefix: 'DEN',
    description: 'Dental checkups, oral hygiene advice, and routine tooth care.',
  },
  {
    name: 'Cardiology',
    prefix: 'CAR',
    description: 'Heart-related consultations and routine cardiac follow-up visits.',
  },
  {
    name: 'Orthopedics',
    prefix: 'ORT',
    description: 'Bone, joint, muscle, and sports-injury consultations.',
  },
  {
    name: 'ENT',
    prefix: 'ENT',
    description: 'Ear, nose, and throat outpatient consultations.',
  },
];

const DEPARTMENT_MAP = DEPARTMENTS.reduce((acc, dept) => {
  acc[dept.name] = dept;
  return acc;
}, {});

const DEPARTMENT_NAMES = DEPARTMENTS.map((dept) => dept.name);

const TOKEN_STATUSES = ['Waiting', 'Called', 'Completed', 'Cancelled'];

const GENDER_OPTIONS = ['Female', 'Male', 'Other', 'Prefer not to say'];

const VISIT_TYPES = ['Walk-in'];

const DEFAULT_TIMEZONE = 'UTC';

module.exports = {
  DEPARTMENTS,
  DEPARTMENT_MAP,
  DEPARTMENT_NAMES,
  TOKEN_STATUSES,
  GENDER_OPTIONS,
  VISIT_TYPES,
  DEFAULT_TIMEZONE,
};
