const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendStatusEmail } = require('./brevoService');

const createNotification = async ({ userId, type, title, message, relatedModel = '', relatedId = '', sendEmailToo = false }) => {
  const notif = await Notification.create({
    userId,
    type,
    title,
    message,
    relatedModel,
    relatedId
  });

  if (sendEmailToo) {
    try {
      const user = await User.findById(userId).select('email fullName');
      if (user?.email) {
        await sendStatusEmail({
          toEmail: user.email,
          toName: user.fullName,
          subject: `${title} - CoolCare`,
          heading: title,
          body: message
        });
      }
    } catch (err) {
      console.warn('[Notification Email Error]', err.message);
    }
  }

  return notif;
};

const notifyAdmins = async ({ type, title, message, relatedModel = '', relatedId = '' }) => {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  if (!admins.length) return [];
  return Notification.insertMany(
    admins.map((admin) => ({
      userId: admin._id,
      type,
      title,
      message,
      relatedModel,
      relatedId
    }))
  );
};

module.exports = { createNotification, notifyAdmins };
