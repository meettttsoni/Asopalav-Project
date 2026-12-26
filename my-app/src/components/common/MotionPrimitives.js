import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useInView,
  animate
} from 'framer-motion';
import { ArrowUp } from 'lucide-react';

export const LUXE_EASE = [0.22, 1, 0.36, 1];

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    restDelta: 0.001
  });

  return <motion.div className="scroll-progress-bar" style={{ scaleX }} />;
}

export function BackToTopButton() {
  const { scrollYProgress, scrollY } = useScroll();
  const [visible, setVisible] = useState(false);
  const pathLength = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  useEffect(() => {
    return scrollY.on('change', (latest) => {
      setVisible(latest > 480);
    });
  }, [scrollY]);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <motion.button
      className="back-to-top-btn"
      onClick={scrollTop}
      aria-label="Scroll back to top"
      initial={false}
      animate={{
        opacity: visible ? 1 : 0,
        scale: visible ? 1 : 0.85,
        pointerEvents: visible ? 'auto' : 'none'
      }}
      transition={{ duration: 0.25, ease: LUXE_EASE }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.94 }}
    >
      <svg className="btt-ring" viewBox="0 0 44 44">
        <circle className="btt-track" cx="22" cy="22" r="19" />
        <motion.circle
          className="btt-progress"
          cx="22"
          cy="22"
          r="19"
          style={{ pathLength }}
        />
      </svg>
      <ArrowUp size={16} strokeWidth={1.6} />
    </motion.button>
  );
}

export function Reveal({
  children,
  delay = 0,
  duration = 0.65,
  y = 22,
  className = '',
  once = true
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: 'some' }}
      transition={{ duration, delay, ease: LUXE_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function ImageReveal({
  children,
  delay = 0,
  duration = 0.85,
  className = ''
}) {
  return (
    <motion.div
      className={className}
      initial={{ clipPath: 'inset(10% 0% 0% 0%)', opacity: 0, scale: 1.04 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration, delay, ease: LUXE_EASE }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGroup({ children, className = '', stagger = 0.08, delay = 0 }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 'some' }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren: delay
          }
        }
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '', y = 24 }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.65, ease: LUXE_EASE }
        }
      }}
    >
      {children}
    </motion.div>
  );
}

export function ParallaxFrame({ children, className = '', offset = 36 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start']
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={`parallax-frame ${className}`}>
      <motion.div style={{ y }} className="parallax-inner">
        {children}
      </motion.div>
    </div>
  );
}

export function AnimatedCounter({ target, suffix = '', prefix = '', duration = 1.6 }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 'some' });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(0, target, {
      duration,
      ease: LUXE_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest))
    });
    return () => controls.stop();
  }, [isInView, target, duration]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

export function MarqueeBand({ items }) {
  const doubled = [...items, ...items];
  return (
    <div className="marquee-band" aria-hidden="true">
      <div className="marquee-track">
        {doubled.map((item, i) => (
          <span key={`${item}-${i}`} className="marquee-item">
            <span className="marquee-diamond" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function SectionHeading({ kicker, title, subtitle, align = 'center' }) {
  return (
    <Reveal className={`editorial-heading align-${align}`}>
      {kicker && <span className="editorial-kicker">{kicker}</span>}
      <div className="editorial-title-row">
        {align === 'center' && <span className="editorial-rule" />}
        <h2 className="editorial-title">{title}</h2>
        <span className="editorial-rule" />
      </div>
      {subtitle && <p className="editorial-subtitle">{subtitle}</p>}
    </Reveal>
  );
}
