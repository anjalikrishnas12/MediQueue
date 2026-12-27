const mongoose = require('mongoose');
const { DEPARTMENT_NAMES } = require('../config/constants');

/**
 * Atomic per-department, per-date sequence counter.
 * Using findOneAndUpdate with $inc guarantees concurrent requests
 * never receive the same sequence number.
 */
const counterSchema = new mongoose.Schema(
  {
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
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

counterSchema.index({ department: 1, dateKey: 1 }, { unique: true });

const Counter = mongoose.model('Counter', counterSchema);

module.exports = Counter;
