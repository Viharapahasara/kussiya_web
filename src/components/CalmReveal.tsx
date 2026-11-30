/**
 * CalmReveal Animation Wrapper
 * ----------------------------
 * Gently reveals section content as it enters the viewport using
 * compositor-only properties (opacity + transform) and an unhurried cubic-bezier curve.
 */

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface CalmRevealProps {
  children: ReactNode;
  delay?: number;
  yOffset?: number;
  className?: string;
}

export function CalmReveal({
  children,
  delay = 0,
  yOffset = 18,
  className = '',
}: CalmRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.65,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
