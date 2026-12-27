const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), override: true });

const { connectDB, disconnectDB } = require('../config/db');
const Token = require('../models/Token');
const { allocateNextSequence } = require('../controllers/tokenController');
const {
  getHospitalTimezone,
  getDateKey,
  formatTokenNumber,
} = require('../utils/dateUtils');

// Clearly labelled synthetic sample data for local internship demos only.
const SAMPLE_PATIENTS = [
  {
    patientName: 'Sample Patient One',
    mobileNumber: '9000000001',
    age: 34,
    gender: 'Male',
    department: 'General Medicine',
    status: 'Completed',
  },
  {
    patientName: 'Sample Patient Two',
    mobileNumber: '9000000002',
    age: 29,
    gender: 'Female',
    department: 'General Medicine',
    status: 'Called',
  },
  {
    patientName: 'Sample Patient Three',
    mobileNumber: '9000000003',
    age: 45,
    gender: 'Prefer not to say',
    department: 'General Medicine',
    status: 'Waiting',
  },
  {
    patientName: 'Sample Child One',
    mobileNumber: '9000000004',
    age: 7,
    gender: 'Female',
    department: 'Pediatrics',
    status: 'Called',
  },
  {
    patientName: 'Sample Child Two',
    mobileNumber: '9000000005',
    age: 5,
    gender: 'Male',
    department: 'Pediatrics',
    status: 'Waiting',
  },
  {
    patientName: 'Sample Dental Visitor',
    mobileNumber: '9000000006',
    age: 31,
    gender: 'Female',
    department: 'Dental',
    status: 'Waiting',
  },
];

async function seedDemoData() {
  await connectDB(process.env.MONGODB_URI);

  const timezone = getHospitalTimezone();
  const dateKey = getDateKey(new Date(), timezone);

  const existingCount = await Token.countDocuments({ dateKey });
  if (existingCount > 0) {
    console.log(
      `Found ${existingCount} existing tokens for ${dateKey}. Skipping sample seed to avoid duplicate demo records.`
    );
    await disconnectDB();
    return;
  }

  for (const sample of SAMPLE_PATIENTS) {
    const sequence = await allocateNextSequence(sample.department, dateKey);
    const tokenNumber = formatTokenNumber(sample.department, sequence);
    const now = new Date();

    await Token.create({
      tokenNumber,
      department: sample.department,
      dateKey,
      sequence,
      patientName: sample.patientName,
      mobileNumber: sample.mobileNumber,
      age: sample.age,
      gender: sample.gender,
      visitType: 'Walk-in',
      visitDate: now,
      status: sample.status,
      calledAt: sample.status === 'Called' || sample.status === 'Completed' ? now : null,
      completedAt: sample.status === 'Completed' ? now : null,
    });
    console.log(`Seeded ${tokenNumber} - ${sample.patientName} (${sample.status})`);
  }

  console.log(`Seeded ${SAMPLE_PATIENTS.length} sample demo tokens for ${dateKey}.`);
  await disconnectDB();
}

seedDemoData().catch(async (err) => {
  console.error('Failed to seed sample data:', err.message);
  await disconnectDB();
  process.exit(1);
});
