import React from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, ArrowRight, Printer, FileText, Mail, MessageSquare } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { LUXE_EASE } from '../components/common/MotionPrimitives';
import { api } from '../services/api';
import { formatINR } from '../utils/catalog';

function ThankYou() {
  const navigate = useNavigate();
  const location = useLocation();
  const orderDetails = location.state?.orderDetails;
  const invoice = location.state?.invoice;
  const notifications = location.state?.notifications;
  const whatsappUrl = notifications?.sms?.whatsappShareUrl;

  const openPrintableBill = () => {
    if (!orderDetails?.orderNumber) {
      window.print();
      return;
    }
    window.open(api.getInvoiceHtmlUrl(orderDetails.orderNumber), '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <Navbar />
      <div className="thankyou-page">
        <motion.div
          className="thankyou-card"
          style={{ maxWidth: invoice ? 780 : 580, textAlign: 'left' }}
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: LUXE_EASE }}
        >
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <motion.div
              className="thankyou-icon"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.12 }}
            >
              <Check size={32} strokeWidth={1.8} />
            </motion.div>

            <span className="editorial-kicker" style={{ display: 'block' }}>
              Order Confirmed · Bill Generated
            </span>
            <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 38, fontWeight: 500, margin: '0 0 10px' }}>
              Thank You for Your Order
            </h1>
            <p style={{ fontSize: 14.5, color: 'var(--ink-soft)', margin: 0, lineHeight: 1.65 }}>
              Your order has been saved securely and your GST Tax Invoice is ready below.
            </p>
          </div>

          {/* Email & SMS Confirmation Status */}
          {orderDetails && (
            <div className="notif-status-grid">
              <div className="notif-status-card">
                <Mail size={16} strokeWidth={1.6} color="#07422d" />
                <div>
                  <strong>
                    {notifications?.email?.status === 'sent'
                      ? 'Invoice email sent'
                      : 'Invoice email prepared'}
                  </strong>
                  <span>
                    {orderDetails.email}
                    {notifications?.email?.status !== 'sent'
                      ? ' · Add SMTP keys in server/.env for live inbox delivery'
                      : ''}
                  </span>
                </div>
              </div>
              <div className="notif-status-card">
                <MessageSquare size={16} strokeWidth={1.6} color="#07422d" />
                <div>
                  <strong>
                    {notifications?.sms?.status === 'sent'
                      ? 'Confirmation SMS sent'
                      : notifications?.sms?.status === 'failed'
                      ? 'SMS blocked by Twilio trial'
                      : 'SMS confirmation prepared'}
                  </strong>
                  <span>
                    +91 {orderDetails.shippingAddress?.phone || ''}
                    {notifications?.sms?.status === 'failed'
                      ? ` · ${notifications.sms.reason}`
                      : notifications?.sms?.status !== 'sent'
                      ? ' · Add Twilio keys in server/.env or tap WhatsApp below'
                      : ''}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Full Server-Generated Tax Invoice / Bill */}
          {(invoice || orderDetails) && (
            <div className="invoice-preview-box">
              <div className="invoice-preview-head">
                <div>
                  <img
                    src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234"
                    alt="Asopalav"
                    style={{ height: 42, width: 'auto', display: 'block', marginBottom: 6 }}
                  />
                  <div style={{ fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--gold)' }}>
                    Tax Invoice · GSTIN {invoice?.seller?.gstin || '24AABCA1968G1Z5'}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 12.5, lineHeight: 1.6 }}>
                  {invoice?.invoiceNumber && (
                    <div><strong>Invoice #:</strong> {invoice.invoiceNumber}</div>
                  )}
                  <div><strong>Order #:</strong> #{orderDetails?.orderNumber}</div>
                  <div><strong>Date:</strong> {orderDetails?.orderDate}</div>
                </div>
              </div>

              {invoice?.customer && (
                <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', padding: '12px 0', borderBottom: '1px solid var(--line)', lineHeight: 1.6 }}>
                  <strong style={{ color: 'var(--ink)' }}>Billed &amp; Shipped To:</strong>{' '}
                  {invoice.customer.name} · {invoice.customer.address} · {invoice.customer.phone}
                </div>
              )}

              {invoice?.items && invoice.items.length > 0 && (
                <div className="invoice-table-wrap">
                  <table className="invoice-table">
                    <thead>
                      <tr>
                        <th>Garment</th>
                        <th style={{ textAlign: 'right' }}>Qty</th>
                        <th style={{ textAlign: 'right' }}>Base</th>
                        <th style={{ textAlign: 'right' }}>GST</th>
                        <th style={{ textAlign: 'right' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoice.items.map((item, idx) => (
                        <tr key={idx}>
                          <td data-label="Garment">
                            <strong>{item.title}</strong>
                            <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                              Size: {item.selectedSize || 'Free Size'}
                            </div>
                          </td>
                          <td data-label="Qty" style={{ textAlign: 'right' }}>{item.quantity}</td>
                          <td data-label="Base" style={{ textAlign: 'right' }}>{formatINR(item.lineBase, true)}</td>
                          <td data-label="GST (12%)" style={{ textAlign: 'right' }}>{formatINR(item.lineGst, true)}</td>
                          <td data-label="Total" style={{ textAlign: 'right' }}><strong>{formatINR(item.lineTotal, true)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="invoice-totals">
                {invoice?.summary ? (
                  <>
                    <div className="thankyou-row">
                      <span style={{ color: 'var(--ink-muted)' }}>Taxable Value</span>
                      <span>{formatINR(invoice.summary.baseSubtotal, true)}</span>
                    </div>
                    {invoice.summary.igst > 0 ? (
                      <div className="thankyou-row">
                        <span style={{ color: 'var(--ink-muted)' }}>IGST (12%)</span>
                        <span>{formatINR(invoice.summary.igst, true)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="thankyou-row">
                          <span style={{ color: 'var(--ink-muted)' }}>CGST (6%)</span>
                          <span>{formatINR(invoice.summary.cgst, true)}</span>
                        </div>
                        <div className="thankyou-row">
                          <span style={{ color: 'var(--ink-muted)' }}>SGST (6%)</span>
                          <span>{formatINR(invoice.summary.sgst, true)}</span>
                        </div>
                      </>
                    )}
                    {invoice.summary.discount > 0 && (
                      <div className="thankyou-row" style={{ color: 'var(--success)' }}>
                        <span>Discount ({invoice.summary.couponCode})</span>
                        <span>−{formatINR(invoice.summary.discount, true)}</span>
                      </div>
                    )}
                    <div className="thankyou-row">
                      <span style={{ color: 'var(--ink-muted)' }}>Shipping</span>
                      <span>
                        {invoice.summary.shippingFee === 0
                          ? 'Complimentary'
                          : formatINR(invoice.summary.shippingFee, true)}
                      </span>
                    </div>
                    <div className="thankyou-row" style={{ fontSize: 17, fontWeight: 600, paddingTop: 12 }}>
                      <span>Grand Total</span>
                      <span>{formatINR(invoice.summary.grandTotal, true)}</span>
                    </div>
                  </>
                ) : (
                  <div className="thankyou-row">
                    <span style={{ color: 'var(--ink-muted)' }}>Total Paid</span>
                    <strong>₹{orderDetails?.totalAmount}</strong>
                  </div>
                )}
                <div className="thankyou-row" style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  <span>Payment Method</span>
                  <span>{orderDetails?.paymentMethod}</span>
                </div>
              </div>
            </div>
          )}

          <div className="thankyou-actions-row">
            <button className="btn-atelier-primary" onClick={openPrintableBill}>
              <Printer size={15} />
              Print / Download Bill
            </button>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-atelier-outline"
              >
                <MessageSquare size={15} />
                Send on WhatsApp
              </a>
            )}
            <button className="btn-atelier-outline" onClick={() => navigate('/my-orders')}>
              <FileText size={15} />
              My Orders
            </button>
            <button className="btn-atelier-outline" onClick={() => navigate('/home')}>
              Continue Shopping
              <ArrowRight size={15} />
            </button>
          </div>

          <p style={{ marginTop: 22, fontSize: 12.5, color: 'var(--ink-muted)', textAlign: 'center' }}>
            Questions? <Link to="/contact" style={{ color: 'var(--maroon)' }}>Contact our concierge team</Link>
          </p>
        </motion.div>
      </div>
      <Footer />
    </>
  );
}

export default ThankYou;
