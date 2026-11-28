const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedByRole: { type: String, default: 'system' },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    assignedWorkerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true
    },
    problemCategory: {
      type: String,
      required: [true, 'Problem category is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true
    },
    acBrandId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ACBrand',
      default: null
    },
    acModelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ACModel',
      default: null
    },
    acBrandName: {
      type: String,
      required: true,
      trim: true
    },
    acModelName: {
      type: String,
      default: '',
      trim: true
    },
    acType: {
      type: String,
      required: true,
      trim: true
    },
    acCapacity: {
      type: String,
      required: true,
      trim: true
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium'
    },
    serviceAddress: {
      type: String,
      required: [true, 'Service address is required'],
      trim: true
    },
    preferredDate: {
      type: Date,
      required: [true, 'Preferred service date is required']
    },
    preferredTime: {
      type: String,
      required: [true, 'Preferred time is required'],
      trim: true
    },
    installationDate: {
      type: Date,
      default: null
    },
    images: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: [
        'Pending',
        'Approved',
        'Assigned',
        'Worker Accepted',
        'In Progress',
        'Work Completed',
        'Bill Generated',
        'Closed',
        'Rejected'
      ],
      default: 'Pending',
      index: true
    },
    adminRemarks: {
      type: String,
      default: '',
      trim: true
    },
    workNotes: {
      type: String,
      default: '',
      trim: true
    },
    completedAt: {
      type: Date,
      default: null
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Complaint', complaintSchema);
