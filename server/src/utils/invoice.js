function formatINR(num) {
  return `₹${Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildInvoiceObject(order) {
  return {
    invoiceNumber: order.invoiceNumber,
    orderNumber: order.orderNumber,
    issuedAt: order.createdAt,
    displayDate: order.orderDate,
    seller: {
      name: 'Asopalav Heritage Couture Pvt. Ltd.',
      gstin: '24AABCA1968G1Z5',
      address: 'Opp. Keshav Bagh Party Plot, Shivranjani Cross Road, Satellite, Ahmedabad, Gujarat — 380015',
      phone: '+91 79 2678 5592',
      email: 'cs@asopalav.com'
    },
    customer: {
      name: `${order.shippingAddress?.firstName || ''} ${order.shippingAddress?.lastName || ''}`.trim() || 'Valued Guest',
      email: order.email,
      phone: order.shippingAddress?.phone || '',
      address: [
        order.shippingAddress?.address,
        order.shippingAddress?.apartment,
        order.shippingAddress?.city,
        order.shippingAddress?.state,
        order.shippingAddress?.pincode,
        order.shippingAddress?.country
      ]
        .filter(Boolean)
        .join(', ')
    },
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentMethodKey === 'cod' ? 'Pay on Delivery' : 'Paid',
    status: order.status,
    items: order.items,
    summary: {
      baseSubtotal: order.baseSubtotal,
      gstRate: order.gstRate || 12,
      cgst: order.cgst,
      sgst: order.sgst,
      igst: order.igst,
      totalGst: order.totalGst,
      subtotalInclGst: order.subtotalInclGst,
      couponCode: order.appliedCoupon,
      discount: order.discount,
      shippingFee: order.shippingFee,
      grandTotal: order.grandTotal
    }
  };
}

function renderInvoiceHTML(invoice) {
  const rows = (invoice.items || [])
    .map(
      (item, i) => `
      <tr>
        <td data-label="#">${i + 1}</td>
        <td data-label="Garment">
          <strong>${escapeHtml(item.title)}</strong>
          <div class="muted">Size: ${escapeHtml(item.selectedSize || 'Free Size')}</div>
        </td>
        <td class="num" data-label="Qty">${item.quantity}</td>
        <td class="num" data-label="Rate (Base)">${formatINR(item.unitBase)}</td>
        <td class="num" data-label="GST (12%)">${formatINR(item.lineGst)}</td>
        <td class="num" data-label="Amount"><strong>${formatINR(item.lineTotal)}</strong></td>
      </tr>`
    )
    .join('');

  const taxRows =
    invoice.summary.igst > 0
      ? `<div class="sum-row"><span>IGST (12%)</span><span>${formatINR(invoice.summary.igst)}</span></div>`
      : `
        <div class="sum-row"><span>CGST (6%)</span><span>${formatINR(invoice.summary.cgst)}</span></div>
        <div class="sum-row"><span>SGST (6%)</span><span>${formatINR(invoice.summary.sgst)}</span></div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tax Invoice — ${escapeHtml(invoice.invoiceNumber)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 36px 20px;
      background: #faf7f2;
      color: #1d1916;
      font-family: 'DM Sans', -apple-system, sans-serif;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #fff;
      border: 1px solid #cfc2ae;
      padding: 46px;
    }
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1.5px solid #1d1916;
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    .brand-logo {
      height: 52px;
      width: auto;
      display: block;
      margin-bottom: 6px;
    }
    .brand-sub { font-size: 10.5px; letter-spacing: 0.2em; text-transform: uppercase; color: #9a7643; margin-top: 2px; }
    .inv-meta { text-align: right; font-size: 13px; line-height: 1.65; }
    .inv-title { font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #9a7643; font-weight: 600; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-bottom: 30px; font-size: 13px; line-height: 1.65; }
    .box-title { font-size: 10.5px; letter-spacing: 0.18em; text-transform: uppercase; color: #9a7643; font-weight: 600; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 26px; font-size: 13px; }
    th {
      text-align: left;
      padding: 12px 10px;
      background: #f3f0e7;
      border-top: 1px solid #cfc9b9;
      border-bottom: 1px solid #cfc9b9;
      font-size: 10.5px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #414a44;
    }
    td { padding: 13px 10px; border-bottom: 1px solid #e4dfd2; vertical-align: top; }
    .num { text-align: right; white-space: nowrap; }
    .muted { font-size: 11.5px; color: #68706a; margin-top: 2px; }
    .summary-wrap { display: flex; justify-content: flex-end; }
    .summary { width: 320px; font-size: 13.5px; }
    .sum-row { display: flex; justify-content: space-between; padding: 7px 0; color: #414a44; }
    .sum-row.discount { color: #0c5e3f; font-weight: 500; }
    .sum-row.total {
      border-top: 1.5px solid #161e1a;
      margin-top: 10px;
      padding-top: 12px;
      font-size: 18px;
      font-weight: 600;
      color: #161e1a;
    }
    .footer-note {
      margin-top: 36px;
      padding-top: 18px;
      border-top: 1px solid #e4dfd2;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      color: #68706a;
    }
    .print-actions { text-align: center; margin: 22px auto 0; max-width: 820px; }
    .print-btn {
      padding: 12px 28px;
      background: #07422d;
      color: #fdfbf7;
      border: none;
      font-size: 11.5px;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      cursor: pointer;
    }
    .print-btn:hover { background: #053322; }
    @media (max-width: 640px) {
      body { padding: 14px 10px; }
      .sheet { padding: 20px 14px; }
      .top-bar { flex-direction: column; gap: 14px; }
      .inv-meta { text-align: left; }
      .grid-2 { grid-template-columns: 1fr; gap: 16px; }
      table, thead, tbody, tr, td { display: block; width: 100%; }
      thead { display: none; }
      tr { border: 1px solid #e3dacb; padding: 10px 12px; margin-bottom: 10px; background: #faf7f2; }
      td { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; border-bottom: 1px solid #e3dacb; padding: 6px 0; text-align: right; }
      td.num { text-align: right; }
      td::before { content: attr(data-label); font-size: 10px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: #766c61; text-align: left; }
      td[data-label="Garment"] { flex-direction: column; align-items: flex-start; text-align: left; }
      td[data-label="Garment"]::before, td[data-label="#"] { display: none; }
      td:last-child { border-bottom: none; }
      .summary { width: 100%; }
      .footer-note { flex-direction: column; align-items: flex-start; gap: 8px; }
    }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: none; padding: 18px; }
      .print-actions { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top-bar">
      <div>
        <img
          src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234"
          alt="Asopalav"
          class="brand-logo"
        />
        <div class="brand-sub">Heritage Couture · Est. 1968</div>
        <div class="muted" style="margin-top:8px;">GSTIN: ${escapeHtml(invoice.seller.gstin)}</div>
      </div>
      <div class="inv-meta">
        <div class="inv-title">Tax Invoice / Bill</div>
        <div><strong>Invoice #:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
        <div><strong>Order #:</strong> ${escapeHtml(invoice.orderNumber)}</div>
        <div><strong>Date:</strong> ${escapeHtml(invoice.displayDate)}</div>
        <div><strong>Status:</strong> ${escapeHtml(invoice.status)}</div>
      </div>
    </div>

    <div class="grid-2">
      <div>
        <div class="box-title">Sold By</div>
        <strong>${escapeHtml(invoice.seller.name)}</strong><br/>
        ${escapeHtml(invoice.seller.address)}<br/>
        ${escapeHtml(invoice.seller.phone)} · ${escapeHtml(invoice.seller.email)}
      </div>
      <div>
        <div class="box-title">Billed &amp; Shipped To</div>
        <strong>${escapeHtml(invoice.customer.name)}</strong><br/>
        ${escapeHtml(invoice.customer.address)}<br/>
        ${escapeHtml(invoice.customer.phone)}<br/>
        ${escapeHtml(invoice.customer.email)}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:36px;">#</th>
          <th>Garment Description</th>
          <th class="num">Qty</th>
          <th class="num">Rate (Base)</th>
          <th class="num">GST (12%)</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="summary-wrap">
      <div class="summary">
        <div class="sum-row"><span>Taxable Value</span><span>${formatINR(invoice.summary.baseSubtotal)}</span></div>
        ${taxRows}
        <div class="sum-row"><span>Subtotal (incl. GST)</span><span>${formatINR(invoice.summary.subtotalInclGst)}</span></div>
        ${
          invoice.summary.discount > 0
            ? `<div class="sum-row discount"><span>Discount (${escapeHtml(invoice.summary.couponCode)})</span><span>-${formatINR(invoice.summary.discount)}</span></div>`
            : ''
        }
        <div class="sum-row"><span>Shipping</span><span>${invoice.summary.shippingFee === 0 ? 'Complimentary' : formatINR(invoice.summary.shippingFee)}</span></div>
        <div class="sum-row total"><span>Grand Total</span><span>${formatINR(invoice.summary.grandTotal)}</span></div>
      </div>
    </div>

    <div class="footer-note">
      <div>
        <strong>Payment:</strong> ${escapeHtml(invoice.paymentMethod)} (${escapeHtml(invoice.paymentStatus)})
      </div>
      <div>Computer-generated GST invoice · Thank you for choosing Asopalav</div>
    </div>
  </div>

  <div class="print-actions">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;
}

module.exports = { buildInvoiceObject, renderInvoiceHTML };
