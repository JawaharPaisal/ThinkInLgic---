const nodemailer = require('nodemailer');
const twilio = require('twilio');
const NotificationDeliveryLog = require('../models/NotificationDeliveryLog');
const User = require('../models/User');
const Group = require('../models/Group');

const getTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

const getTwilioClient = () => {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
    return null;
  }
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
};

const resolveRecipients = async (notification) => {
  const query = { status: 'active' };
  if (notification.targetRole && notification.targetRole !== 'all') {
    query.role = notification.targetRole;
  }
  if (notification.organizationId) {
    query.organizationId = notification.organizationId;
  }
  if (notification.userId) {
    query.userId = notification.userId;
  }

  let users = await User.find(query);

  if (notification.groupId) {
    const group = await Group.findOne({ groupId: notification.groupId });
    if (group?.students?.length) {
      users = users.filter((user) => group.students.includes(user.userId));
    }
  }

  if (notification.courseId) {
    users = users.filter((user) => user.enrolledCourses?.includes(notification.courseId));
  }

  return users;
};

const logDelivery = async (notificationId, userId, channel, status, error) => {
  await NotificationDeliveryLog.create({
    notificationId,
    userId,
    channel,
    status,
    error
  });
};

exports.dispatchNotification = async (notification) => {
  const channels = notification.channels?.length ? notification.channels : ['in_app'];
  const externalChannels = channels.filter((channel) => channel !== 'in_app');
  if (!externalChannels.length) {
    return;
  }

  const users = await resolveRecipients(notification);
  const transporter = getTransporter();
  const twilioClient = getTwilioClient();

  for (const user of users) {
    for (const channel of externalChannels) {
      try {
        if (channel === 'email') {
          if (!user.email || !transporter) {
            await logDelivery(notification.notificationId, user.userId, channel, 'skipped', 'Email not configured');
            continue;
          }
          await transporter.sendMail({
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            to: user.email,
            subject: notification.title,
            text: notification.message
          });
          await logDelivery(notification.notificationId, user.userId, channel, 'sent');
        }
        if (channel === 'sms') {
          if (!user.phoneNumber || !twilioClient || !process.env.TWILIO_FROM) {
            await logDelivery(notification.notificationId, user.userId, channel, 'skipped', 'SMS not configured');
            continue;
          }
          await twilioClient.messages.create({
            from: process.env.TWILIO_FROM,
            to: user.phoneNumber,
            body: notification.message
          });
          await logDelivery(notification.notificationId, user.userId, channel, 'sent');
        }
        if (channel === 'whatsapp') {
          if (!user.phoneNumber || !twilioClient || !process.env.TWILIO_WHATSAPP_FROM) {
            await logDelivery(notification.notificationId, user.userId, channel, 'skipped', 'WhatsApp not configured');
            continue;
          }
          await twilioClient.messages.create({
            from: `whatsapp:${process.env.TWILIO_WHATSAPP_FROM}`,
            to: `whatsapp:${user.phoneNumber}`,
            body: notification.message
          });
          await logDelivery(notification.notificationId, user.userId, channel, 'sent');
        }
      } catch (error) {
        await logDelivery(notification.notificationId, user.userId, channel, 'failed', error.message);
      }
    }
  }
};
