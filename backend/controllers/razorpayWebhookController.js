const crypto = require('crypto');
const Payment = require('../models/Payment');
const Complaint = require('../models/Complaint');
const { createNotification, notifyAdmins } = require('../services/notificationService');

const razorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    if (!secret || !signature || !Buffer.isBuffer(req.body)) {
      return res.status(400).json({ success: false, message: 'Webhook signature configuration is missing.' });
    }
    const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
    const a = Buffer.from(expected); const b = Buffer.from(signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ success: false, message: 'Invalid Razorpay webhook signature.' });
    }

    const event = JSON.parse(req.body.toString('utf8'));
    if (event.event !== 'payment.captured') return res.status(200).json({ success: true, ignored: true });
    const entity = event.payload?.payment?.entity;
    if (!entity?.order_id || !entity?.id) return res.status(400).json({ success: false, message: 'Payment details missing.' });

    const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
    if (!payment) return res.status(200).json({ success: true, ignored: true });
    if (Number(entity.amount) !== Math.round(Number(payment.amount) * 100) || entity.currency !== 'INR') {
      return res.status(400).json({ success: false, message: 'Captured amount does not match the invoice.' });
    }

    if (payment.status !== 'Paid') {
      payment.status = 'Paid';
      payment.razorpayPaymentId = entity.id;
      payment.transactionRef = entity.id;
      payment.gatewayResponse = { event: event.event, paymentId: entity.id, orderId: entity.order_id, status: entity.status };
      payment.paidAt = new Date();
      await payment.save();
      await Complaint.findByIdAndUpdate(payment.complaintId, {
        status: 'Closed',
        $push: { statusHistory: { status: 'Closed', note: 'Razorpay captured payment confirmed by webhook', updatedByRole: 'system' } }
      });
      await createNotification({ userId: payment.customerId, type: 'PAYMENT_PAID', title: 'Payment Successful',
        message: `Your Razorpay payment of INR ${payment.amount} has been captured and verified.`, relatedModel: 'Payment', relatedId: String(payment._id), sendEmailToo: true });
      await notifyAdmins({ type: 'PAYMENT_RECEIVED', title: 'Razorpay Payment Received',
        message: `Payment of INR ${payment.amount} was captured for a CoolCare invoice.`, relatedModel: 'Payment', relatedId: String(payment._id) });
    }
    return res.status(200).json({ success: true, received: true });
  } catch (error) {
    console.error('[Razorpay Webhook]', error.message);
    return res.status(500).json({ success: false, message: 'Webhook processing failed.' });
  }
};

module.exports = { razorpayWebhook };
