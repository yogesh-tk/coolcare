const twilio = require('twilio');

const formatE164 = (mobile) => {
  const digits = String(mobile || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (String(mobile).startsWith('+')) return mobile;
  return `+${digits}`;
};

const sendSMSOTP = async ({ mobile, otp, purpose }) => {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_PHONE_NUMBER;

  if (!sid || !token || !from) {
    console.warn(`[Twilio] Credentials not configured. SMS OTP to ${mobile} logged only.`);
    return { delivered: false, mode: 'unconfigured' };
  }

  const client = twilio(sid, token);
  const label = purpose === 'reset-password' ? 'password reset' : 'registration';
  const msg = await client.messages.create({
    body: `CoolCare: Your OTP for ${label} is ${otp}. Valid for 5 minutes.`,
    from,
    to: formatE164(mobile)
  });

  return { delivered: true, mode: 'twilio', sid: msg.sid };
};

module.exports = { sendSMSOTP, formatE164 };
