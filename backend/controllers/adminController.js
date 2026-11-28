const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const Complaint = require('../models/Complaint');
const Bill = require('../models/Bill');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const { createNotification } = require('../services/notificationService');
const { isValidEmail, isValidMobile } = require('../utils/sanitize');

const getAdminOverview = async (_req, res, next) => {
  try {
    const [
      totalCustomers,
      totalWorkers,
      complaints,
      approvedBills,
      paidPayments,
      recentComplaints,
      recentReviews
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'worker' }),
      Complaint.find().select('status preferredDate createdAt complaintId title'),
      Bill.find({ approvalStatus: 'Approved' }).select('totalAmount createdAt'),
      Payment.find({ status: 'Paid' }).select('amount'),
      Complaint.find()
        .populate('customerId', 'fullName')
        .populate('assignedWorkerId', 'fullName')
        .sort({ updatedAt: -1 })
        .limit(8),
      Review.find()
        .populate('customerId', 'fullName')
        .populate('workerId', 'fullName')
        .populate('complaintId', 'complaintId title')
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    const totalComplaints = complaints.length;
    const pendingComplaints = complaints.filter((c) => ['Pending', 'Approved'].includes(c.status)).length;
    const assignedJobs = complaints.filter((c) => ['Assigned', 'Worker Accepted'].includes(c.status)).length;
    const ongoingServices = complaints.filter((c) => c.status === 'In Progress').length;
    const completedServices = complaints.filter((c) =>
      ['Work Completed', 'Bill Generated', 'Closed'].includes(c.status)
    ).length;

    const totalBilledRevenue = approvedBills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const collectedRevenue = paidPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    // Monthly service requests for last 6 months (preserved from original CoolCare admin reports)
    const monthlyMap = {};
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      monthlyMap[label] = 0;
    }
    complaints.forEach((c) => {
      const d = new Date(c.preferredDate || c.createdAt);
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      if (label in monthlyMap) monthlyMap[label] += 1;
    });

    const monthlyChart = Object.entries(monthlyMap).map(([label, count]) => ({ label, count }));

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalCustomers,
          totalWorkers,
          totalComplaints,
          pendingComplaints,
          assignedJobs,
          ongoingServices,
          completedServices,
          totalRevenue: totalBilledRevenue,
          collectedRevenue
        },
        monthlyChart,
        recentActivities: recentComplaints,
        recentReviews
      }
    });
  } catch (err) {
    next(err);
  }
};

const listCustomers = async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = { role: 'customer' };
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { mobile: regex }];
    }

    const customers = await User.find(filter).sort({ createdAt: -1 });
    const counts = await Complaint.aggregate([
      { $group: { _id: '$customerId', total: { $sum: 1 } } }
    ]);
    const countMap = {};
    counts.forEach((c) => {
      countMap[String(c._id)] = c.total;
    });

    const data = customers.map((c) => ({
      ...c.toJSON(),
      serviceCount: countMap[String(c._id)] || 0
    }));

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getCustomerDetails = async (req, res, next) => {
  try {
    const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    const [complaints, bills, reviews] = await Promise.all([
      Complaint.find({ customerId: customer._id })
        .populate('assignedWorkerId', 'fullName mobile')
        .sort({ createdAt: -1 }),
      Bill.find({ customerId: customer._id }).sort({ createdAt: -1 }),
      Review.find({ customerId: customer._id }).sort({ createdAt: -1 })
    ]);

    res.status(200).json({
      success: true,
      data: { customer, complaints, bills, reviews }
    });
  } catch (err) {
    next(err);
  }
};

const updateCustomer = async (req, res, next) => {
  try {
    const { fullName, mobile, email, address, isActive } = req.body;
    const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    if (fullName) customer.fullName = String(fullName).trim();
    if (address !== undefined) customer.address = String(address).trim();
    if (typeof isActive === 'boolean') customer.isActive = isActive;

    if (email && email.toLowerCase() !== customer.email) {
      if (!isValidEmail(email)) return res.status(400).json({ success: false, message: 'Invalid email.' });
      const dup = await User.findOne({ email: email.toLowerCase(), _id: { $ne: customer._id } });
      if (dup) return res.status(409).json({ success: false, message: 'Email already in use.' });
      customer.email = email.toLowerCase().trim();
    }

    if (mobile && mobile !== customer.mobile) {
      if (!isValidMobile(mobile)) return res.status(400).json({ success: false, message: 'Invalid mobile number.' });
      const dup = await User.findOne({ mobile: mobile.trim(), _id: { $ne: customer._id } });
      if (dup) return res.status(409).json({ success: false, message: 'Mobile already in use.' });
      customer.mobile = mobile.trim();
    }

    await customer.save();
    res.status(200).json({ success: true, message: 'Customer updated.', data: customer });
  } catch (err) {
    next(err);
  }
};

const listWorkers = async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const filter = { role: 'worker' };
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { mobile: regex }];
    }

    const workers = await User.find(filter).sort({ createdAt: -1 });
    const workerIds = workers.map((w) => w._id);

    const [profiles, jobStats, reviewStats] = await Promise.all([
      WorkerProfile.find({ userId: { $in: workerIds } }),
      Complaint.aggregate([
        { $match: { assignedWorkerId: { $in: workerIds } } },
        {
          $group: {
            _id: '$assignedWorkerId',
            totalJobs: { $sum: 1 },
            completedJobs: {
              $sum: {
                $cond: [{ $in: ['$status', ['Work Completed', 'Bill Generated', 'Closed']] }, 1, 0]
              }
            },
            activeJobs: {
              $sum: {
                $cond: [{ $in: ['$status', ['Assigned', 'Worker Accepted', 'In Progress']] }, 1, 0]
              }
            }
          }
        }
      ]),
      Review.aggregate([
        { $match: { workerId: { $in: workerIds } } },
        {
          $group: {
            _id: '$workerId',
            avgRating: { $avg: '$rating' },
            reviewCount: { $sum: 1 }
          }
        }
      ])
    ]);

    const profileMap = {};
    profiles.forEach((p) => {
      profileMap[String(p.userId)] = p;
    });
    const jobMap = {};
    jobStats.forEach((j) => {
      jobMap[String(j._id)] = j;
    });
    const revMap = {};
    reviewStats.forEach((r) => {
      revMap[String(r._id)] = r;
    });

    const data = workers.map((w) => {
      const id = String(w._id);
      const profile = profileMap[id] || {};
      const jobs = jobMap[id] || { totalJobs: 0, completedJobs: 0, activeJobs: 0 };
      const rev = revMap[id] || { avgRating: profile.ratingAvg || 0, reviewCount: profile.totalRatings || 0 };
      return {
        ...w.toJSON(),
        specialization: profile.specialization || 'General AC Service',
        experience: profile.experience ?? 1,
        availability: profile.availability || 'Available',
        totalJobs: jobs.totalJobs,
        completedJobs: jobs.completedJobs,
        activeJobs: jobs.activeJobs,
        avgRating: Number((rev.avgRating || 0).toFixed(1)),
        reviewCount: rev.reviewCount
      };
    });

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const createWorker = async (req, res, next) => {
  try {
    const { fullName, email, mobile, address, specialization, experience, password, availability } = req.body;

    if (!fullName || String(fullName).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Worker name is required.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required.' });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit mobile number is required.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanMobile = mobile.trim();

    const exists = await User.findOne({ $or: [{ email: cleanEmail }, { mobile: cleanMobile }] });
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email or mobile number is already registered.' });
    }

    const workerUser = await User.create({
      fullName: String(fullName).trim(),
      email: cleanEmail,
      mobile: cleanMobile,
      password,
      role: 'worker',
      address: String(address || '').trim(),
      isVerified: true,
      isActive: true
    });

    const workerProfile = await WorkerProfile.create({
      userId: workerUser._id,
      specialization: String(specialization || 'General AC Service').trim(),
      experience: Number(experience) || 1,
      availability: availability || 'Available'
    });

    await createNotification({
      userId: workerUser._id,
      type: 'ACCOUNT_CREATED',
      title: 'Welcome to CoolCare Team',
      message: 'Your worker account has been created by the administrator.',
      relatedModel: 'User',
      relatedId: String(workerUser._id),
      sendEmailToo: true
    });

    res.status(201).json({
      success: true,
      message: 'Worker account created successfully.',
      data: { ...workerUser.toJSON(), workerProfile }
    });
  } catch (err) {
    next(err);
  }
};

const updateWorker = async (req, res, next) => {
  try {
    const { fullName, email, mobile, address, specialization, experience, availability, isActive, password } = req.body;
    const worker = await User.findOne({ _id: req.params.id, role: 'worker' }).select('+password');
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found.' });
    }

    if (fullName) worker.fullName = String(fullName).trim();
    if (address !== undefined) worker.address = String(address).trim();
    if (typeof isActive === 'boolean') worker.isActive = isActive;
    if (password && String(password).length >= 6) worker.password = password;

    if (email && email.toLowerCase() !== worker.email) {
      const dup = await User.findOne({ email: email.toLowerCase(), _id: { $ne: worker._id } });
      if (dup) return res.status(409).json({ success: false, message: 'Email already in use.' });
      worker.email = email.toLowerCase().trim();
    }
    if (mobile && mobile !== worker.mobile) {
      const dup = await User.findOne({ mobile: mobile.trim(), _id: { $ne: worker._id } });
      if (dup) return res.status(409).json({ success: false, message: 'Mobile already in use.' });
      worker.mobile = mobile.trim();
    }

    await worker.save();

    const profile = await WorkerProfile.findOneAndUpdate(
      { userId: worker._id },
      {
        ...(specialization !== undefined ? { specialization: String(specialization).trim() } : {}),
        ...(experience !== undefined ? { experience: Number(experience) } : {}),
        ...(availability ? { availability } : {})
      },
      { new: true, upsert: true }
    );

    res.status(200).json({
      success: true,
      message: 'Worker updated successfully.',
      data: { ...worker.toJSON(), workerProfile: profile }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminOverview,
  listCustomers,
  getCustomerDetails,
  updateCustomer,
  listWorkers,
  createWorker,
  updateWorker
};
