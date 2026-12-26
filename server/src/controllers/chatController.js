const { readJSON } = require('../utils/jsonStore');
const { flattenProducts } = require('../utils/catalog');

function findMatchingProducts(allProducts, query) {
  const q = query.toLowerCase();

  // Extract optional max budget ("under 5000", "below 3500", "within 4000")
  const budgetMatch = q.match(/(?:under|below|within|upto|up to|less than)\s*(?:rs\.?|₹)?\s*(\d{3,6})/);
  const maxBudget = budgetMatch ? Number(budgetMatch[1]) : null;

  let pool = allProducts;

  if (q.includes('saree') || q.includes('sari')) {
    pool = pool.filter((p) => p.category === 'sarees');
  } else if (q.includes('lehenga') || q.includes('lehnga') || q.includes('bridal') || q.includes('choli')) {
    pool = pool.filter((p) => p.category === 'lehenga' || p.category === 'sarees');
  } else if (q.includes('salwar') || q.includes('suit') || q.includes('anarkali') || q.includes('palazzo')) {
    pool = pool.filter((p) => p.category === 'salwar');
  } else if (q.includes('kurti') || q.includes('tunic') || q.includes('kaftan') || q.includes('co-ord')) {
    pool = pool.filter((p) => p.category === 'kurtis');
  }

  // Keyword scoring (colors, fabrics, styles)
  const keywords = q
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'show', 'give', 'want', 'need', 'with', 'under', 'below', 'best', 'some', 'please', 'have', 'you', 'can', 'any', 'find', 'me'].includes(w));

  let scored = pool.map((p) => {
    const title = p.title.toLowerCase();
    let score = 0;
    keywords.forEach((kw) => {
      if (title.includes(kw)) score += 3;
      if (p.category.includes(kw)) score += 1;
    });
    return { product: p, score };
  });

  if (maxBudget) {
    scored = scored.filter(({ product }) => product.unitTotal <= maxBudget);
  }

  const matched = scored
    .filter((x) => x.score > 0 || maxBudget)
    .sort((a, b) => b.score - a.score || a.product.unitTotal - b.product.unitTotal)
    .slice(0, 4)
    .map((x) => x.product);

  return matched.length > 0 ? matched : pool.slice(0, 4);
}

function buildSmartFallbackReply({ message, allProducts, stores, coupons, orders }) {
  const q = message.toLowerCase().trim();

  // Order tracking lookup if message contains ASO + digits
  const orderMatch = message.match(/ASO\d{5,10}/i);
  if (orderMatch) {
    const code = orderMatch[0].toUpperCase();
    const order = orders.find((o) => o.orderNumber.toUpperCase() === code);
    if (order) {
      return {
        reply: `Order **#${order.orderNumber}** is currently **${order.status}**.\n\n• **Invoice #:** ${order.invoiceNumber}\n• **Date:** ${order.orderDate}\n• **Total:** ₹${order.totalAmount} (${order.paymentMethod})\n• **Tracking:** ${order.trackingNumber || 'Will update on dispatch'}`,
        products: [],
        quickReplies: ['View active coupons', 'Show bridal sarees', 'Store timings']
      };
    }
    return {
      reply: `I couldn't find an order with number **#${code}**. Please double-check the order number from your confirmation email or visit **My Orders**.`,
      products: [],
      quickReplies: ['Show sarees', 'Active coupon codes', 'Contact concierge']
    };
  }

  // Greeting
  if (/^(hi|hello|hey|namaste|good morning|good evening)\b/.test(q)) {
    return {
      reply: `Namaste! Welcome to **Asopalav**. I'm your personal styling & shopping concierge.\n\nI can help you discover sarees, lehengas, salwar suits, and kurtis, share active coupon codes, check store timings, or track an order.`,
      products: [],
      quickReplies: ['Sarees under ₹4,000', 'Lehengas for wedding', 'Active coupon codes', 'Ahmedabad stores']
    };
  }

  // Coupons / Offers / Discount
  if (q.includes('coupon') || q.includes('offer') || q.includes('discount') || q.includes('code') || q.includes('promo')) {
    const list = coupons
      .map((c) => `• **${c.code}** — ${c.description}`)
      .join('\n');
    return {
      reply: `Here are our active offers right now:\n\n${list}\n\nYou can apply any code on the **Cart** or **Checkout** page.`,
      products: [],
      quickReplies: ['Show sarees', 'Show lehengas', 'Free shipping rules']
    };
  }

  // Shipping / Delivery
  if (q.includes('ship') || q.includes('deliver') || q.includes('pincode') || q.includes('return') || q.includes('exchange')) {
    return {
      reply: `• **Free Shipping:** Complimentary insured delivery across India on orders above **₹5,000** (₹149 otherwise).\n• **Dispatch Time:** 2–3 business days from our Ahmedabad flagship.\n• **Delivery Estimate:** ~3 days in Gujarat, ~6 days across India.\n• **Size Exchange:** Easy 7-day exchange after delivery.`,
      products: [],
      quickReplies: ['Check coupon codes', 'Book video call', 'Show kurtis']
    };
  }

  // Stores / Address / Timings
  if (q.includes('store') || q.includes('shop') || q.includes('ahmedabad') || q.includes('baroda') || q.includes('vadodara') || q.includes('address') || q.includes('timing') || q.includes('open')) {
    const storeList = stores
      .map((s) => `• **${s.shortName} (${s.city}):** ${s.hours} · ${s.phone}`)
      .join('\n');
    return {
      reply: `Visit any of our Gujarat boutiques:\n\n${storeList}\n\nWould you like to book a live video shopping call instead?`,
      products: [],
      quickReplies: ['Book video call', 'Show sarees', 'Active coupon codes']
    };
  }

  // Video call / Styling
  if (q.includes('video') || q.includes('call') || q.includes('appointment') || q.includes('stylist')) {
    return {
      reply: `You can book a complimentary **one-on-one WhatsApp video shopping session** from our Satellite flagship in Ahmedabad! Pick your occasion and preferred IST slot on the **Video Call** page.`,
      products: [],
      quickReplies: ['Show bridal lehengas', 'Ahmedabad stores', 'Active coupon codes']
    };
  }

  // Track order prompt
  if (q.includes('track') || q.includes('order status') || q.includes('my order')) {
    return {
      reply: `Please share your order number (for example **ASO67817256**) and I'll check the latest status for you right away, or visit the **My Orders** page.`,
      products: [],
      quickReplies: ['Show sarees', 'Active coupon codes', 'Contact concierge']
    };
  }

  // Product search / recommendations
  if (
    q.includes('saree') || q.includes('sari') || q.includes('lehenga') || q.includes('lehnga') ||
    q.includes('salwar') || q.includes('suit') || q.includes('kurti') || q.includes('dress') ||
    q.includes('bridal') || q.includes('wedding') || q.includes('silk') || q.includes('cotton') ||
    q.includes('pink') || q.includes('red') || q.includes('blue') || q.includes('green') ||
    q.includes('maroon') || q.includes('purple') || q.includes('white') || q.includes('yellow') ||
    q.includes('under') || q.includes('below') || q.includes('show') || q.includes('buy')
  ) {
    const picks = findMatchingProducts(allProducts, q);
    return {
      reply: `Here are a few pieces I think you'll love from our collection (prices shown inclusive of 12% GST). Tap any card to view details & zoom in on the craft:`,
      products: picks.map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        unitTotal: p.unitTotal,
        image: p.image,
        category: p.category
      })),
      quickReplies: ['Sarees under ₹4,000', 'Active coupon codes', 'Book video call']
    };
  }

  // Default helpful response
  return {
    reply: `I'm here to help you explore **Asopalav**! Try asking me about:\n\n• *"Sarees under ₹4,000"* or *"Bridal lehengas"*\n• *"Active coupon codes"*\n• *"Store timings in Ahmedabad"*\n• *"Track ASO67817256"*`,
    products: [],
    quickReplies: ['Sarees under ₹4,000', 'Lehengas for wedding', 'Active coupon codes', 'Store timings']
  };
}

async function callGeminiAPI({ apiKey, message, history, contextText }) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = [];
  const safeHistory = Array.isArray(history) ? history.slice(-6) : [];
  safeHistory.forEach((m) => {
    if (!m || !m.text) return;
    contents.push({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: String(m.text).slice(0, 1000) }]
    });
  });
  contents.push({
    role: 'user',
    parts: [{ text: message }]
  });

  const systemInstruction = {
    parts: [
      {
        text: [
          'You are the warm, refined personal styling concierge for Asopalav — a heritage Indian ethnic couture house founded in Ahmedabad, Gujarat in 1968.',
          'Respond concisely in plain helpful tone (match user language: English or Hinglish/Hindi if they write in Hinglish!).',
          'Never invent prices, discounts, store addresses, or products outside the live data provided below.',
          'Keep answers crisp (2–5 short lines or clean bullet points). Mention GST-inclusive prices when recommending products.',
          '',
          contextText
        ].join('\n')
      }
    ]
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction,
      contents,
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 380
      }
    })
  });

  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data?.error?.message || `Gemini HTTP ${resp.status}`);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Empty response from Gemini API');
  }
  return text.trim();
}

async function chat(req, res, next) {
  try {
    const message = String(req.body.message || '').trim();
    const history = req.body.history || [];

    if (!message) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }

    const [catalogData, stores, coupons, orders] = await Promise.all([
      readJSON('products.json', { categories: {} }),
      readJSON('stores.json', []),
      readJSON('coupons.json', []),
      readJSON('orders.json', [])
    ]);

    const allProducts = flattenProducts(catalogData, { includeUnitTotal: true });
    const matchingProducts = findMatchingProducts(allProducts, message);

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim().length > 10) {
      try {
        // Optional order context if user mentions an order number
        const orderMatch = message.match(/ASO\d{5,10}/i);
        let orderContext = '';
        if (orderMatch) {
          const found = orders.find((o) => o.orderNumber.toUpperCase() === orderMatch[0].toUpperCase());
          if (found) {
            orderContext = `MATCHED ORDER: #${found.orderNumber}, Status: ${found.status}, Invoice: ${found.invoiceNumber}, Total: Rs.${found.totalAmount}, Payment: ${found.paymentMethod}, Date: ${found.orderDate}`;
          } else {
            orderContext = `Order #${orderMatch[0].toUpperCase()} was not found in database.`;
          }
        }

        const contextText = [
          'COUPONS:',
          ...coupons.map((c) => `- ${c.code}: ${c.description}`),
          '',
          'STORES:',
          ...stores.map((s) => `- ${s.name}: ${s.address} | Hours: ${s.hours} | Phone: ${s.phone}`),
          '',
          'SHIPPING: Free insured shipping across India on orders above Rs.5,000 (Rs.149 otherwise). Dispatch 2-3 business days. 7-day size exchange.',
          'VIDEO SHOPPING: Free WhatsApp video call appointments from Satellite flagship, Ahmedabad.',
          '',
          'RELEVANT CATALOG ITEMS (prices include 12% GST):',
          ...matchingProducts.map((p) => `- [${p.id}] ${p.title} (${p.categoryTitle}) — ₹${p.unitTotal.toLocaleString('en-IN')}`),
          orderContext ? `\n${orderContext}` : ''
        ].join('\n');

        const aiReply = await callGeminiAPI({ apiKey: apiKey.trim(), message, history, contextText });

        const wantsProducts = /(saree|sari|lehenga|lehnga|salwar|suit|kurti|bridal|wedding|show|recommend|suggest|under|below|pink|red|green|blue|maroon|silk|cotton)/i.test(message);

        return res.json({
          success: true,
          mode: 'gemini',
          reply: aiReply,
          products: wantsProducts
            ? matchingProducts.map((p) => ({
                id: p.id,
                title: p.title,
                price: p.price,
                unitTotal: p.unitTotal,
                image: p.image,
                category: p.category
              }))
            : [],
          quickReplies: ['Sarees under ₹4,000', 'Active coupon codes', 'Book video call']
        });
      } catch (err) {
        console.error('[Gemini Fallback]', err.message);
      }
    }

    // Smart catalog-grounded fallback concierge (works with zero API keys)
    const fallback = buildSmartFallbackReply({
      message,
      allProducts,
      stores,
      coupons,
      orders
    });

    return res.json({
      success: true,
      mode: 'concierge',
      ...fallback
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { chat };
