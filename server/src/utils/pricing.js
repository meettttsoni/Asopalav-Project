const GST_RATE = 0.12;
const FREE_SHIPPING_THRESHOLD = 5000;
const STANDARD_SHIPPING_FEE = 149;

function parsePrice(priceInput) {
  if (typeof priceInput === 'number') return priceInput;
  if (!priceInput) return 0;
  const cleaned = String(priceInput)
    .replace(/Rs\./gi, '')
    .replace(/₹/g, '')
    .replace(/,/g, '')
    .trim();
  const value = parseFloat(cleaned);
  return Number.isNaN(value) ? 0 : value;
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function calculateLineGST(priceInput, quantity = 1) {
  const qty = Math.max(1, Number(quantity) || 1);
  const unitBase = round2(parsePrice(priceInput));
  const unitGst = round2(unitBase * GST_RATE);
  const unitTotal = round2(unitBase + unitGst);
  return {
    quantity: qty,
    unitBase,
    unitGst,
    unitTotal,
    lineBase: round2(unitBase * qty),
    lineGst: round2(unitGst * qty),
    lineTotal: round2(unitTotal * qty)
  };
}

function calculateCouponDiscount(coupon, amount) {
  if (!coupon || amount < (coupon.minAmount || 0)) return 0;
  if (coupon.type === 'percentage') {
    return round2((amount * coupon.discount) / 100);
  }
  return round2(Math.min(coupon.discount, amount));
}

function calculateShipping(subtotalInclGst) {
  if (subtotalInclGst <= 0) return 0;
  return subtotalInclGst >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}

function calculateOrderTotals(items, coupon = null, shippingState = 'Gujarat') {
  const pricedItems = items.map((item) => {
    const calc = calculateLineGST(item.price, item.quantity || 1);
    return {
      id: item.id,
      title: item.title,
      price: item.price,
      image: item.image,
      selectedSize: item.selectedSize || 'Free Size',
      quantity: calc.quantity,
      unitBase: calc.unitBase,
      unitGst: calc.unitGst,
      unitTotal: calc.unitTotal,
      lineBase: calc.lineBase,
      lineGst: calc.lineGst,
      lineTotal: calc.lineTotal
    };
  });

  const baseSubtotal = round2(pricedItems.reduce((s, i) => s + i.lineBase, 0));
  const totalGst = round2(pricedItems.reduce((s, i) => s + i.lineGst, 0));
  const subtotalInclGst = round2(pricedItems.reduce((s, i) => s + i.lineTotal, 0));
  const discount = calculateCouponDiscount(coupon, subtotalInclGst);
  const discountedTotal = round2(Math.max(0, subtotalInclGst - discount));
  const shippingFee = calculateShipping(subtotalInclGst);
  const grandTotal = round2(discountedTotal + shippingFee);

  const isGujarat = String(shippingState || '').trim().toLowerCase() === 'gujarat';
  const cgst = isGujarat ? round2(totalGst / 2) : 0;
  const sgst = isGujarat ? round2(totalGst - cgst) : 0;
  const igst = isGujarat ? 0 : totalGst;

  return {
    items: pricedItems,
    baseSubtotal,
    gstRate: 12,
    totalGst,
    cgst,
    sgst,
    igst,
    isIntraState: isGujarat,
    subtotalInclGst,
    couponCode: coupon && discount > 0 ? coupon.code : null,
    discount,
    shippingFee,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    grandTotal
  };
}

module.exports = {
  GST_RATE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  parsePrice,
  round2,
  calculateLineGST,
  calculateCouponDiscount,
  calculateShipping,
  calculateOrderTotals
};
