import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import './styles/atelier.css';
import './styles/pages.css';
import './styles/asopalav-in.css';
import './styles/admin.css';

import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { QuickViewProvider } from './context/QuickViewContext';

import { ScrollProgressBar, BackToTopButton } from './components/common/MotionPrimitives';
import ChatWidget from './components/common/ChatWidget';

import Landing from './pages/Landing';
import Home from './pages/Home';
import CategoryPage from './pages/CategoryPage';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import ThankYou from './pages/ThankYou';
import MyOrders from './pages/MyOrders';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import ContactUs from './pages/ContactUs';
import BookVideoCall from './pages/BookVideoCall';
import StoresPage from './pages/StoresPage';
import AdminDashboard from './pages/AdminDashboard';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <QuickViewProvider>
              <ScrollToTop />
              <ScrollProgressBar />
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/signin" element={<SignIn />} />
                <Route path="/signup" element={<SignUp />} />
                <Route path="/home" element={<Home />} />
                <Route path="/category/:slug" element={<CategoryPage />} />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/thank-you" element={<ThankYou />} />
                <Route path="/my-orders" element={<MyOrders />} />
                <Route path="/contact" element={<ContactUs />} />
                <Route path="/book-video-call" element={<BookVideoCall />} />
                <Route path="/stores" element={<StoresPage />} />
                <Route path="/stores/:id" element={<StoresPage />} />
                <Route path="/admin" element={<AdminDashboard />} />
              </Routes>
              <BackToTopButton />
              <ChatWidget />
            </QuickViewProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
