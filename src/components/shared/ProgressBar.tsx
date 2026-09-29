import { motion } from 'framer-motion';

export interface ProgressBarProps {
  value: number;
  ariaLabel: string;
  className?: string;
  indicatorClassName?: string;
}

export default function ProgressBar({
  value,
  ariaLabel,
  className = '',
  indicatorClassName = '',
}: ProgressBarProps) {
  const normalizedValue = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={normalizedValue}
      className={`h-2 overflow-hidden rounded-full bg-border/60 ${className}`}
    >
      <motion.div
        className={`h-full rounded-full bg-linear-to-r from-gold to-yellow-500 ${indicatorClassName}`}
        animate={{ width: `${normalizedValue}%` }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
    </div>
  );
}
