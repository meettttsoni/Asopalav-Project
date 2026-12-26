const nodemailer = require('nodemailer');
const { readJSON, writeJSON } = require('./jsonStore');
const { renderInvoiceHTML } = require('./invoice');

const NOTIFICATIONS_FILE = 'notifications.json';

function normalizeIndianPhone(rawPhone = '') {
  const digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
}

function buildSmsMessage(order, invoice) {
  return [
    `Asopalav Order Confirmed`,
    `Order #: ${order.orderNumber}`,
    `Invoice #: ${invoice.invoiceNumber}`,
    `Total: Rs.${order.totalAmount} (incl. GST)`,
    `Payment: ${order.paymentMethod}`,
    `Thank you for shopping with Asopalav.`
  ].join('\n');
}

function buildWhatsAppShareUrl(phoneDigits, smsText) {
  if (!phoneDigits || phoneDigits.length < 10) return null;
  const intl = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(smsText)}`;
}

async function sendInvoiceEmail(order, invoice) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const mailFrom = process.env.MAIL_FROM || smtpUser || 'no-reply@asopalav.com';

  const subject = `Order Confirmed #${order.orderNumber} — Tax Invoice ${invoice.invoiceNumber}`;
  const html = renderInvoiceHTML(invoice);
  const text = buildSmsMessage(order, invoice);

  if (!smtpUser || !smtpPass) {
    return {
      channel: 'email',
      to: order.email,
      status: 'logged_preview',
      reason: 'SMTP credentials not set in server/.env (add SMTP_USER & SMTP_PASS to send live email).',
      subject,
      sentAt: new Date().toISOString()
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass }
    });

    const info = await transporter.sendMail({
      from: mailFrom,
      to: order.email,
      subject,
      text,
      html
    });

    return {
      channel: 'email',
      to: order.email,
      status: 'sent',
      messageId: info.messageId,
      subject,
      sentAt: new Date().toISOString()
    };
  } catch (err) {
    console.error('[Email Error]', err.message);
    return {
      channel: 'email',
      to: order.email,
      status: 'failed',
      reason: err.message,
      subject,
      sentAt: new Date().toISOString()
    };
  }
}

async function sendOrderSms(order, invoice) {
  const cleanPhone = normalizeIndianPhone(order.shippingAddress?.phone || '');
  const to = cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone;
  const body = buildSmsMessage(order, invoice);

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;

  if (!sid || !token || !from) {
    return {
      channel: 'sms',
      to,
      status: 'logged_preview',
      reason: 'Twilio SMS credentials not set in server/.env (add TWILIO_* keys for live SMS).',
      message: body,
      whatsappShareUrl: buildWhatsAppShareUrl(cleanPhone, body),
      sentAt: new Date().toISOString()
    };
  }

  try {
    const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
    const form = new URLSearchParams({ To: to, From: from, Body: body });
    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: form.toString()
    });
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.message || `Twilio HTTP ${resp.status}`);
    }
    return {
      channel: 'sms',
      to,
      status: 'sent',
      sid: data.sid,
      message: body,
      whatsappShareUrl: buildWhatsAppShareUrl(cleanPhone, body),
      sentAt: new Date().toISOString()
    };
  } catch (err) {
    console.error('[SMS Error]', err.message);
    return {
      channel: 'sms',
      to,
      status: 'failed',
      reason: err.message,
      message: body,
      whatsappShareUrl: buildWhatsAppShareUrl(cleanPhone, body),
      sentAt: new Date().toISOString()
    };
  }
}

async function dispatchOrderNotifications(order, invoice) {
  const [email, sms] = await Promise.all([
    sendInvoiceEmail(order, invoice),
    sendOrderSms(order, invoice)
  ]);

  const log = await readJSON(NOTIFICATIONS_FILE, []);
  const record = {
    orderNumber: order.orderNumber,
    invoiceNumber: invoice.invoiceNumber,
    email,
    sms,
    createdAt: new Date().toISOString()
  };
  log.unshift(record);
  await writeJSON(NOTIFICATIONS_FILE, log.slice(0, 200));

  return record;
}

async function sendOrderStatusEmail(order, status, note = '') {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const mailFrom = process.env.MAIL_FROM || smtpUser || 'no-reply@asopalav.com';

  const statusHeadline = {
    Confirmed: 'Your order is confirmed by our atelier',
    'Tailoring & QC': 'Your garment is under finishing & quality check',
    Shipped: 'Your order has been shipped',
    'Out for Delivery': 'Your order is out for delivery today',
    Delivered: 'Your order has been delivered',
    Cancelled: 'Your order has been cancelled'
  }[status] || `Order status updated to ${status}`;

  const subject = `${statusHeadline} — Order #${order.orderNumber}`;
  const trackingLine = order.trackingNumber
    ? `<p style="margin:6px 0;font-size:14px;color:#3d3a34;"><strong>Tracking #:</strong> ${order.trackingNumber}${order.courierPartner ? ` (${order.courierPartner})` : ''}</p>`
    : '';
  const noteLine = note
    ? `<p style="margin:12px 0 0;padding:12px 14px;background:#f4f0e6;border-left:3px solid #9a7643;font-size:14px;color:#2c2a26;">${note}</p>`
    : '';

  const html = `
    <div style="font-family:Georgia,serif;background:#faf8f2;padding:28px;color:#1b1a17;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4decb;">
        <div style="background:#07422d;padding:22px 28px;color:#faf8f2;">
          <div style="font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:#d6b87c;">Asopalav Heritage Atelier</div>
          <h1 style="margin:8px 0 0;font-size:24px;font-weight:400;">${statusHeadline}</h1>
        </div>
        <div style="padding:26px 28px;font-family:Arial,sans-serif;">
          <p style="margin:0 0 12px;font-size:14px;color:#3d3a34;">Dear ${order.shippingAddress?.firstName || 'Valued Guest'},</p>
          <p style="margin:0 0 14px;font-size:14px;color:#3d3a34;">
            Your order <strong>#${order.orderNumber}</strong> is now in the <strong style="color:#07422d;">${status}</strong> stage.
          </p>
          <p style="margin:6px 0;font-size:14px;color:#3d3a34;"><strong>Total:</strong> ₹${order.totalAmount} (incl. GST)</p>
          ${trackingLine}
          ${noteLine}
          <p style="margin:22px 0 0;font-size:13px;color:#6b6258;">You can view your live tracking timeline and tax invoice anytime under <strong>My Orders</strong>.</p>
          <p style="margin:14px 0 0;font-size:13px;color:#07422d;">With warmth,<br/>Asopalav Atelier</p>
        </div>
      </div>
    </div>
  `;

  if (!smtpUser || !smtpPass || !order.email) {
    return {
      channel: 'email',
      to: order.email,
      status: 'logged_preview',
      reason: 'SMTP credentials not set or recipient email missing.',
      subject,
      sentAt: new Date().toISOString()
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass }
    });
    const info = await transporter.sendMail({
      from: mailFrom,
      to: order.email,
      subject,
      text: `${statusHeadline}\nOrder #${order.orderNumber}\nStatus: ${status}\n${note ? `Note: ${note}\n` : ''}${order.trackingNumber ? `Tracking: ${order.trackingNumber}\n` : ''}`,
      html
    });
    return {
      channel: 'email',
      to: order.email,
      status: 'sent',
      messageId: info.messageId,
      subject,
      sentAt: new Date().toISOString()
    };
  } catch (err) {
    console.error('[Status Email Error]', err.message);
    return {
      channel: 'email',
      to: order.email,
      status: 'failed',
      reason: err.message,
      subject,
      sentAt: new Date().toISOString()
    };
  }
}

module.exports = {
  normalizeIndianPhone,
  buildSmsMessage,
  dispatchOrderNotifications,
  sendOrderStatusEmail
};
