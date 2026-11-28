const axios = require('axios');

const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

const sendEmail = async ({ toEmail, toName, subject, htmlContent, textContent }) => {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'support@coolcare.com';
  const senderName = process.env.BREVO_SENDER_NAME || 'CoolCare AC Services';

  if (!apiKey) {
    console.warn(`[Brevo] BREVO_API_KEY not configured. Email to ${toEmail} ("${subject}") logged only.`);
    return { delivered: false, mode: 'unconfigured' };
  }

  const response = await axios.post(
    BREVO_ENDPOINT,
    {
      sender: { name: senderName, email: senderEmail },
      to: [{ email: toEmail, name: toName || toEmail }],
      subject,
      htmlContent,
      textContent
    },
    {
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      timeout: 10000
    }
  );

  return { delivered: true, mode: 'brevo', messageId: response.data?.messageId };
};

const sendOTPEmail = async ({ toEmail, toName, otp, purpose }) => {
  const title = purpose === 'reset-password' ? 'Password Reset OTP' : 'Verify Your CoolCare Account';
  const htmlContent = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e1e9f5;border-radius:12px;">
      <h2 style="color:#1d4ed8;margin:0 0 12px;">CoolCare AC Service Management</h2>
      <p style="color:#0f1b33;font-size:15px;">Hello ${toName || 'Customer'},</p>
      <p style="color:#475569;font-size:14px;">Use the one-time verification code below to ${purpose === 'reset-password' ? 'reset your password' : 'complete your registration'}:</p>
      <div style="background:#eef6ff;border:1px dashed #2563eb;border-radius:10px;padding:18px;text-align:center;margin:20px 0;">
        <span style="font-size:28px;font-weight:800;letter-spacing:6px;color:#1d4ed8;">${otp}</span>
      </div>
      <p style="color:#64748b;font-size:13px;">This code expires in <strong>5 minutes</strong>. Never share this code with anyone.</p>
    </div>
  `;

  return sendEmail({
    toEmail,
    toName,
    subject: `${title} - CoolCare`,
    htmlContent,
    textContent: `Your CoolCare OTP is ${otp}. It expires in 5 minutes.`
  });
};

const sendWelcomeEmail = async ({ toEmail, toName }) => {
  const htmlContent = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e1e9f5;border-radius:12px;">
      <h2 style="color:#1d4ed8;margin:0 0 12px;">Welcome to CoolCare!</h2>
      <p style="color:#0f1b33;font-size:15px;">Hi ${toName},</p>
      <p style="color:#475569;font-size:14px;">Your CoolCare customer account is now active. You can log in anytime to book AC services, raise complaints, track technicians, and download GST invoices.</p>
      <p style="color:#64748b;font-size:13px;margin-top:20px;">Need help? Reach us at support@coolcare.com</p>
    </div>
  `;

  return sendEmail({
    toEmail,
    toName,
    subject: 'Registration Confirmed - Welcome to CoolCare',
    htmlContent,
    textContent: `Welcome to CoolCare, ${toName}! Your account is now verified and active.`
  });
};

const sendStatusEmail = async ({ toEmail, toName, subject, heading, body }) => {
  const htmlContent = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e1e9f5;border-radius:12px;">
      <h2 style="color:#1d4ed8;margin:0 0 10px;">CoolCare Service Update</h2>
      <h3 style="color:#0f1b33;margin:0 0 10px;">${heading}</h3>
      <p style="color:#475569;font-size:14px;line-height:1.6;">Hi ${toName || 'Customer'},<br/><br/>${body}</p>
      <p style="color:#64748b;font-size:12px;margin-top:20px;">CoolCare AC Service Management System</p>
    </div>
  `;
  return sendEmail({ toEmail, toName, subject, htmlContent, textContent: body });
};

module.exports = {
  sendEmail,
  sendOTPEmail,
  sendWelcomeEmail,
  sendStatusEmail
};
