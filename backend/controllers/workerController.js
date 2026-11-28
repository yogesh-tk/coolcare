const Complaint = require('../models/Complaint');
const Bill = require('../models/Bill');
const Review = require('../models/Review');
const WorkerProfile = require('../models/WorkerProfile');
const { createNotification, notifyAdmins } = require('../services/notificationService');

const ALLOWED_WORKER_TRANSITIONS = {
  Assigned: ['Worker Accepted', 'In Progress'],
  'Worker Accepted': ['In Progress', 'Work Completed'],
  'In Progress': ['Work Completed']
};

const getWorkerDashboard = async (req, res, next) => {
  try {
    const workerId = req.user._id;
    const [jobs, profile, reviews, bills] = await Promise.all([
      Complaint.find({ assignedWorkerId: workerId })
        .populate('customerId', 'fullName mobile email address')
        .sort({ updatedAt: -1 }),
      WorkerProfile.findOne({ userId: workerId }),
      Review.find({ workerId })
        .populate('customerId', 'fullName')
        .populate('complaintId', 'complaintId title acBrandName acModelName')
        .sort({ createdAt: -1 }),
      Bill.find({ workerId }).select('complaintId billNumber approvalStatus totalAmount')
    ]);

    const totalAssigned = jobs.length;
    const pendingJobs = jobs.filter((j) => j.status === 'Assigned').length;
    const acceptedJobs = jobs.filter((j) => j.status === 'Worker Accepted').length;
    const inProgressJobs = jobs.filter((j) => j.status === 'In Progress').length;
    const completedJobs = jobs.filter((j) =>
      ['Work Completed', 'Bill Generated', 'Closed'].includes(j.status)
    ).length;

    const billMap = {};
    bills.forEach((b) => {
      billMap[String(b.complaintId)] = b;
    });

    const enrichedJobs = jobs.map((j) => ({
      ...j.toObject(),
      bill: billMap[String(j._id)] || null
    }));

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalAssigned,
          pendingJobs,
          acceptedJobs,
          inProgressJobs,
          completedJobs
        },
        profile,
        jobs: enrichedJobs,
        reviews
      }
    });
  } catch (err) {
    next(err);
  }
};

const updateJobStatus = async (req, res, next) => {
  try {
    const { status, workNotes } = req.body;
    const job = await Complaint.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ success: false, message: 'Assigned job not found.' });
    }

    if (!job.assignedWorkerId || String(job.assignedWorkerId) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to modify jobs assigned to other workers.' });
    }

    const allowedNext = ALLOWED_WORKER_TRANSITIONS[job.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition job from "${job.status}" to "${status}". Allowed next status: ${allowedNext.join(', ') || 'none'}.`
      });
    }

    job.status = status;
    if (workNotes !== undefined) job.workNotes = String(workNotes).trim();
    if (status === 'Work Completed') {
      job.completedAt = new Date();
      await WorkerProfile.findOneAndUpdate(
        { userId: req.user._id },
        { $inc: { completedJobsCount: 1 }, availability: 'Available' }
      );
    } else if (status === 'In Progress') {
      await WorkerProfile.findOneAndUpdate({ userId: req.user._id }, { availability: 'Busy' });
    }

    job.statusHistory.push({
      status,
      note: workNotes ? String(workNotes).trim() : `Worker updated status to ${status}`,
      updatedBy: req.user._id,
      updatedByRole: 'worker'
    });

    await job.save();

    const typeMap = {
      'Worker Accepted': { type: 'WORKER_ACCEPTED', title: 'Worker Accepted Your Request' },
      'In Progress': { type: 'SERVICE_STARTED', title: 'AC Service Started' },
      'Work Completed': { type: 'SERVICE_COMPLETED', title: 'AC Service Completed' }
    };
    const meta = typeMap[status] || { type: 'STATUS_UPDATE', title: `Service Status: ${status}` };

    await createNotification({
      userId: job.customerId,
      type: meta.type,
      title: meta.title,
      message: `Complaint ${job.complaintId} (${job.title}) is now "${status}" by technician ${req.user.fullName}.`,
      relatedModel: 'Complaint',
      relatedId: String(job._id),
      sendEmailToo: true
    });

    await notifyAdmins({
      type: 'WORKER_STATUS_UPDATE',
      title: `Worker Update: ${job.complaintId}`,
      message: `${req.user.fullName} updated ${job.complaintId} to "${status}".`,
      relatedModel: 'Complaint',
      relatedId: String(job._id)
    });

    const populated = await Complaint.findById(job._id)
      .populate('customerId', 'fullName mobile email address')
      .populate('assignedWorkerId', 'fullName mobile email');

    res.status(200).json({
      success: true,
      message: `Job status updated to "${status}".`,
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getWorkerDashboard, updateJobStatus };
