"use client";

import Scene from "./scenes/SpiralPines";

/**
 * Spiral Pines — a swirling emerald and violet night sky seen through pine
 * branches. Move the cursor to spin the vortices; tap for a shooting star.
 */
import type * as React from "react";

export default function SpiralPines({ className = "", paused = false, style }: { className?: string; paused?: boolean; style?: React.CSSProperties }) {
  return <Scene className={className} paused={paused} style={style} />;
}
