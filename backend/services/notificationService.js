const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendStatusEmail } = require('./brevoService');
const { emitToUser, emitToAdmins } = require('./socketService');

const createNotification = async ({ userId, type, title, message, relatedModel = '', relatedId = '', sendEmailToo = false }) => {
  const notif = await Notification.create({
    userId,
    type,
    title,
    message,
    relatedModel,
    relatedId
  });

  emitToUser(userId, 'notification:new', notif.toObject());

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
  const notifications = await Notification.insertMany(
    admins.map((admin) => ({ userId: admin._id, type, title, message, relatedModel, relatedId }))
  );
  notifications.forEach((notification) => emitToUser(notification.userId, 'notification:new', notification.toObject()));
  emitToAdmins('admin:notification', { type, title, message, relatedModel, relatedId });
  return notifications;
};

module.exports = { createNotification, notifyAdmins };
