"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";

interface UnblurringWrapperProps {
  children: ReactNode;
  delay?: number;
  duration?: number;
}

/**
 * Wraps children cleanly; renders immediately when delay is 0 so hero paint is never stalled.
 */
const UnblurringWrapper = ({
  children,
  delay = 0,
  duration = 0.2,
}: UnblurringWrapperProps) => {
  if (delay <= 0) {
    return <div className="w-full h-full">{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(4px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ delay, duration, ease: "easeOut" }}
      className="w-full h-full"
    >
      {children}
    </motion.div>
  );
};

export default UnblurringWrapper;
