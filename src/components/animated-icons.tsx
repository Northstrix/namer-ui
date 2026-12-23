"use client";

import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
} from "react";
import { motion, useAnimation, useReducedMotion } from "framer-motion";

export interface CvIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

export interface AnimatedIconProps {
  size?: number;
  className?: string;
}

/**
 * Animated Hebrew Aleph (א) + Latin A language switcher icon (Kvish / AnimateIcons).
 * `.kv-no-mirror` prevents RTL layouts from flipping the glyphs horizontally.
 */
export function AnimatedLanguagesIcon({
  size = 22,
  className = "",
}: AnimatedIconProps) {
  return (
    <svg
      className={`hdr-icon kv-no-mirror ${className}`.trim()}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g className="li-dip">
        <path d="M3.24 3 12.39 13" />
        <path d="M11.91 3C11.89 6.56 10.51 8.62 7.41 7.55" />
        <path d="M3.04 13C2.95 8.01 4.75 7.14 6.17 7.08" />
      </g>
      <g className="li-hop">
        <path d="m22 22-5-10-5 10" />
        <path d="M14 18h6" />
      </g>
    </svg>
  );
}

/**
 * Animated GitHub Octocat icon (Kvish / AnimateIcons):
 * Waving tail hand every 5s + body stroke-dash redraw & pulse on hover/focus.
 */
export function AnimatedGithubIcon({
  size = 22,
  className = "",
}: AnimatedIconProps) {
  return (
    <svg
      className={`hdr-icon gh-svg kv-no-mirror ${className}`.trim()}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        className="gh-body"
        pathLength={1}
        d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"
      />
      <path className="gh-hand" d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export interface CvPipetteIconProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "color"> {
  size?: number;
  duration?: number;
  isAnimated?: boolean;
  color?: string;
  inheritAnimation?: boolean;
}

/**
 * Animated Pipette / Eyedropper icon (AnimateIcons / Kvish) with bulb squeeze & press pulse.
 */
export const CvPipetteIcon = forwardRef<CvIconHandle, CvPipetteIconProps>(
  (
    {
      onMouseEnter,
      onMouseLeave,
      className,
      size = 18,
      duration = 1,
      isAnimated = true,
      color,
      inheritAnimation = false,
      style,
      ...props
    },
    ref
  ) => {
    const controls = useAnimation();
    const reduced = useReducedMotion();
    const isControlledRef = useRef(false);
    isControlledRef.current = ref != null;
    const canAnimate = isAnimated && !reduced;

    const startAnimation = useCallback(() => {
      controls.start(canAnimate ? "animate" : "normal");
    }, [controls, canAnimate]);

    const stopAnimation = useCallback(() => {
      controls.start("normal");
    }, [controls]);

    useImperativeHandle(
      ref,
      () => ({ startAnimation, stopAnimation }),
      [startAnimation, stopAnimation]
    );

    const handleEnter = useCallback(
      (event: React.MouseEvent<HTMLSpanElement>) => {
        if (!inheritAnimation && !isControlledRef.current && canAnimate) {
          startAnimation();
        }
        onMouseEnter?.(event);
      },
      [inheritAnimation, canAnimate, startAnimation, onMouseEnter]
    );

    const handleLeave = useCallback(
      (event: React.MouseEvent<HTMLSpanElement>) => {
        if (!inheritAnimation && !isControlledRef.current) {
          stopAnimation();
        }
        onMouseLeave?.(event);
      },
      [inheritAnimation, stopAnimation, onMouseLeave]
    );

    const animationProps = !canAnimate
      ? { initial: "normal", animate: "normal" }
      : inheritAnimation && !isControlledRef.current
      ? {}
      : { initial: "normal", animate: controls };

    const animationKey = !canAnimate
      ? "still"
      : inheritAnimation && !isControlledRef.current
      ? "inherited"
      : "controlled";

    const pressVariants = {
      normal: { scale: 1 },
      animate: {
        scale: [1, 0.84, 1.04, 1],
        transition: {
          duration: 0.7 * duration,
          ease: "easeInOut" as const,
          times: [0, 0.35, 0.7, 1],
        },
      },
    };

    const bulbVariants = {
      normal: { scale: 1 },
      animate: {
        scale: [1, 1, 0.65, 1.1, 1],
        transition: {
          duration: 0.7 * duration,
          ease: "easeInOut" as const,
          times: [0, 0.25, 0.45, 0.75, 1],
        },
      },
    };

    return (
      <span
        className={`cv-animated-icon inline-flex items-center justify-center ${
          className ?? ""
        }`.trim()}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        {...props}
        style={{ color, flex: "none", lineHeight: 0, ...style }}
      >
        <motion.svg
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
          style={{ display: "block", overflow: "visible" }}
          key={animationKey}
          {...animationProps}
        >
          <motion.g
            variants={pressVariants}
            style={{
              transformBox: "view-box",
              originX: "2px",
              originY: "22px",
            }}
          >
            <path d="m12 9-8.414 8.414A2 2 0 0 0 3 18.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 3.828 21h1.344a2 2 0 0 0 1.414-.586L15 12" />
            <motion.path
              d="m18 9 .4.4a1 1 0 1 1-3 3l-3.8-3.8a1 1 0 1 1 3-3l.4.4 3.4-3.4a1 1 0 1 1 3 3z"
              variants={bulbVariants}
              style={{
                transformBox: "view-box",
                originX: "14px",
                originY: "10px",
              }}
            />
            <path d="m2 22 .414-.414" />
          </motion.g>
        </motion.svg>
      </span>
    );
  }
);

CvPipetteIcon.displayName = "CvPipetteIcon";
