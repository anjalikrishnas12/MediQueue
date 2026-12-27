const mongoose = require('mongoose');
const {
  DEPARTMENT_NAMES,
  TOKEN_STATUSES,
  GENDER_OPTIONS,
  VISIT_TYPES,
} = require('../config/constants');

const tokenSchema = new mongoose.Schema(
  {
    tokenNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    department: {
      type: String,
      required: true,
      enum: DEPARTMENT_NAMES,
      trim: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    sequence: {
      type: Number,
      required: true,
      min: 1,
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    mobileNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    age: {
      type: Number,
      required: true,
      min: 1,
      max: 120,
    },
    gender: {
      type: String,
      enum: [...GENDER_OPTIONS, ''],
      default: '',
    },
    visitType: {
      type: String,
      enum: VISIT_TYPES,
      default: 'Walk-in',
    },
    visitDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: TOKEN_STATUSES,
      default: 'Waiting',
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Enforce token uniqueness per department and date at the database level
tokenSchema.index({ department: 1, dateKey: 1, sequence: 1 }, { unique: true });
tokenSchema.index({ tokenNumber: 1, dateKey: 1 }, { unique: true });

// Optimize queue queries and admin filters
tokenSchema.index({ dateKey: 1, department: 1, status: 1, sequence: 1 });
tokenSchema.index({ dateKey: 1, createdAt: 1 });

const Token = mongoose.model('Token', tokenSchema);

module.exports = Token;
