import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  ArrowRight,
  Printer,
  RefreshCw,
  CheckCircle2,
  ClipboardCheck,
  Scissors,
  Truck,
  MapPin,
  Sparkles,
  ChevronDown,
  ChevronUp,
  XCircle
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { useCart } from '../context/CartContext';
import { SectionHeading, LUXE_EASE } from '../components/common/MotionPrimitives';
import { api } from '../services/api';
import { STATUS_BADGE_MAP, formatOrderTimestamp } from '../utils/orderStatus';

const TIMELINE_STEPS = [
  { key: 'Processing', label: 'Placed', icon: ClipboardCheck },
  { key: 'Confirmed', label: 'Confirmed', icon: CheckCircle2 },
  { key: 'Tailoring & QC', label: 'Tailoring & QC', icon: Scissors },
  { key: 'Shipped', label: 'Shipped', icon: Truck },
  { key: 'Out for Delivery', label: 'Out for Delivery', icon: MapPin },
  { key: 'Delivered', label: 'Delivered', icon: Sparkles }
];

const formatShortDate = (iso) => formatOrderTimestamp(iso);

function MyOrders() {
  const navigate = useNavigate();
  const { showNotification } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [expandedHistory, setExpandedHistory] = useState({});
  const [confirmCancel, setConfirmCancel] = useState(null);

  const fetchOrders = useCallback(async (isSilent = false) => {
    if (isSilent) setRefreshing(true);
    try {
      const res = await api.getOrders();
      setOrders(res.orders || []);
    } catch {
      try {
        const savedOrders = localStorage.getItem('userOrders');
        if (savedOrders) {
          setOrders(JSON.parse(savedOrders));
        }
      } catch {
        setOrders([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders(false);
    // Live-sync order status updates every 20s for smooth 2-tab demo
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchOrders(true);
      }
    }, 20000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  const handleCancelOrder = async (orderNumber) => {
    try {
      const res = await api.cancelOrder(orderNumber);
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? res.order : o))
      );
      showNotification?.(`Order #${orderNumber} cancelled`, 'info');
    } catch (err) {
      showNotification?.(err.message || 'Could not cancel order', 'error');
    } finally {
      setConfirmCancel(null);
    }
  };

  const openBill = (orderNumber) => {
    window.open(api.getInvoiceHtmlUrl(orderNumber), '_blank', 'noopener,noreferrer');
  };

  const toggleHistory = (orderNumber) => {
    setExpandedHistory((prev) => ({ ...prev, [orderNumber]: !prev[orderNumber] }));
  };

  const visibleOrders = orders.filter((o) => {
    if (filter === 'active') return !['Delivered', 'Cancelled'].includes(o.status);
    if (filter === 'delivered') return o.status === 'Delivered';
    if (filter === 'cancelled') return o.status === 'Cancelled';
    return true;
  });

  const activeCount = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length;
  const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
  const cancelledCount = orders.filter((o) => o.status === 'Cancelled').length;

  return (
    <>
      <Navbar />
      <div className="subpage-wrap" style={{ minHeight: '72vh' }}>
        <div className="subpage-inner" style={{ maxWidth: 980 }}>
          <div className="orders-top-bar">
            <SectionHeading
              kicker="Account History"
              title="My Orders"
              subtitle="Track every step from atelier confirmation to doorstep delivery, and download GST tax invoices."
            />
            <button
              type="button"
              className="btn-atelier-outline orders-refresh-btn"
              onClick={() => fetchOrders(true)}
              disabled={refreshing}
            >
              <RefreshCw size={14} className={refreshing ? 'adm-spin' : ''} />
              {refreshing ? 'Syncing...' : 'Refresh Status'}
            </button>
          </div>

          {!loading && orders.length > 0 && (
            <div className="adm-chip-row" style={{ marginBottom: 22 }}>
              <button
                type="button"
                className={`adm-filter-chip ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                All ({orders.length})
              </button>
              <button
                type="button"
                className={`adm-filter-chip ${filter === 'active' ? 'active' : ''}`}
                onClick={() => setFilter('active')}
              >
                Active ({activeCount})
              </button>
              <button
                type="button"
                className={`adm-filter-chip ${filter === 'delivered' ? 'active' : ''}`}
                onClick={() => setFilter('delivered')}
              >
                Delivered ({deliveredCount})
              </button>
              <button
                type="button"
                className={`adm-filter-chip ${filter === 'cancelled' ? 'active' : ''}`}
                onClick={() => setFilter('cancelled')}
              >
                Cancelled ({cancelledCount})
              </button>
            </div>
          )}

          {loading ? (
            <div className="empty-state-panel">
              <p style={{ margin: 0 }}>Loading your orders...</p>
            </div>
          ) : visibleOrders.length === 0 ? (
            <div className="empty-state-panel">
              <div className="empty-state-icon">
                <Package size={26} strokeWidth={1.5} />
              </div>
              <h2>{orders.length === 0 ? 'No orders yet' : 'No orders in this filter'}</h2>
              <p>
                {orders.length === 0
                  ? 'Once you place an order, its live tracking timeline and GST bill will appear here.'
                  : 'Switch filter tabs to view your other orders.'}
              </p>
              {orders.length === 0 && (
                <button className="btn-atelier-primary" onClick={() => navigate('/home')}>
                  Start Exploring
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          ) : (
            visibleOrders.map((order) => {
              const isCancelled = order.status === 'Cancelled';
              const stepIdx = TIMELINE_STEPS.findIndex((s) => s.key === order.status);
              const safeIdx = stepIdx === -1 ? 0 : stepIdx;
              const progressPct = isCancelled ? 0 : (safeIdx / (TIMELINE_STEPS.length - 1)) * 100;
              const badgeStyle = STATUS_BADGE_MAP[order.status] || STATUS_BADGE_MAP.Processing;
              const historyOpen = !!expandedHistory[order.orderNumber];
              const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
              const canCancel = ['Processing', 'Confirmed'].includes(order.status);

              return (
                <div key={order.orderNumber} className="order-card">
                  <div className="order-card-head">
                    <div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 500 }}>
                        Order #{order.orderNumber}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                        {order.orderDate}
                        {order.invoiceNumber ? ` · Invoice ${order.invoiceNumber}` : ''}
                        {order.trackingNumber ? ` · AWB ${order.trackingNumber}` : ''}
                      </div>
                    </div>
                    <span
                      className="adm-status-badge"
                      style={{
                        background: badgeStyle.bg,
                        color: badgeStyle.color,
                        borderColor: badgeStyle.border
                      }}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Live Order Tracking Timeline */}
                  <div className="order-tracker-wrap">
                    {isCancelled ? (
                      <div className="order-cancelled-banner">
                        <XCircle size={17} />
                        <span>
                          This order was cancelled
                          {order.cancelledAt ? ` on ${formatShortDate(order.cancelledAt)}` : ''}.
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="order-tracker-line">
                          <div className="order-tracker-track">
                            <motion.div
                              className="order-tracker-fill"
                              initial={{ width: 0 }}
                              animate={{ width: `${progressPct}%` }}
                              transition={{ duration: 0.55, ease: LUXE_EASE }}
                            />
                          </div>
                          <div className="order-tracker-steps">
                            {TIMELINE_STEPS.map((step, i) => {
                              const Icon = step.icon;
                              const done = i <= safeIdx;
                              const current = i === safeIdx;
                              const match = history.find((h) => h.status === step.key);
                              return (
                                <div
                                  key={step.key}
                                  className={`order-tracker-step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}
                                >
                                  <div className="order-tracker-dot">
                                    <Icon size={14} strokeWidth={1.8} />
                                  </div>
                                  <div className="order-tracker-label">{step.label}</div>
                                  {match?.updatedAt && (
                                    <div className="order-tracker-time">
                                      {formatShortDate(match.updatedAt)}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {order.courierPartner && (
                          <div className="order-courier-meta">
                            Courier: <strong>{order.courierPartner}</strong>
                            {order.trackingNumber && (
                              <>
                                {' · '}Tracking #: <strong>{order.trackingNumber}</strong>
                              </>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    {history.length > 0 && (
                      <div className="order-history-section">
                        <button
                          type="button"
                          className="order-history-toggle"
                          onClick={() => toggleHistory(order.orderNumber)}
                        >
                          <span>
                            Tracking Updates ({history.length})
                          </span>
                          {historyOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>
                        <AnimatePresence initial={false}>
                          {historyOpen && (
                            <motion.ul
                              className="order-history-list"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.25 }}
                            >
                              {[...history].reverse().map((entry, idx) => (
                                <li key={`${entry.status}-${idx}`} className="order-history-item">
                                  <span className="order-history-dot" />
                                  <div>
                                    <div className="order-history-title">
                                      <strong>{entry.status}</strong>
                                      <span>{formatShortDate(entry.updatedAt)}</span>
                                    </div>
                                    <div className="order-history-note">{entry.note}</div>
                                  </div>
                                </li>
                              ))}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  <div className="order-card-body">
                    {(order.items || []).map((item, idx) => (
                      <div key={idx} className="order-item-line">
                        <img src={item.image} alt={item.title} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 19, fontWeight: 500 }}>
                            {item.title}
                          </div>
                          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                            Qty: {item.quantity || 1} {item.selectedSize ? `· Size: ${item.selectedSize}` : ''}
                          </div>
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{item.price}</div>
                      </div>
                    ))}

                    <div className="order-card-footer">
                      <div>
                        <span style={{ fontSize: 12, color: 'var(--ink-muted)', marginRight: 8 }}>
                          Total Paid:
                        </span>
                        <strong style={{ fontSize: 18 }}>₹{order.totalAmount}</strong>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          className="btn-atelier-outline"
                          style={{ padding: '8px 14px', fontSize: 11 }}
                          onClick={() => openBill(order.orderNumber)}
                        >
                          <Printer size={13} />
                          View / Print Bill
                        </button>

                        {canCancel &&
                          (confirmCancel === order.orderNumber ? (
                            <>
                              <button
                                className="btn-atelier-primary"
                                style={{
                                  padding: '8px 14px',
                                  fontSize: 11,
                                  background: 'var(--danger)',
                                  borderColor: 'var(--danger)'
                                }}
                                onClick={() => handleCancelOrder(order.orderNumber)}
                              >
                                Confirm Cancel
                              </button>
                              <button
                                className="btn-atelier-outline"
                                style={{ padding: '8px 14px', fontSize: 11 }}
                                onClick={() => setConfirmCancel(null)}
                              >
                                Keep
                              </button>
                            </>
                          ) : (
                            <button
                              className="btn-atelier-outline"
                              style={{ padding: '8px 14px', fontSize: 11 }}
                              onClick={() => setConfirmCancel(order.orderNumber)}
                            >
                              Cancel Order
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

export default MyOrders;
