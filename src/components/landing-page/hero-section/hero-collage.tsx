"use client";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface HeroCardConfig {
  id: string | number;
  element: React.ReactNode;
  width: number | string;
  height: number | string;
  style: React.CSSProperties;
  zIndex?: number;
  borderRadius?: string | number;
  animationDuration?: string;
  outline?: boolean;
  outlineColor?: string;
}

interface HeroCollageProps extends React.HTMLAttributes<HTMLDivElement> {
  cards: HeroCardConfig[];
  outlineDisabled?: boolean;
  isRTL?: boolean;
  defaultOutlineColor?: string;
}

const DESIGN_WIDTH = 660;
const DESIGN_HEIGHT = 600;

const HeroCollage = React.forwardRef<HTMLDivElement, HeroCollageProps>(
  (
    {
      className,
      cards,
      outlineDisabled = true,
      isRTL = false,
      defaultOutlineColor = "var(--hovered-border)",
      ...props
    },
    ref
  ) => {
    const outerRef = useRef<HTMLDivElement | null>(null);
    const [scale, setScale] = useState(1);

    useEffect(() => {
      const el = outerRef.current;
      if (!el) return;
      const updateScale = () => {
        const w = el.clientWidth;
        if (w > 0 && w < DESIGN_WIDTH) {
          setScale(Math.max(0.48, w / DESIGN_WIDTH));
        } else {
          setScale(1);
        }
      };
      updateScale();
      const observer = new ResizeObserver(updateScale);
      observer.observe(el);
      return () => observer.disconnect();
    }, []);

    const scaledHeight = Math.round(DESIGN_HEIGHT * scale);

    return (
      <>
        <style>{`
          @keyframes namer-hero-float {
            0%   { transform: translate3d(0, 0px, 0); box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.35); }
            50%  { transform: translate3d(0, -10px, 0); box-shadow: 0 32px 58px -14px rgba(0, 0, 0, 0.42); }
            100% { transform: translate3d(0, 0px, 0); box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.35); }
          }
        `}</style>
        <section
          ref={ref}
          className={cn("relative w-full font-sans overflow-visible", className)}
          {...props}
        >
          <div
            ref={outerRef}
            className="relative flex w-full items-center justify-center overflow-visible"
            style={{ height: `${scaledHeight}px` }}
          >
            <div
              className="relative flex-shrink-0"
              style={{
                width: `${DESIGN_WIDTH}px`,
                height: `${DESIGN_HEIGHT}px`,
                transform: scale < 1 ? `scale(${scale})` : undefined,
                transformOrigin: "center center",
              }}
            >
              {cards.map((card, idx) => {
                const cardOutlineActive = !outlineDisabled && !!card.outline;
                const outlineStroke = card.outlineColor || defaultOutlineColor;

                return (
                  <div
                    key={card.id || idx}
                    style={{
                      position: "absolute",
                      zIndex: card.zIndex || 1,
                      ...card.style,
                    }}
                  >
                    <div
                      className="shadow-2xl overflow-hidden bg-surface-base"
                      style={{
                        width: card.width,
                        height: card.height,
                        borderRadius: card.borderRadius || "8px",
                        animation: `namer-hero-float ${
                          card.animationDuration || "6s"
                        } ease-in-out infinite`,
                        willChange: "transform",
                        boxShadow: cardOutlineActive
                          ? `0 0 0 8px ${outlineStroke}, 0 24px 48px -12px rgba(0, 0, 0, 0.45)`
                          : undefined,
                      }}
                    >
                      {card.element}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </>
    );
  }
);

HeroCollage.displayName = "HeroCollage";
export { HeroCollage };
