export const DEFAULT_DEPARTMENTS = [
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

export const TOKEN_STATUSES = ['Waiting', 'Called', 'Completed', 'Cancelled'];

export const GENDER_OPTIONS = ['Female', 'Male', 'Other', 'Prefer not to say'];

export function formatLocalDateTime(value, timezone) {
  if (!value) return '—';
  try {
    const options = {
      dateStyle: 'medium',
      timeStyle: 'short',
    };
    if (timezone) {
      options.timeZone = timezone;
    }
    return new Intl.DateTimeFormat(undefined, options).format(new Date(value));
  } catch (_err) {
    return new Date(value).toLocaleString();
  }
}

export function formatLocalTime(value, timezone) {
  if (!value) return '—';
  try {
    const options = {
      hour: '2-digit',
      minute: '2-digit',
    };
    if (timezone) {
      options.timeZone = timezone;
    }
    return new Intl.DateTimeFormat(undefined, options).format(new Date(value));
  } catch (_err) {
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
