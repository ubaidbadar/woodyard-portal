import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface FloatingElementProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
  x?: string | number;
  y?: string | number;
  className?: string;
}

export default function FloatingElement({
  children,
  delay = 0,
  duration = 4,
  x,
  y,
  className = ''
}: FloatingElementProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.8, type: "spring" }}
      className={`absolute hidden md:flex ${className}`}
      style={{ left: x, top: y }}
    >
      <motion.div
        animate={{ y: [0, -15, 0] }}
        transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
        className="bg-surface/60 backdrop-blur-md shadow-xl shadow-accent/10 border border-surface/50 rounded-card p-4 flex items-center justify-center text-accent"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
