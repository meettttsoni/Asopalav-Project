import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Sparkles, RotateCcw } from 'lucide-react';
import { api } from '../../services/api';
import { formatINR } from '../../utils/catalog';
import { LUXE_EASE } from './MotionPrimitives';

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: 'Namaste! Welcome to **Asopalav**. I can help you find sarees, lehengas, salwar suits, or kurtis, share active coupon codes, store timings, or track an order.',
  products: [],
  quickReplies: ['Sarees under ₹4,000', 'Lehengas for wedding', 'Active coupon codes', 'Ahmedabad stores']
};

function renderFormattedText(text = '') {
  const lines = String(text).split('\n');
  return lines.map((line, li) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <span key={li} className="chat-line">
        {parts.map((part, pi) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={pi}>{part.slice(2, -2)}</strong>;
          }
          return <React.Fragment key={pi}>{part}</React.Fragment>;
        })}
        {li < lines.length - 1 && <br />}
      </span>
    );
  });
}

function ChatWidget() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState('concierge');
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 140);
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const sendMessage = async (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || sending) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await api.chat(
        text,
        nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text }))
      );
      if (res?.mode) setMode(res.mode);
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.reply || 'How else can I assist you today?',
          products: Array.isArray(res.products) ? res.products : [],
          quickReplies: Array.isArray(res.quickReplies) ? res.quickReplies : []
        }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: 'Sorry, I could not reach the concierge server right now. Please try again in a moment.',
          products: [],
          quickReplies: ['Sarees under ₹4,000', 'Active coupon codes']
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleProductClick = (product) => {
    setOpen(false);
    navigate(`/product/${product.id}`);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setInput('');
  };

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            className="chat-panel"
            aria-label="Asopalav Styling Concierge"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.28, ease: LUXE_EASE }}
          >
            <div className="chat-header">
              <div className="chat-header-id">
                <span className="chat-avatar">
                  <Sparkles size={15} strokeWidth={1.7} />
                </span>
                <div>
                  <h3>Asopalav Concierge</h3>
                  <span>
                    <i className="chat-online-dot" />
                    {mode === 'gemini' ? 'Powered by Gemini AI' : 'Styling & Order Assistant'}
                  </span>
                </div>
              </div>
              <div className="chat-header-actions">
                <button
                  type="button"
                  className="chat-icon-btn"
                  onClick={handleReset}
                  title="New conversation"
                  aria-label="Reset chat"
                >
                  <RotateCcw size={15} strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  className="chat-icon-btn"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                >
                  <X size={17} strokeWidth={1.7} />
                </button>
              </div>
            </div>

            <div className="chat-messages">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-bubble-row ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}
                >
                  <div className={`chat-bubble ${msg.role === 'user' ? 'user' : 'bot'}`}>
                    {renderFormattedText(msg.text)}
                  </div>

                  {msg.products && msg.products.length > 0 && (
                    <div className="chat-products-grid">
                      {msg.products.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          className="chat-prod-card"
                          onClick={() => handleProductClick(p)}
                        >
                          <img src={p.image} alt={p.title} />
                          <div className="chat-prod-meta">
                            <span className="chat-prod-title">{p.title}</span>
                            <span className="chat-prod-price">{formatINR(p.unitTotal)}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="chat-bubble-row is-bot">
                  <div className="chat-bubble bot chat-typing">
                    <span /><span /><span />
                  </div>
                </div>
              )}

              {!sending && lastAssistant?.quickReplies?.length > 0 && (
                <div className="chat-quick-replies">
                  {lastAssistant.quickReplies.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="chat-chip"
                      onClick={() => sendMessage(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form className="chat-input-bar" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="text"
                placeholder="Ask about sarees, offers, or order #..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
              />
              <button
                type="submit"
                className="chat-send-btn"
                disabled={sending || !input.trim()}
                aria-label="Send message"
              >
                <Send size={15} strokeWidth={1.7} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        className={`chat-launcher ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close concierge chat' : 'Open styling concierge chat'}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.94 }}
      >
        {open ? (
          <X size={20} strokeWidth={1.7} />
        ) : (
          <>
            <MessageSquare size={18} strokeWidth={1.7} />
            <span className="chat-launcher-label">Ask Stylist</span>
          </>
        )}
      </motion.button>
    </>
  );
}

export default ChatWidget;
