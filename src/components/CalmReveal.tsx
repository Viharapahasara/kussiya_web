/**
 * CalmReveal Animation Wrapper
 * ----------------------------
 * Gently reveals section content as it enters the viewport using
 * compositor-only properties (opacity + transform) and an unhurried cubic-bezier curve.
 * Re-animates smoothly when jumping between sections while ensuring tall mobile
 * blocks reveal cleanly as soon as any part enters the screen.
 */

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface CalmRevealProps {
  children: ReactNode;
  delay?: number;
  yOffset?: number;
  xOffset?: number;
  scaleFrom?: number;
  once?: boolean;
  className?: string;
}

export function CalmReveal({
  children,
  delay = 0,
  yOffset = 22,
  xOffset = 0,
  scaleFrom = 0.98,
  once = false,
  className = '',
}: CalmRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset, x: xOffset, scale: scaleFrom }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once, amount: 'some', margin: '0px 0px -32px 0px' }}
      transition={{
        duration: 0.7,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
