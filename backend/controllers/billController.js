const Bill = require('../models/Bill');
const Complaint = require('../models/Complaint');
const Payment = require('../models/Payment');
const { generateCode } = require('../utils/idGenerator');
const { generateBillPDFBuffer } = require('../services/pdfService');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const Razorpay = require('razorpay');
const crypto = require('crypto');

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const computeBillTotals = (body) => {
  const rawItems = Array.isArray(body.items) ? body.items : [];
  let items = [];
  let labourCharges = Math.max(0, round2(body.labourCharges));
  let equipmentCharges = Math.max(0, round2(body.equipmentCharges));
  let sparePartsCharges = Math.max(0, round2(body.sparePartsCharges));
  let gasRefillingCharges = Math.max(0, round2(body.gasRefillingCharges));
  let additionalCharges = Math.max(0, round2(body.additionalCharges));

  if (rawItems.length > 0) {
    items = rawItems
      .filter((it) => it && String(it.description || '').trim() !== '')
      .map((it) => {
        const qty = Math.max(1, Number(it.quantity) || 1);
        const unit = Math.max(0, round2(it.unitPrice));
        const total = round2(qty * unit);
        return {
          description: String(it.description).trim(),
          category: ['Labour', 'Equipment', 'Spare Parts', 'Gas Refilling', 'Additional'].includes(it.category)
            ? it.category
            : 'Additional',
          quantity: qty,
          unitPrice: unit,
          totalPrice: total
        };
      });

    // Derive category totals directly from itemized entries if no explicit breakdown override
    const catSums = {
      Labour: 0,
      Equipment: 0,
      'Spare Parts': 0,
      'Gas Refilling': 0,
      Additional: 0
    };
    items.forEach((it) => {
      catSums[it.category] = round2((catSums[it.category] || 0) + it.totalPrice);
    });

    // If caller also supplied top-level category amounts alongside custom items, preserve max/explicit only when items lack that category; otherwise use catSums
    const itemTotal = round2(items.reduce((s, it) => s + it.totalPrice, 0));
    const explicitSum = round2(
      labourCharges + equipmentCharges + sparePartsCharges + gasRefillingCharges + additionalCharges
    );

    if (itemTotal > 0 && explicitSum === 0) {
      labourCharges = catSums.Labour;
      equipmentCharges = catSums.Equipment;
      sparePartsCharges = catSums['Spare Parts'];
      gasRefillingCharges = catSums['Gas Refilling'];
      additionalCharges = catSums.Additional;
    } else if (explicitSum > 0 && itemTotal > 0) {
      // Combine base category charges with additional itemized charges cleanly:
      // Add non-zero base category charges that aren't already represented as standard rows, or let subtotal = explicit + items if flagged.
      // Safer deterministic approach: items list holds ALL charges when sent; fallback to explicitSum when items empty.
      // To support forms that send 5 category inputs + extra dynamic items:
      additionalCharges = round2(additionalCharges + itemTotal);
    }
  } else {
    const baseEntries = [
      { description: 'Labour Charges', category: 'Labour', val: labourCharges },
      { description: 'Equipment Charges', category: 'Equipment', val: equipmentCharges },
      { description: 'Spare Parts Charges', category: 'Spare Parts', val: sparePartsCharges },
      { description: 'Gas Refilling Charges', category: 'Gas Refilling', val: gasRefillingCharges },
      { description: 'Additional Service Charges', category: 'Additional', val: additionalCharges }
    ];
    items = baseEntries
      .filter((e) => e.val > 0)
      .map((e) => ({
        description: e.description,
        category: e.category,
        quantity: 1,
        unitPrice: e.val,
        totalPrice: e.val
      }));
  }

  const subtotal = round2(
    labourCharges + equipmentCharges + sparePartsCharges + gasRefillingCharges + additionalCharges
  );
  const gstPercent = Math.min(100, Math.max(0, round2(body.gstPercent ?? 18)));
  const gstAmount = round2((subtotal * gstPercent) / 100);
  const taxType = body.taxType === 'INTER_STATE' ? 'INTER_STATE' : 'INTRA_STATE';
  const cgstAmount = taxType === 'INTRA_STATE' ? round2(gstAmount / 2) : 0;
  const sgstAmount = taxType === 'INTRA_STATE' ? round2(gstAmount / 2) : 0;
  const igstAmount = taxType === 'INTER_STATE' ? gstAmount : 0;
  const discount = Math.min(round2(Math.max(0, Number(body.discount) || 0)), round2(subtotal + gstAmount));
  const totalAmount = round2(subtotal + gstAmount - discount);

  return {
    items,
    labourCharges,
    equipmentCharges,
    sparePartsCharges,
    gasRefillingCharges,
    additionalCharges,
    subtotal,
    gstPercent,
    gstAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxType,
    supplierGstin: String(body.supplierGstin || process.env.BUSINESS_GSTIN || '').trim().toUpperCase(),
    customerGstin: String(body.customerGstin || '').trim().toUpperCase(),
    placeOfSupply: String(body.placeOfSupply || 'Tamil Nadu').trim(),
    hsnSac: String(body.hsnSac || process.env.DEFAULT_HSN_SAC || '9987').trim(),
    discount,
    totalAmount
  };
};

const createBill = async (req, res, next) => {
  try {
    const { complaintId, notes, autoApprove } = req.body;
    if (!complaintId) {
      return res.status(400).json({ success: false, message: 'Complaint ID is required.' });
    }

    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'worker') {
      if (!complaint.assignedWorkerId || String(complaint.assignedWorkerId) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: 'You can only generate bills for your assigned jobs.' });
      }
      if (!['In Progress', 'Work Completed', 'Bill Generated'].includes(complaint.status)) {
        return res.status(400).json({ success: false, message: 'Complete the work before submitting a bill.' });
      }
    }

    const existingActiveBill = await Bill.findOne({
      complaintId: complaint._id,
      approvalStatus: { $in: ['Pending', 'Approved'] }
    });
    if (existingActiveBill) {
      return res.status(409).json({
        success: false,
        message: `A ${existingActiveBill.approvalStatus.toLowerCase()} bill (${existingActiveBill.billNumber}) already exists for this complaint.`
      });
    }

    const totals = computeBillTotals(req.body);
    if (totals.customerGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(totals.customerGstin)) return res.status(400).json({ success: false, message: 'Customer GSTIN format is invalid.' });
    if (totals.subtotal <= 0) {
      return res.status(400).json({ success: false, message: 'Bill must have a positive subtotal.' });
    }

    const isAdmin = req.user.role === 'admin';
    const shouldApprove = isAdmin && autoApprove !== false;

    const bill = await Bill.create({
      billNumber: generateCode('INV'),
      complaintId: complaint._id,
      workerId: complaint.assignedWorkerId || (req.user.role === 'worker' ? req.user._id : null),
      customerId: complaint.customerId,
      createdBy: req.user._id,
      ...totals,
      notes: String(notes || '').trim(),
      approvalStatus: shouldApprove ? 'Approved' : 'Pending',
      approvedBy: shouldApprove ? req.user._id : null,
      approvedAt: shouldApprove ? new Date() : null
    });

    if (complaint.status !== 'Closed') {
      complaint.status = 'Bill Generated';
      if (!complaint.completedAt) complaint.completedAt = new Date();
      complaint.statusHistory.push({
        status: 'Bill Generated',
        note: `Bill ${bill.billNumber} generated by ${req.user.role}`,
        updatedBy: req.user._id,
        updatedByRole: req.user.role
      });
      await complaint.save();
    }

    if (shouldApprove) {
      await createNotification({
        userId: complaint.customerId,
        type: 'BILL_APPROVED',
        title: 'Invoice Ready',
        message: `Invoice ${bill.billNumber} (INR ${bill.totalAmount}) for ${complaint.complaintId} is approved and ready to download.`,
        relatedModel: 'Bill',
        relatedId: String(bill._id),
        sendEmailToo: true
      });
    } else {
      await createNotification({
        userId: complaint.customerId,
        type: 'BILL_GENERATED',
        title: 'Bill Generated',
        message: `Technician submitted bill ${bill.billNumber} for ${complaint.complaintId}. Awaiting admin approval.`,
        relatedModel: 'Bill',
        relatedId: String(bill._id)
      });
      await notifyAdmins({
        type: 'NEW_BILL',
        title: `Bill Pending Approval: ${bill.billNumber}`,
        message: `${req.user.fullName} submitted bill ${bill.billNumber} (INR ${bill.totalAmount}) for ${complaint.complaintId}.`,
        relatedModel: 'Bill',
        relatedId: String(bill._id)
      });
    }

    const populated = await Bill.findById(bill._id)
      .populate('customerId', 'fullName email mobile address')
      .populate('workerId', 'fullName email mobile')
      .populate('complaintId', 'complaintId title acBrandName acModelName acType acCapacity serviceAddress');

    res.status(201).json({
      success: true,
      message: shouldApprove ? 'Bill generated and approved.' : 'Bill submitted for admin approval.',
      data: populated
    });
  } catch (err) {
    next(err);
  }
};

const listBills = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'customer') {
      filter.customerId = req.user._id;
      filter.approvalStatus = 'Approved';
    } else if (req.user.role === 'worker') {
      filter.workerId = req.user._id;
    } else if (req.query.approvalStatus && req.query.approvalStatus !== 'All') {
      filter.approvalStatus = req.query.approvalStatus;
    }

    const bills = await Bill.find(filter)
      .populate('customerId', 'fullName email mobile address')
      .populate('workerId', 'fullName email mobile')
      .populate('complaintId', 'complaintId title acBrandName acModelName acType acCapacity serviceAddress status')
      .sort({ createdAt: -1 });

    const billIds = bills.map((b) => b._id);
    const payments = await Payment.find({ billId: { $in: billIds } }).sort({ createdAt: -1 });
    const payMap = {};
    payments.forEach((p) => {
      if (!payMap[String(p.billId)]) payMap[String(p.billId)] = p;
    });

    const data = bills.map((b) => ({
      ...b.toObject(),
      payment: payMap[String(b._id)] || null
    }));

    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const updateBill = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found.' });

    if (req.user.role === 'worker') {
      if (String(bill.workerId) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: 'Not authorized to edit this bill.' });
      }
      if (bill.approvalStatus === 'Approved') {
        return res.status(403).json({ success: false, message: 'Approved bills cannot be modified by workers.' });
      }
    }

    if (req.user.role === 'admin' && bill.approvalStatus === 'Approved') {
      const paid = await Payment.findOne({ billId: bill._id, status: 'Paid' });
      if (paid) {
        return res.status(400).json({ success: false, message: 'Paid invoices cannot be modified.' });
      }
    }

    const totals = computeBillTotals(req.body);
    if (totals.customerGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(totals.customerGstin)) return res.status(400).json({ success: false, message: 'Customer GSTIN format is invalid.' });
    if (totals.subtotal <= 0) {
      return res.status(400).json({ success: false, message: 'Bill must have a positive subtotal.' });
    }

    Object.assign(bill, totals);
    if (req.body.notes !== undefined) bill.notes = String(req.body.notes).trim();
    if (req.user.role === 'worker' && bill.approvalStatus === 'Rejected') {
      bill.approvalStatus = 'Pending';
      bill.rejectionReason = '';
    }
    await bill.save();

    const populated = await Bill.findById(bill._id)
      .populate('customerId', 'fullName email mobile address')
      .populate('workerId', 'fullName email mobile')
      .populate('complaintId', 'complaintId title acBrandName acModelName acType acCapacity serviceAddress');

    res.status(200).json({ success: true, message: 'Bill updated successfully.', data: populated });
  } catch (err) {
    next(err);
  }
};

const approveOrRejectBill = async (req, res, next) => {
  try {
    const { action, rejectionReason } = req.body;
    const bill = await Bill.findById(req.params.id).populate('complaintId', 'complaintId');
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found.' });

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Action must be approve or reject.' });
    }

    if (action === 'approve') {
      bill.approvalStatus = 'Approved';
      bill.approvedBy = req.user._id;
      bill.approvedAt = new Date();
      bill.rejectionReason = '';
      await bill.save();

      await createNotification({
        userId: bill.customerId,
        type: 'BILL_APPROVED',
        title: 'Invoice Approved',
        message: `Your invoice ${bill.billNumber} (INR ${bill.totalAmount}) is approved and ready to download.`,
        relatedModel: 'Bill',
        relatedId: String(bill._id),
        sendEmailToo: true
      });

      if (bill.workerId) {
        await createNotification({
          userId: bill.workerId,
          type: 'BILL_APPROVED',
          title: 'Bill Approved',
          message: `Your submitted bill ${bill.billNumber} was approved by admin.`,
          relatedModel: 'Bill',
          relatedId: String(bill._id)
        });
      }
    } else {
      bill.approvalStatus = 'Rejected';
      bill.rejectionReason = String(rejectionReason || 'Revision required by admin.').trim();
      await bill.save();

      if (bill.workerId) {
        await createNotification({
          userId: bill.workerId,
          type: 'BILL_REJECTED',
          title: 'Bill Rejected',
          message: `Your submitted bill ${bill.billNumber} was rejected. Reason: ${bill.rejectionReason}`,
          relatedModel: 'Bill',
          relatedId: String(bill._id)
        });
      }
    }

    res.status(200).json({
      success: true,
      message: `Bill ${action === 'approve' ? 'approved' : 'rejected'} successfully.`,
      data: bill
    });
  } catch (err) {
    next(err);
  }
};

const downloadBillPDF = async (req, res, next) => {
  try {
    const bill = await Bill.findById(req.params.id)
      .populate('customerId', 'fullName email mobile address')
      .populate('workerId', 'fullName mobile')
      .populate('complaintId', 'complaintId title description acBrandName acModelName acType acCapacity serviceAddress');

    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found.' });

    const isCustomerOwner = String(bill.customerId?._id) === String(req.user._id);
    const isWorkerOwner = bill.workerId && String(bill.workerId._id) === String(req.user._id);

    if (req.user.role === 'customer') {
      if (!isCustomerOwner) return res.status(403).json({ success: false, message: 'Access denied.' });
      if (bill.approvalStatus !== 'Approved') {
        return res.status(403).json({ success: false, message: 'Only admin-approved invoices can be downloaded.' });
      }
    } else if (req.user.role === 'worker' && !isWorkerOwner) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    const pdfBuffer = await generateBillPDFBuffer(bill);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${bill.billNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

const initiatePayment = async (req, res, next) => {
  try {
    const { billId, method, transactionRef } = req.body;
    if (!billId || !['Cash', 'UPI', 'Online'].includes(method)) {
      return res.status(400).json({ success: false, message: 'Valid bill ID and payment method are required.' });
    }
    const bill = await Bill.findById(billId);
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found.' });
    if (String(bill.customerId) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'Access denied.' });
    if (bill.approvalStatus !== 'Approved') return res.status(400).json({ success: false, message: 'Payment is allowed only for approved invoices.' });
    const alreadyPaid = await Payment.findOne({ billId: bill._id, status: 'Paid' });
    if (alreadyPaid) return res.status(409).json({ success: false, message: 'This invoice is already paid.' });

    if (method === 'Online') {
      if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return res.status(503).json({ success: false, message: 'Razorpay sandbox credentials are not configured.' });
      }
      const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
      const order = await razorpay.orders.create({
        amount: Math.round(Number(bill.totalAmount) * 100), currency: 'INR',
        receipt: bill.billNumber, notes: { billId: String(bill._id), customerId: String(req.user._id) }
      });
      const payment = await Payment.create({ billId: bill._id, complaintId: bill.complaintId, customerId: req.user._id,
        amount: bill.totalAmount, method: 'Online', status: 'Pending', razorpayOrderId: order.id });
      return res.status(201).json({ success: true, message: 'Razorpay order created.', data: { payment, order, keyId: process.env.RAZORPAY_KEY_ID, customer: { name: req.user.fullName, email: req.user.email, contact: req.user.mobile } } });
    }

    const payment = await Payment.create({ billId: bill._id, complaintId: bill.complaintId, customerId: req.user._id,
      amount: bill.totalAmount, method, status: 'Pending', transactionRef: String(transactionRef || '').trim() });
    await notifyAdmins({ type: 'PAYMENT_INITIATED', title: `Payment Pending Verification: ${bill.billNumber}`,
      message: `${req.user.fullName} submitted a ${method} payment request of INR ${bill.totalAmount}.`, relatedModel: 'Payment', relatedId: String(payment._id) });
    res.status(201).json({ success: true, message: `${method} payment request recorded and awaiting verification.`, data: payment });
  } catch (err) { next(err); }
};

const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return res.status(400).json({ success: false, message: 'Missing Razorpay verification fields.' });
    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, customerId: req.user._id });
    if (!payment) return res.status(404).json({ success: false, message: 'Payment order not found.' });
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    const a = Buffer.from(expected); const b = Buffer.from(razorpay_signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(400).json({ success: false, message: 'Razorpay signature verification failed.' });
    const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    const gatewayPayment = await razorpay.payments.fetch(razorpay_payment_id);
    if (gatewayPayment.order_id !== razorpay_order_id || Number(gatewayPayment.amount) !== Math.round(Number(payment.amount) * 100) || gatewayPayment.currency !== 'INR') {
      return res.status(400).json({ success: false, message: 'Razorpay payment details do not match this invoice.' });
    }
    if (gatewayPayment.status !== 'captured') {
      return res.status(409).json({ success: false, message: `Razorpay payment is ${gatewayPayment.status}. It must be captured before the invoice can be marked Paid.` });
    }
    if (payment.status !== 'Paid') {
      payment.status = 'Paid'; payment.razorpayPaymentId = razorpay_payment_id; payment.transactionRef = razorpay_payment_id;
      payment.gatewayResponse = { orderId: razorpay_order_id, paymentId: razorpay_payment_id, status: gatewayPayment.status }; payment.paidAt = new Date(); await payment.save();
      await Complaint.findByIdAndUpdate(payment.complaintId, { status: 'Closed', $push: { statusHistory: { status: 'Closed', note: 'Razorpay payment signature verified', updatedBy: req.user._id, updatedByRole: 'customer' } } });
      await createNotification({ userId: payment.customerId, type: 'PAYMENT_PAID', title: 'Payment Successful', message: `Your Razorpay payment of INR ${payment.amount} has been verified.`, relatedModel: 'Payment', relatedId: String(payment._id), sendEmailToo: true });
      await notifyAdmins({ type: 'PAYMENT_RECEIVED', title: 'Razorpay Payment Received', message: `Payment of INR ${payment.amount} received for invoice.`, relatedModel: 'Payment', relatedId: String(payment._id) });
    }
    res.json({ success: true, message: 'Payment verified successfully.', data: payment });
  } catch (err) { next(err); }
};

const confirmPaymentStatus = async (req, res, next) => {
  try {
    const { status, transactionRef, gatewayResponse } = req.body;
    if (!['Paid', 'Failed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Paid or Failed.' });
    }

    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment record not found.' });

    // Workers may only confirm Cash payments on their own assigned complaints
    if (req.user.role === 'worker') {
      const complaint = await Complaint.findById(payment.complaintId);
      if (!complaint || String(complaint.assignedWorkerId) !== String(req.user._id)) {
        return res.status(403).json({ success: false, message: 'Not authorized for this payment.' });
      }
      if (payment.method !== 'Cash') {
        return res.status(403).json({ success: false, message: 'Workers can only confirm Cash payments.' });
      }
    }

    payment.status = status;
    payment.verifiedBy = req.user._id;
    if (transactionRef) payment.transactionRef = String(transactionRef).trim();
    if (gatewayResponse) payment.gatewayResponse = gatewayResponse;
    if (status === 'Paid') payment.paidAt = new Date();
    await payment.save();

    if (status === 'Paid') {
      await Complaint.findByIdAndUpdate(payment.complaintId, {
        status: 'Closed',
        $push: {
          statusHistory: {
            status: 'Closed',
            note: `Payment verified (${payment.method})`,
            updatedBy: req.user._id,
            updatedByRole: req.user.role
          }
        }
      });

      await createNotification({
        userId: payment.customerId,
        type: 'PAYMENT_PAID',
        title: 'Payment Confirmed',
        message: `Your ${payment.method} payment of INR ${payment.amount} has been confirmed.`,
        relatedModel: 'Payment',
        relatedId: String(payment._id),
        sendEmailToo: true
      });
    }

    res.status(200).json({ success: true, message: `Payment marked as ${status}.`, data: payment });
  } catch (err) {
    next(err);
  }
};

const listPayments = async (req, res, next) => {
  try {
    const filter = req.user.role === 'customer' ? { customerId: req.user._id } : {};
    const payments = await Payment.find(filter)
      .populate('billId', 'billNumber totalAmount approvalStatus')
      .populate('customerId', 'fullName email mobile')
      .populate('complaintId', 'complaintId title')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createBill,
  listBills,
  updateBill,
  approveOrRejectBill,
  downloadBillPDF,
  initiatePayment,
  verifyRazorpayPayment,
  confirmPaymentStatus,
  listPayments
};
