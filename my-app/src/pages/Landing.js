import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Video } from 'lucide-react';
import { LUXE_EASE } from '../components/common/MotionPrimitives';

function Landing() {
  return (
    <div className="landing-editorial">
      <div className="landing-left">
        <motion.div
          className="landing-top-row"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: LUXE_EASE }}
        >
          <img
            src="https://asopalav.in/cdn/shop/files/Asopalav-logo-leaf1_300x.png?v=1748939234"
            alt="Asopalav"
            className="landing-logo"
          />
          <span className="landing-est">Est. 1968 · Gujarat</span>
        </motion.div>

        <div className="landing-center-copy">
          <motion.span
            className="landing-kicker"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: LUXE_EASE }}
          >
            House of Indian Couture
          </motion.span>
          <motion.h1
            className="landing-title"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease: LUXE_EASE }}
          >
            Crafted in
            <br />
            <em>Silk, Zari</em> &amp;
            <br />
            Timeless Tradition
          </motion.h1>
          <motion.p
            className="landing-desc"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.28, ease: LUXE_EASE }}
          >
            From Ratanpole’s founding looms to bridal wardrobes around the world — step into our collection of handwoven sarees, ceremonial lehengas, salwar suits, and modern kurtis.
          </motion.p>
          <motion.div
            className="landing-actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.36, ease: LUXE_EASE }}
          >
            <Link to="/home" className="btn-atelier-primary">
              Enter the Boutique
              <ArrowRight size={15} strokeWidth={1.6} />
            </Link>
            <Link to="/book-video-call" className="btn-atelier-outline">
              <Video size={15} strokeWidth={1.6} />
              Book Video Call
            </Link>
          </motion.div>
        </div>

        <motion.div
          className="landing-bottom-meta"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.5 }}
        >
          <span>Ahmedabad</span>
          <span>Vadodara</span>
          <span>Worldwide Video Styling</span>
        </motion.div>
      </div>

      <div className="landing-right">
        <div className="landing-col">
          <motion.div
            className="landing-photo-frame"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: LUXE_EASE }}
          >
            <img
              src="https://asopalav.in/cdn/shop/files/PSAGH1995_33139333-fbfe-4f20-850d-28ff00f0cdbc_1370x.jpg?v=1757058191"
              alt="Silk Saree"
            />
          </motion.div>
          <motion.div
            className="landing-photo-frame"
            style={{ maxHeight: 240 }}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.32, ease: LUXE_EASE }}
          >
            <img
              src="https://asopalav.in/cdn/shop/files/PKRTGI1819_2fedc86d-f1e3-4d4e-bee6-a7151d16ab0b_1370x.jpg?v=1758805329"
              alt="Artisan Kurti"
            />
          </motion.div>
        </div>

        <div className="landing-col" style={{ paddingTop: 42 }}>
          <motion.div
            className="landing-photo-frame"
            style={{ maxHeight: 240 }}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.24, ease: LUXE_EASE }}
          >
            <img
              src="https://asopalav.in/cdn/shop/files/PCCGI1640_7a27c518-899e-4656-907e-383dddf5b6d2_1370x.jpg?v=1758805324"
              alt="Salwar Suit"
            />
          </motion.div>
          <motion.div
            className="landing-photo-frame"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.4, ease: LUXE_EASE }}
          >
            <img
              src="https://asopalav.in/cdn/shop/files/PSKDGI1563_6f07fa36-81a2-4658-8adb-045cbe5e3ac5_1370x.jpg?v=1758805564"
              alt="Bridal Lehenga"
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default Landing;
