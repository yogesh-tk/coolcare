const Complaint = require('../models/Complaint');
const ServiceRequest = require('../models/ServiceRequest');
const ACBrand = require('../models/ACBrand');
const ACModel = require('../models/ACModel');
const User = require('../models/User');
const Bill = require('../models/Bill');
const Review = require('../models/Review');
const { generateCode } = require('../utils/idGenerator');
const { createNotification, notifyAdmins } = require('../services/notificationService');

const createComplaint = async (req, res, next) => {
  try {
    const {
      title,
      problemCategory,
      description,
      acBrandId,
      acModelId,
      acBrandName,
      acModelName,
      acType,
      acCapacity,
      priority,
      serviceAddress,
      preferredDate,
      preferredTime,
      installationDate
    } = req.body;

    if (!title || !problemCategory || !description || !acType || !acCapacity || !serviceAddress || !preferredDate || !preferredTime) {
      return res.status(400).json({ success: false, message: 'Please complete all required complaint/service fields.' });
    }

    let resolvedBrandName = acBrandName || '';
    let resolvedBrandId = acBrandId || null;
    if (acBrandId) {
      const brand = await ACBrand.findById(acBrandId);
      if (brand) resolvedBrandName = brand.name;
    }
    if (!resolvedBrandName) {
      return res.status(400).json({ success: false, message: 'Please select an AC brand.' });
    }

    let resolvedModelName = acModelName || '';
    let resolvedModelId = acModelId || null;
    if (acModelId) {
      const model = await ACModel.findById(acModelId);
      if (model) resolvedModelName = model.modelName;
    }

    const uploadedImagePath = req.file ? `/uploads/complaints/${req.file.filename}` : null;
    const complaintId = generateCode('CMP');

    const complaint = await Complaint.create({
      complaintId,
      customerId: req.user._id,
      title: String(title).trim(),
      problemCategory: String(problemCategory).trim(),
      description: String(description).trim(),
      acBrandId: resolvedBrandId,
      acModelId: resolvedModelId,
      acBrandName: resolvedBrandName,
      acModelName: resolvedModelName,
      acType: String(acType).trim(),
      acCapacity: String(acCapacity).trim(),
      priority: priority || 'Medium',
      serviceAddress: String(serviceAddress).trim(),
      preferredDate: new Date(preferredDate),
      preferredTime: String(preferredTime).trim(),
      installationDate: installationDate ? new Date(installationDate) : null,
      images: uploadedImagePath ? [uploadedImagePath] : [],
      status: 'Pending',
      statusHistory: [
        {
          status: 'Pending',
          note: 'Complaint submitted by customer',
          updatedBy: req.user._id,
          updatedByRole: 'customer'
        }
      ]
    });

    await ServiceRequest.create({
      serviceId: generateCode('SRV'),
      customerId: req.user._id,
      complaintId: complaint._id,
      acBrand: resolvedBrandName,
      acModel: resolvedModelName,
      acType: String(acType).trim(),
      capacity: String(acCapacity).trim(),
      installationDate: installationDate ? new Date(installationDate) : null,
      serviceType: String(problemCategory).trim(),
      preferredDate: new Date(preferredDate),
      preferredTime: String(preferredTime).trim(),
      address: String(serviceAddress).trim(),
      description: String(description).trim(),
      status: 'Pending'
    });

    await createNotification({
      userId: req.user._id,
      type: 'COMPLAINT_SUBMITTED',
      title: 'Complaint Submitted',
      message: `Your complaint ${complaint.complaintId} ("${complaint.title}") has been received.`,
      relatedModel: 'Complaint',
      relatedId: String(complaint._id),
      sendEmailToo: true
    });

    await notifyAdmins({
      type: 'NEW_COMPLAINT',
      title: `New Complaint: ${complaint.complaintId}`,
      message: `${req.user.fullName} submitted "${complaint.title}" (${complaint.priority} priority).`,
      relatedModel: 'Complaint',
      relatedId: String(complaint._id)
    });

    res.status(201).json({
      success: true,
      message: `Complaint ${complaint.complaintId} submitted successfully!`,
      data: complaint
    });
  } catch (err) {
    next(err);
  }
};

const getMyComplaints = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = { customerId: req.user._id };
    if (status && status !== 'All') filter.status = status;
    if (search) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { complaintId: regex },
        { title: regex },
        { acBrandName: regex },
        { acModelName: regex },
        { problemCategory: regex }
      ];
    }

    const complaints = await Complaint.find(filter)
      .populate('assignedWorkerId', 'fullName mobile email')
      .sort({ createdAt: -1 });

    const complaintIds = complaints.map((c) => c._id);
    const [bills, reviews] = await Promise.all([
      Bill.find({ complaintId: { $in: complaintIds }, approvalStatus: 'Approved' }),
      Review.find({ complaintId: { $in: complaintIds } })
    ]);

    const billMap = {};
    bills.forEach((b) => {
      billMap[String(b.complaintId)] = b;
    });
    const reviewMap = {};
    reviews.forEach((r) => {
      reviewMap[String(r.complaintId)] = r;
    });

    const data = complaints.map((c) => ({
      ...c.toObject(),
      bill: billMap[String(c._id)] || null,
      review: reviewMap[String(c._id)] || null
    }));

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getAllComplaintsAdmin = async (req, res, next) => {
  try {
    const { status, priority, search } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (priority && priority !== 'All') filter.priority = priority;
    if (search) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { complaintId: regex },
        { title: regex },
        { acBrandName: regex },
        { acModelName: regex },
        { problemCategory: regex }
      ];
    }

    const complaints = await Complaint.find(filter)
      .populate('customerId', 'fullName email mobile address')
      .populate('assignedWorkerId', 'fullName email mobile')
      .sort({ createdAt: -1 });

    const complaintIds = complaints.map((c) => c._id);
    const bills = await Bill.find({ complaintId: { $in: complaintIds } });
    const billMap = {};
    bills.forEach((b) => {
      billMap[String(b.complaintId)] = b;
    });

    const data = complaints.map((c) => ({
      ...c.toObject(),
      bill: billMap[String(c._id)] || null
    }));

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getComplaintById = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('customerId', 'fullName email mobile address')
      .populate('assignedWorkerId', 'fullName email mobile');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const isOwner = String(complaint.customerId?._id) === String(req.user._id);
    const isAssignedWorker =
      complaint.assignedWorkerId && String(complaint.assignedWorkerId._id) === String(req.user._id);
    if (req.user.role !== 'admin' && !isOwner && !isAssignedWorker) {
      return res.status(403).json({ success: false, message: 'Access denied to this complaint.' });
    }

    const billFilter = { complaintId: complaint._id };
    if (req.user.role === 'customer') billFilter.approvalStatus = 'Approved';

    const [bill, review] = await Promise.all([
      Bill.findOne(billFilter),
      Review.findOne({ complaintId: complaint._id })
    ]);

    res.status(200).json({
      success: true,
      data: { complaint, bill, review }
    });
  } catch (err) {
    next(err);
  }
};

const approveOrRejectComplaint = async (req, res, next) => {
  try {
    const { action, adminRemarks } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (!['approve', 'reject', 'close'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Invalid action. Use approve, reject, or close.' });
    }

    const statusMap = {
      approve: 'Approved',
      reject: 'Rejected',
      close: 'Closed'
    };
    const nextStatus = statusMap[action];
    complaint.status = nextStatus;
    if (adminRemarks !== undefined) complaint.adminRemarks = String(adminRemarks).trim();
    complaint.statusHistory.push({
      status: nextStatus,
      note: adminRemarks || `Complaint ${nextStatus.toLowerCase()} by admin`,
      updatedBy: req.user._id,
      updatedByRole: 'admin'
    });
    await complaint.save();

    await createNotification({
      userId: complaint.customerId,
      type: `COMPLAINT_${nextStatus.toUpperCase()}`,
      title: `Complaint ${nextStatus}`,
      message: `Your complaint ${complaint.complaintId} has been marked as ${nextStatus}.${adminRemarks ? ` Remarks: ${adminRemarks}` : ''}`,
      relatedModel: 'Complaint',
      relatedId: String(complaint._id),
      sendEmailToo: true
    });

    res.status(200).json({
      success: true,
      message: `Complaint ${nextStatus.toLowerCase()} successfully.`,
      data: complaint
    });
  } catch (err) {
    next(err);
  }
};

const assignWorkerToComplaint = async (req, res, next) => {
  try {
    const { workerId, adminRemarks } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const worker = await User.findOne({ _id: workerId, role: 'worker', isActive: true });
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Active worker not found.' });
    }

    const previousWorkerId = complaint.assignedWorkerId ? String(complaint.assignedWorkerId) : null;
    const isReassignment = Boolean(previousWorkerId && previousWorkerId !== String(worker._id));

    complaint.assignedWorkerId = worker._id;
    complaint.status = 'Assigned';
    if (adminRemarks !== undefined) complaint.adminRemarks = String(adminRemarks).trim();
    complaint.statusHistory.push({
      status: 'Assigned',
      note: isReassignment
        ? `Reassigned to technician ${worker.fullName}`
        : `Assigned to technician ${worker.fullName}`,
      updatedBy: req.user._id,
      updatedByRole: 'admin'
    });
    await complaint.save();

    await ServiceRequest.findOneAndUpdate(
      { complaintId: complaint._id },
      { assignedWorkerId: worker._id, status: 'Assigned' }
    );

    await createNotification({
      userId: complaint.customerId,
      type: 'WORKER_ASSIGNED',
      title: 'Technician Assigned',
      message: `Technician ${worker.fullName} (${worker.mobile}) has been assigned to complaint ${complaint.complaintId}.`,
      relatedModel: 'Complaint',
      relatedId: String(complaint._id),
      sendEmailToo: true
    });

    await createNotification({
      userId: worker._id,
      type: isReassignment ? 'JOB_REASSIGNED' : 'JOB_ASSIGNED',
      title: isReassignment ? 'Reassigned Job' : 'New Job Assigned',
      message: `You have been assigned complaint ${complaint.complaintId} (${complaint.acBrandName} ${complaint.acModelName}).`,
      relatedModel: 'Complaint',
      relatedId: String(complaint._id),
      sendEmailToo: true
    });

    if (isReassignment && previousWorkerId) {
      await createNotification({
        userId: previousWorkerId,
        type: 'JOB_REASSIGNED',
        title: 'Job Reassigned',
        message: `Complaint ${complaint.complaintId} has been reassigned to another technician.`,
        relatedModel: 'Complaint',
        relatedId: String(complaint._id)
      });
    }

    const populated = await Complaint.findById(complaint._id)
      .populate('customerId', 'fullName email mobile address')
      .populate('assignedWorkerId', 'fullName email mobile');

    res.status(200).json({
      success: true,
      message: `Worker ${worker.fullName} assigned successfully.`,
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createComplaint,
  getMyComplaints,
  getAllComplaintsAdmin,
  getComplaintById,
  approveOrRejectComplaint,
  assignWorkerToComplaint
};
