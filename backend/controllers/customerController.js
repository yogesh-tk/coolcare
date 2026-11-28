const Complaint = require('../models/Complaint');
const ServiceRequest = require('../models/ServiceRequest');
const Bill = require('../models/Bill');
const Review = require('../models/Review');

const addMonths = (dateVal, months) => {
  const d = new Date(dateVal);
  d.setMonth(d.getMonth() + months);
  return d;
};

const getCustomerDashboard = async (req, res, next) => {
  try {
    const customerId = req.user._id;

    const [complaints, serviceRequests, bills, reviews] = await Promise.all([
      Complaint.find({ customerId })
        .populate('assignedWorkerId', 'fullName mobile email')
        .sort({ createdAt: -1 }),
      ServiceRequest.find({ customerId }).sort({ createdAt: -1 }),
      Bill.find({ customerId, approvalStatus: 'Approved' }).sort({ createdAt: -1 }),
      Review.find({ customerId })
    ]);

    const totalRequests = complaints.length;
    const pendingRequests = complaints.filter((c) => ['Pending', 'Approved'].includes(c.status)).length;
    const assignedRequests = complaints.filter((c) => ['Assigned', 'Worker Accepted'].includes(c.status)).length;
    const inProgressRequests = complaints.filter((c) => c.status === 'In Progress').length;
    const completedServices = complaints.filter((c) =>
      ['Work Completed', 'Bill Generated', 'Closed'].includes(c.status)
    ).length;

    // 6-month maintenance cycle & 2-year warranty calculation preserved from original CoolCare
    const completedList = complaints
      .filter((c) => ['Work Completed', 'Bill Generated', 'Closed'].includes(c.status))
      .sort((a, b) => new Date(b.completedAt || b.updatedAt) - new Date(a.completedAt || a.updatedAt));

    let reminder = null;
    if (completedList.length > 0) {
      const last = completedList[0];
      const lastDate = last.completedAt || last.preferredDate;
      const nextDate = addMonths(lastDate, 6);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const target = new Date(nextDate);
      target.setHours(0, 0, 0, 0);
      const daysRemaining = Math.round((target - today) / (1000 * 60 * 60 * 24));
      reminder = { lastServiceDate: lastDate, nextServiceDate: nextDate, daysRemaining };
    }

    const withInstall =
      complaints.find((c) => c.installationDate) || serviceRequests.find((s) => s.installationDate);
    let warranty = { active: false, label: 'No Data', expiryDate: null };
    if (withInstall) {
      const expiry = new Date(withInstall.installationDate);
      expiry.setFullYear(expiry.getFullYear() + 2);
      const active = expiry > new Date();
      warranty = {
        active,
        label: active ? 'Active' : 'Expired',
        expiryDate: expiry
      };
    }

    const billByComplaint = {};
    bills.forEach((b) => {
      billByComplaint[String(b.complaintId)] = b;
    });

    const reviewedComplaintIds = new Set(reviews.map((r) => String(r.complaintId)));

    const recentHistory = complaints.slice(0, 6).map((c) => {
      const bill = billByComplaint[String(c._id)] || null;
      return {
        _id: c._id,
        complaintId: c.complaintId,
        title: c.title,
        problemCategory: c.problemCategory,
        acBrandName: c.acBrandName,
        acModelName: c.acModelName,
        preferredDate: c.preferredDate,
        status: c.status,
        worker: c.assignedWorkerId,
        billId: bill?._id || null,
        billNumber: bill?.billNumber || null,
        billAmount: bill?.totalAmount || null,
        hasReview: reviewedComplaintIds.has(String(c._id))
      };
    });

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalRequests,
          pendingRequests,
          assignedRequests,
          inProgressRequests,
          completedServices
        },
        reminder,
        warranty,
        recentHistory,
        activeTracking: complaints.slice(0, 4)
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCustomerDashboard };
