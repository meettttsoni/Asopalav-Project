export const ORDER_FLOW = [
  'Processing',
  'Confirmed',
  'Tailoring & QC',
  'Shipped',
  'Out for Delivery',
  'Delivered'
];

export const ALL_ORDER_STATUSES = [...ORDER_FLOW, 'Cancelled'];

export const STATUS_BADGE_MAP = {
  Processing: { bg: '#f7f1e3', color: '#8f692f', border: '#e5d4b1' },
  Confirmed: { bg: '#e8f1ee', color: '#07422d', border: '#bfd8cf' },
  'Tailoring & QC': { bg: '#f0ebf7', color: '#593b7e', border: '#d8cceb' },
  Shipped: { bg: '#e6eff8', color: '#1f4f7a', border: '#bdd3ea' },
  'Out for Delivery': { bg: '#fff1e3', color: '#a55209', border: '#f4cfa6' },
  Delivered: { bg: '#e5f4ea', color: '#176037', border: '#b7dec5' },
  Cancelled: { bg: '#fbeaea', color: '#8d2222', border: '#ebc2c2' }
};

export function formatOrderTimestamp(iso, { includeYear = false, fallback = '' } = {}) {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  const options = {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  };
  if (includeYear) options.year = 'numeric';
  return d.toLocaleString('en-IN', options);
}
