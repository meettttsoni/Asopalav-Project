import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  RefreshCw,
  IndianRupee,
  Package,
  Truck,
  CheckCircle2,
  Plus,
  Trash2,
  Edit3,
  Printer,
  Search,
  MessageSquare,
  Video,
  Mail,
  ArrowRight,
  X,
  Lock
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  ORDER_FLOW,
  ALL_ORDER_STATUSES as ALL_STATUSES,
  STATUS_BADGE_MAP as STATUS_BADGE,
  formatOrderTimestamp
} from '../utils/orderStatus';

function fmtCurrency(num) {
  return `₹${Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

const fmtDate = (iso) => formatOrderTimestamp(iso, { includeYear: true, fallback: '—' });

function AdminDashboard() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, userEmail, userName } = useAuth() || {};

  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inquiries, setInquiries] = useState({ contacts: [], videoCalls: [], newsletter: [] });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [productCat, setProductCat] = useState('all');
  const [productSearch, setProductSearch] = useState('');

  const [updatingOrder, setUpdatingOrder] = useState('');
  const [orderNotes, setOrderNotes] = useState({});
  const [orderTracking, setOrderTracking] = useState({});

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState({
    title: '',
    category: 'sarees',
    price: '',
    image: ''
  });
  const [savingProduct, setSavingProduct] = useState(false);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((msg, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3800);
  }, []);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!isAuthenticated || !isAdmin) {
        setLoading(false);
        return;
      }
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [statsRes, ordersRes, prodRes, inqRes] = await Promise.all([
          api.getAdminStats(),
          api.getAdminOrders(),
          api.getAdminProducts(),
          api.getAdminInquiries()
        ]);
        setStats(statsRes.stats);
        setOrders(ordersRes.orders || []);
        setProducts(prodRes.products || []);
        setCategories(prodRes.categories || []);
        setInquiries({
          contacts: inqRes.contacts || [],
          videoCalls: inqRes.videoCalls || [],
          newsletter: inqRes.newsletter || []
        });
      } catch (err) {
        showToast(err.message || 'Could not load admin data.', true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAuthenticated, isAdmin, showToast]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  const handleStatusUpdate = async (orderNumber, nextStatus) => {
    setUpdatingOrder(orderNumber);
    try {
      const payload = {
        status: nextStatus,
        note: orderNotes[orderNumber] || '',
        trackingNumber: orderTracking[orderNumber] || ''
      };
      const res = await api.updateAdminOrderStatus(orderNumber, payload);
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? res.order : o))
      );
      setOrderNotes((prev) => ({ ...prev, [orderNumber]: '' }));
      const statsRes = await api.getAdminStats();
      setStats(statsRes.stats);
      const emailInfo = res.emailNotification?.status === 'sent'
        ? ' · Status email sent'
        : '';
      showToast(`Order #${orderNumber} → ${nextStatus}${emailInfo}`);
    } catch (err) {
      showToast(err.message || 'Failed to update status', true);
    } finally {
      setUpdatingOrder('');
    }
  };

  const handleOpenAddProduct = () => {
    setEditingId(null);
    setProductForm({
      title: '',
      category: categories[0]?.slug || 'sarees',
      price: '',
      image: ''
    });
    setShowProductForm(true);
  };

  const handleOpenEditProduct = (product) => {
    setEditingId(product.id);
    const numericPrice = String(product.price || '').replace(/[^\d.]/g, '');
    setProductForm({
      title: product.title,
      category: product.category,
      price: numericPrice,
      image: product.image
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      if (editingId) {
        const res = await api.updateAdminProduct(editingId, productForm);
        setProducts((prev) => prev.map((p) => (p.id === editingId ? res.product : p)));
        showToast('Product updated in catalog.');
      } else {
        const res = await api.createAdminProduct(productForm);
        setProducts((prev) => [res.product, ...prev]);
        showToast(`Added "${res.product.title}" to catalog.`);
      }
      setShowProductForm(false);
      setEditingId(null);
      const statsRes = await api.getAdminStats();
      setStats(statsRes.stats);
    } catch (err) {
      showToast(err.message || 'Could not save product', true);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.title}" from catalog?`)) return;
    try {
      await api.deleteAdminProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      const statsRes = await api.getAdminStats();
      setStats(statsRes.stats);
      showToast('Product removed.');
    } catch (err) {
      showToast(err.message || 'Could not delete product', true);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (!orderSearch.trim()) return true;
    const q = orderSearch.trim().toLowerCase();
    const name = `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase();
    return (
      String(o.orderNumber || '').toLowerCase().includes(q) ||
      String(o.email || '').toLowerCase().includes(q) ||
      String(o.shippingAddress?.phone || '').toLowerCase().includes(q) ||
      name.includes(q)
    );
  });

  const filteredProducts = products.filter((p) => {
    if (productCat !== 'all' && p.category !== productCat) return false;
    if (!productSearch.trim()) return true;
    const q = productSearch.trim().toLowerCase();
    return p.title.toLowerCase().includes(q) || String(p.id).toLowerCase().includes(q);
  });

  // RBAC Guard View
  if (!isAuthenticated || !isAdmin) {
    return (
      <>
        <Navbar />
        <div className="adm-page" style={{ padding: '0 20px' }}>
          <div className="adm-guard-card">
            <div className="empty-state-icon" style={{ margin: '0 auto 18px' }}>
              <Lock size={24} strokeWidth={1.6} />
            </div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 30, fontWeight: 400, margin: '0 0 10px' }}>
              Admin Access Only
            </h2>
            <p style={{ fontSize: 13.5, color: '#6b6254', lineHeight: 1.6, margin: '0 0 22px' }}>
              {isAuthenticated
                ? `You are currently signed in as ${userEmail} (customer role). Sign in with an administrator account to manage orders and catalog.`
                : 'This console is protected by role-based access control (RBAC). Please sign in with an administrator account.'}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="btn-atelier-primary"
                onClick={() => navigate('/signin', { state: { from: '/admin' } })}
              >
                Sign In as Admin
                <ArrowRight size={15} />
              </button>
              <Link to="/home" className="btn-atelier-outline">
                Back to Store
              </Link>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="adm-page">
        <div className="adm-hero">
          <div className="adm-hero-inner">
            <div>
              <div className="adm-kicker">
                <ShieldCheck size={14} />
                RBAC Protected Console
              </div>
              <h1>Asopalav Admin Studio</h1>
              <p>
                Signed in as {userName} ({userEmail}) · Manage live order fulfillment, catalog &amp; inquiries
              </p>
            </div>
            <div className="adm-hero-actions">
              <button
                type="button"
                className="adm-hero-btn"
                onClick={() => loadAll(true)}
                disabled={refreshing}
              >
                <RefreshCw size={14} className={refreshing ? 'adm-spin' : ''} />
                {refreshing ? 'Refreshing...' : 'Refresh Data'}
              </button>
              <button
                type="button"
                className="adm-hero-btn is-gold"
                onClick={() => {
                  setTab('products');
                  handleOpenAddProduct();
                }}
              >
                <Plus size={15} />
                Add Product
              </button>
            </div>
          </div>
        </div>

        <div className="adm-container">
          {loading ? (
            <div className="empty-state-panel">
              <p style={{ margin: 0 }}>Loading admin console...</p>
            </div>
          ) : (
            <>
              {/* 4 KPI Summary Cards */}
              <div className="adm-kpi-grid">
                <div className="adm-kpi-card">
                  <div className="adm-kpi-label">
                    <span>Total Revenue</span>
                    <IndianRupee size={15} color="#9a7643" />
                  </div>
                  <div className="adm-kpi-value">{fmtCurrency(stats?.totalRevenue)}</div>
                  <div className="adm-kpi-sub">
                    Delivered: {fmtCurrency(stats?.deliveredRevenue)} (excl. cancelled)
                  </div>
                </div>

                <div className="adm-kpi-card">
                  <div className="adm-kpi-label">
                    <span>Active Orders</span>
                    <Truck size={15} color="#9a7643" />
                  </div>
                  <div className="adm-kpi-value">{stats?.activeOrders || 0}</div>
                  <div className="adm-kpi-sub">
                    Out of {stats?.totalOrders || 0} total orders
                  </div>
                </div>

                <div className="adm-kpi-card">
                  <div className="adm-kpi-label">
                    <span>Delivered</span>
                    <CheckCircle2 size={15} color="#2b6349" />
                  </div>
                  <div className="adm-kpi-value">{stats?.deliveredOrders || 0}</div>
                  <div className="adm-kpi-sub">
                    Cancelled: {stats?.cancelledOrders || 0}
                  </div>
                </div>

                <div className="adm-kpi-card">
                  <div className="adm-kpi-label">
                    <span>Catalog &amp; Leads</span>
                    <Package size={15} color="#9a7643" />
                  </div>
                  <div className="adm-kpi-value">{stats?.totalProducts || 0}</div>
                  <div className="adm-kpi-sub">
                    {stats?.totalCustomers || 0} customers · {stats?.pendingInquiries || 0} inquiries
                  </div>
                </div>
              </div>

              {/* Order Status Pipeline */}
              <div className="adm-pipeline">
                <span className="adm-pipeline-title">Fulfillment Pipeline:</span>
                {ORDER_FLOW.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className="adm-pipeline-pill"
                    onClick={() => {
                      setTab('orders');
                      setStatusFilter(st);
                    }}
                  >
                    <span>{st}</span>
                    <strong>{stats?.statusCounts?.[st] || 0}</strong>
                  </button>
                ))}
              </div>

              {/* Section Tabs */}
              <div className="adm-tabs">
                <button
                  type="button"
                  className={`adm-tab-btn ${tab === 'orders' ? 'active' : ''}`}
                  onClick={() => setTab('orders')}
                >
                  <Truck size={15} />
                  Orders ({orders.length})
                </button>
                <button
                  type="button"
                  className={`adm-tab-btn ${tab === 'products' ? 'active' : ''}`}
                  onClick={() => setTab('products')}
                >
                  <Package size={15} />
                  Products ({products.length})
                </button>
                <button
                  type="button"
                  className={`adm-tab-btn ${tab === 'inquiries' ? 'active' : ''}`}
                  onClick={() => setTab('inquiries')}
                >
                  <MessageSquare size={15} />
                  Inquiries &amp; Leads ({inquiries.contacts.length + inquiries.videoCalls.length})
                </button>
              </div>

              {/* TAB 1: ORDERS */}
              {tab === 'orders' && (
                <div>
                  <div className="adm-toolbar">
                    <div className="adm-search-box">
                      <Search size={15} color="#7d7465" />
                      <input
                        type="text"
                        placeholder="Search order #, customer, email, phone..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                      />
                    </div>
                    <div className="adm-chip-row">
                      <button
                        type="button"
                        className={`adm-filter-chip ${statusFilter === 'all' ? 'active' : ''}`}
                        onClick={() => setStatusFilter('all')}
                      >
                        All
                      </button>
                      {ALL_STATUSES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          className={`adm-filter-chip ${statusFilter === st ? 'active' : ''}`}
                          onClick={() => setStatusFilter(st)}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredOrders.length === 0 ? (
                    <div className="empty-state-panel">
                      <p style={{ margin: 0 }}>No orders match this filter.</p>
                    </div>
                  ) : (
                    <div className="adm-order-list">
                      {filteredOrders.map((order) => {
                        const badge = STATUS_BADGE[order.status] || STATUS_BADGE.Processing;
                        const flowIdx = ORDER_FLOW.indexOf(order.status);
                        const nextStep =
                          flowIdx !== -1 && flowIdx < ORDER_FLOW.length - 1
                            ? ORDER_FLOW[flowIdx + 1]
                            : null;
                        const isBusy = updatingOrder === order.orderNumber;

                        return (
                          <div key={order.orderNumber} className="adm-order-card">
                            <div className="adm-order-head">
                              <div>
                                <div className="adm-order-id">Order #{order.orderNumber}</div>
                                <div className="adm-order-meta">
                                  {order.orderDate} · {order.paymentMethod} · Invoice {order.invoiceNumber}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <strong style={{ fontSize: 17, color: '#07422d' }}>
                                  ₹{order.totalAmount}
                                </strong>
                                <span
                                  className="adm-status-badge"
                                  style={{
                                    background: badge.bg,
                                    color: badge.color,
                                    borderColor: badge.border
                                  }}
                                >
                                  {order.status}
                                </span>
                              </div>
                            </div>

                            <div className="adm-order-body">
                              <div>
                                <div className="adm-section-label">Customer &amp; Delivery</div>
                                <div className="adm-order-customer">
                                  <strong>
                                    {order.shippingAddress?.firstName} {order.shippingAddress?.lastName}
                                  </strong>
                                  <br />
                                  {order.email}
                                  <br />
                                  +91 {order.shippingAddress?.phone}
                                  <br />
                                  {order.shippingAddress?.address}, {order.shippingAddress?.city} —{' '}
                                  {order.shippingAddress?.pincode} ({order.shippingAddress?.state || 'Gujarat'})
                                </div>
                              </div>

                              <div>
                                <div className="adm-section-label">
                                  Items ({(order.items || []).length})
                                </div>
                                <div className="adm-mini-items">
                                  {(order.items || []).slice(0, 3).map((item, i) => (
                                    <div key={i} className="adm-mini-item">
                                      <img src={item.image} alt={item.title} />
                                      <div>
                                        <div style={{ fontWeight: 500, color: '#1c1a17' }}>
                                          {item.title}
                                        </div>
                                        <div style={{ fontSize: 11.5, color: '#7d7465' }}>
                                          Qty {item.quantity || 1}
                                          {item.selectedSize ? ` · ${item.selectedSize}` : ''} · {item.price}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div className="adm-order-controls">
                                <div className="adm-section-label" style={{ marginBottom: 2 }}>
                                  Update Fulfillment Status
                                </div>

                                {nextStep && (
                                  <button
                                    type="button"
                                    className="adm-primary-btn"
                                    disabled={isBusy}
                                    onClick={() => handleStatusUpdate(order.orderNumber, nextStep)}
                                  >
                                    {isBusy ? 'Updating...' : `Mark ${nextStep}`}
                                    <ArrowRight size={14} />
                                  </button>
                                )}

                                <select
                                  className="adm-select"
                                  value={order.status}
                                  disabled={isBusy}
                                  onChange={(e) => handleStatusUpdate(order.orderNumber, e.target.value)}
                                >
                                  {ALL_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      Set status: {st}
                                    </option>
                                  ))}
                                </select>

                                <input
                                  type="text"
                                  className="adm-input"
                                  placeholder="Optional note (emailed to customer)"
                                  value={orderNotes[order.orderNumber] || ''}
                                  onChange={(e) =>
                                    setOrderNotes((prev) => ({
                                      ...prev,
                                      [order.orderNumber]: e.target.value
                                    }))
                                  }
                                />
                                <input
                                  type="text"
                                  className="adm-input"
                                  placeholder={`Tracking # (${order.trackingNumber || 'TRK...'})`}
                                  value={orderTracking[order.orderNumber] || ''}
                                  onChange={(e) =>
                                    setOrderTracking((prev) => ({
                                      ...prev,
                                      [order.orderNumber]: e.target.value
                                    }))
                                  }
                                />
                              </div>
                            </div>

                            <div className="adm-order-foot">
                              <span style={{ color: '#6b6254' }}>
                                Last update:{' '}
                                <strong>
                                  {fmtDate(order.updatedAt || order.createdAt)}
                                </strong>
                                {order.trackingNumber ? ` · AWB: ${order.trackingNumber}` : ''}
                              </span>
                              <button
                                type="button"
                                className="adm-outline-btn"
                                onClick={() =>
                                  window.open(
                                    api.getInvoiceHtmlUrl(order.orderNumber),
                                    '_blank',
                                    'noopener,noreferrer'
                                  )
                                }
                              >
                                <Printer size={13} />
                                GST Invoice
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: PRODUCTS */}
              {tab === 'products' && (
                <div>
                  <AnimatePresence>
                    {showProductForm && (
                      <motion.form
                        className="adm-form-card"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        onSubmit={handleSaveProduct}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 24, margin: 0, color: '#07422d' }}>
                            {editingId ? 'Edit Product' : 'Add New Product'}
                          </h3>
                          <button
                            type="button"
                            className="adm-outline-btn"
                            onClick={() => setShowProductForm(false)}
                          >
                            <X size={14} /> Close
                          </button>
                        </div>
                        <div className="adm-form-grid">
                          <label>
                            Product Title
                            <input
                              className="adm-input"
                              required
                              placeholder="e.g. Emerald Banarasi Silk Saree"
                              value={productForm.title}
                              onChange={(e) =>
                                setProductForm((prev) => ({ ...prev, title: e.target.value }))
                              }
                            />
                          </label>
                          <label>
                            Category
                            <select
                              className="adm-select"
                              disabled={!!editingId}
                              value={productForm.category}
                              onChange={(e) =>
                                setProductForm((prev) => ({ ...prev, category: e.target.value }))
                              }
                            >
                              {categories.map((c) => (
                                <option key={c.slug} value={c.slug}>
                                  {c.title}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Base Price (INR, excl. 12% GST)
                            <input
                              className="adm-input"
                              type="number"
                              min="1"
                              required
                              placeholder="e.g. 12500"
                              value={productForm.price}
                              onChange={(e) =>
                                setProductForm((prev) => ({ ...prev, price: e.target.value }))
                              }
                            />
                          </label>
                          <label>
                            Image URL (https://...)
                            <input
                              className="adm-input"
                              type="url"
                              required
                              placeholder="https://asopalav.in/..."
                              value={productForm.image}
                              onChange={(e) =>
                                setProductForm((prev) => ({ ...prev, image: e.target.value }))
                              }
                            />
                          </label>
                        </div>
                        <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
                          <button type="submit" className="adm-primary-btn" disabled={savingProduct}>
                            {savingProduct ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                          </button>
                          <button
                            type="button"
                            className="adm-outline-btn"
                            onClick={() => setShowProductForm(false)}
                          >
                            Cancel
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  <div className="adm-toolbar">
                    <div className="adm-search-box">
                      <Search size={15} color="#7d7465" />
                      <input
                        type="text"
                        placeholder="Search products by title or ID..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                      />
                    </div>
                    <div className="adm-chip-row">
                      <button
                        type="button"
                        className={`adm-filter-chip ${productCat === 'all' ? 'active' : ''}`}
                        onClick={() => setProductCat('all')}
                      >
                        All ({products.length})
                      </button>
                      {categories.map((c) => (
                        <button
                          key={c.slug}
                          type="button"
                          className={`adm-filter-chip ${productCat === c.slug ? 'active' : ''}`}
                          onClick={() => setProductCat(c.slug)}
                        >
                          {c.title} ({c.count})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Garment</th>
                          <th>Category</th>
                          <th>Base Price</th>
                          <th>Incl. 12% GST</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.slice(0, 60).map((p) => (
                          <tr key={p.id}>
                            <td>
                              <div className="adm-prod-cell">
                                <img src={p.image} alt={p.title} />
                                <div>
                                  <div style={{ fontWeight: 500, color: '#1c1a17' }}>{p.title}</div>
                                  <div style={{ fontSize: 11, color: '#8b8273' }}>ID: {p.id}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ textTransform: 'capitalize' }}>{p.categoryTitle}</td>
                            <td>{p.price}</td>
                            <td style={{ fontWeight: 600, color: '#07422d' }}>
                              {fmtCurrency(p.inclGstPrice)}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  type="button"
                                  className="adm-outline-btn"
                                  onClick={() => handleOpenEditProduct(p)}
                                >
                                  <Edit3 size={13} /> Edit
                                </button>
                                <button
                                  type="button"
                                  className="adm-outline-btn is-danger"
                                  onClick={() => handleDeleteProduct(p)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: INQUIRIES & LEADS */}
              {tab === 'inquiries' && (
                <div className="adm-inq-grid">
                  <div className="adm-panel-card">
                    <h3>
                      <MessageSquare size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                      Contact Messages ({inquiries.contacts.length})
                    </h3>
                    {inquiries.contacts.length === 0 ? (
                      <p style={{ color: '#7d7465', fontSize: 13 }}>No contact messages yet.</p>
                    ) : (
                      inquiries.contacts.map((c, i) => (
                        <div key={i} className="adm-inq-item">
                          <strong>{c.name}</strong> · <span style={{ color: '#6b6254' }}>{c.email}</span>
                          {c.phone ? ` · ${c.phone}` : ''}
                          <div style={{ marginTop: 4, color: '#3b362e' }}>{c.message}</div>
                          <div style={{ fontSize: 11, color: '#8b8273', marginTop: 4 }}>
                            {fmtDate(c.createdAt)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="adm-panel-card">
                    <h3>
                      <Video size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                      Video Call Bookings ({inquiries.videoCalls.length})
                    </h3>
                    {inquiries.videoCalls.length === 0 ? (
                      <p style={{ color: '#7d7465', fontSize: 13 }}>No video call bookings yet.</p>
                    ) : (
                      inquiries.videoCalls.map((v, i) => (
                        <div key={i} className="adm-inq-item">
                          <strong>{v.name}</strong> · <span style={{ color: '#6b6254' }}>{v.email}</span>
                          <div style={{ marginTop: 4, color: '#3b362e' }}>
                            {v.date} {v.timeSlot ? `at ${v.timeSlot}` : ''}{' '}
                            {v.category ? `· ${v.category}` : ''}
                          </div>
                          <div style={{ fontSize: 11, color: '#8b8273', marginTop: 4 }}>
                            {fmtDate(v.createdAt)}
                          </div>
                        </div>
                      ))
                    )}

                    <h3 style={{ marginTop: 26 }}>
                      <Mail size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                      Newsletter Subscribers ({inquiries.newsletter.length})
                    </h3>
                    {inquiries.newsletter.length === 0 ? (
                      <p style={{ color: '#7d7465', fontSize: 13 }}>No subscribers yet.</p>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {inquiries.newsletter.map((n, i) => (
                          <span key={i} className="adm-pipeline-pill" style={{ cursor: 'default' }}>
                            {typeof n === 'string' ? n : n.email}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="adm-toast"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            style={toast.isError ? { background: '#7d2020', borderColor: '#e0a2a2' } : undefined}
          >
            <CheckCircle2 size={16} />
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </>
  );
}

export default AdminDashboard;
