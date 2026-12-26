const { readJSON, writeJSON } = require('../utils/jsonStore');

async function submitContact(req, res, next) {
  try {
    const { name, phone, email, comment } = req.body;
    if (!name || !email || !comment) {
      return res.status(400).json({ success: false, message: 'Name, email, and message are required.' });
    }
    const list = await readJSON('contacts.json', []);
    const entry = {
      id: `MSG-${Date.now().toString().slice(-6)}`,
      name: String(name).trim(),
      phone: String(phone || '').trim(),
      email: String(email).trim().toLowerCase(),
      comment: String(comment).trim(),
      createdAt: new Date().toISOString()
    };
    list.unshift(entry);
    await writeJSON('contacts.json', list);
    return res.status(201).json({
      success: true,
      message: 'Message received. Our concierge will get back to you shortly.',
      ticket: entry
    });
  } catch (err) {
    return next(err);
  }
}

async function bookVideoCall(req, res, next) {
  try {
    const { name, whatsapp, country, occasion, slot, notes } = req.body;
    if (!name || !whatsapp) {
      return res.status(400).json({ success: false, message: 'Name and WhatsApp number are required.' });
    }
    const list = await readJSON('videoCalls.json', []);
    const booking = {
      bookingRef: `VC-${Date.now().toString().slice(-6)}`,
      name: String(name).trim(),
      whatsapp: String(whatsapp).trim(),
      country: String(country || 'India').trim(),
      occasion: String(occasion || 'Bridal Styling').trim(),
      slot: String(slot || '2:00 PM IST').trim(),
      notes: String(notes || '').trim(),
      status: 'Requested',
      createdAt: new Date().toISOString()
    };
    list.unshift(booking);
    await writeJSON('videoCalls.json', list);
    return res.status(201).json({
      success: true,
      message: 'Video shopping appointment requested.',
      booking
    });
  } catch (err) {
    return next(err);
  }
}

async function subscribeNewsletter(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    const list = await readJSON('newsletter.json', []);
    if (list.some((item) => item.email === email)) {
      return res.json({ success: true, alreadySubscribed: true, message: 'You are already part of the Asopalav circle.' });
    }
    const entry = { email, subscribedAt: new Date().toISOString() };
    list.unshift(entry);
    await writeJSON('newsletter.json', list);
    return res.status(201).json({
      success: true,
      message: 'Welcome to the Asopalav circle.',
      entry
    });
  } catch (err) {
    return next(err);
  }
}

async function checkDelivery(req, res) {
  const pincode = String(req.body.pincode || '').trim();
  if (!/^\d{6}$/.test(pincode)) {
    return res.status(400).json({ success: false, message: 'Enter a valid 6-digit Indian pincode.' });
  }
  const isGujarat = pincode.startsWith('38') || pincode.startsWith('39') || pincode.startsWith('36');
  const days = isGujarat ? 3 : 6;
  const eta = new Date();
  eta.setDate(eta.getDate() + days);
  const formatted = eta.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
  return res.json({
    success: true,
    pincode,
    estimatedDays: days,
    estimatedDate: formatted,
    codAvailable: true,
    message: `Estimated delivery by ${formatted} · Free insured shipping on orders above ₹5,000.`
  });
}

module.exports = {
  submitContact,
  bookVideoCall,
  subscribeNewsletter,
  checkDelivery
};
