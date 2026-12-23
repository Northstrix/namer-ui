"use client";

import React, { useId, useState } from "react";
import {
  DEFAULT_BADGE_COLORS,
  NAMER_BADGE_GLYPH_PATHS,
  NAMER_BADGE_VIEWBOX,
  normalizeGradientStops,
  resolveBadgeDirection,
  resolveLogoBoxBackground,
  resolveLogoBoxBorder,
  sanitizeBadgeHref,
} from "./badgeHtmlUtils";

const BADGE_FLIP_CSS = `
.namer-badge-flip-wrapper {
  position: relative;
  display: block;
  perspective: 108px;
}
.namer-badge-flip-wrapper > span {
  display: block;
}
.namer-badge-flip-wrapper > span:nth-of-type(2) {
  position: absolute;
  top: 0;
  inset-inline-start: 0;
}
.namer-badge-flip-text {
  font-style: normal;
  display: inline-block;
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
  will-change: transform, opacity;
  transition:
    transform 0.55s cubic-bezier(0.645, 0.045, 0.355, 1),
    opacity 0.35s linear 0.2s;
}
.namer-badge-flip-wrapper > span:nth-of-type(1) .namer-badge-flip-text {
  transform-origin: top;
  opacity: 1;
  transform: rotateX(0deg);
}
.namer-badge-flip-wrapper > span:nth-of-type(2) .namer-badge-flip-text {
  opacity: 0;
  transform: rotateX(-90deg) scaleX(0.9) translate3d(0, 10px, 0);
  transform-origin: bottom;
}
.namer-badge-card:hover .namer-badge-flip-wrapper > span:nth-of-type(1) .namer-badge-flip-text,
.namer-badge-card:focus-visible .namer-badge-flip-wrapper > span:nth-of-type(1) .namer-badge-flip-text {
  opacity: 0;
  transform: rotateX(90deg) scaleX(0.9) translate3d(0, -10px, 0);
}
.namer-badge-card:hover .namer-badge-flip-wrapper > span:nth-of-type(2) .namer-badge-flip-text,
.namer-badge-card:focus-visible .namer-badge-flip-wrapper > span:nth-of-type(2) .namer-badge-flip-text {
  opacity: 1;
  transform: rotateX(0deg) scaleX(1) translateZ(0);
  transition:
    transform 0.75s cubic-bezier(0.645, 0.045, 0.355, 1),
    opacity 0.35s linear 0.3s;
}
@media (prefers-reduced-motion: reduce) {
  .namer-badge-flip-text {
    transition: none;
  }
  .namer-badge-card:hover .namer-badge-flip-wrapper > span:nth-of-type(1) .namer-badge-flip-text,
  .namer-badge-card:focus-visible .namer-badge-flip-wrapper > span:nth-of-type(1) .namer-badge-flip-text {
    opacity: 1;
    transform: none;
  }
  .namer-badge-card:hover .namer-badge-flip-wrapper > span:nth-of-type(2) .namer-badge-flip-text,
  .namer-badge-card:focus-visible .namer-badge-flip-wrapper > span:nth-of-type(2) .namer-badge-flip-text {
    opacity: 0;
  }
}
`;

export interface BadgeHtmlProps {
  /** Primary caption displayed above the logo + brand title row (default: "Powered by" / "מופעל על ידי" in RTL) */
  topText?: string;
  /** Bold main title displayed beside the logo container (default: "Namer UI") */
  bottomText?: string;
  /** Switches badge layout, text alignment, gradient flow, and optional arrow cleanly between LTR and RTL */
  isRTL?: boolean;
  /** Uses compact mobile-style padding ("8px 16px 16px 16px") instead of full ("16px 24px 24px 24px") */
  compact?: boolean;
  /** Enables the 3D perspective flip hover animation on the badge title (default: true) */
  animateFlip?: boolean;
  /** Optional custom ReactNode rendered inside the logo area (accepts SVGs, icons, React components, etc.) */
  customLogo?: React.ReactNode;
  /** Optional alias for customLogo allowing JSX children inside the logo area */
  children?: React.ReactNode;
  /** Optional image URL (PNG, WebP, SVG file) displayed inside the logo area */
  logoSrc?: string;
  /** Accessible alt text when logoSrc is used */
  logoAlt?: string;
  /** Logo container background mode: 3-stop Namer gradient ("gradient", default) or monochrome solid ("solid") */
  logoBackgroundMode?: "gradient" | "solid";
  /** Optional angle override in degrees for the logo background gradient */
  logoGradientAngle?: number;
  /** Programmatic Namer SVG render mode: solid white inscription on gradient bg ("solid", default), "gradient", or "outline" */
  logoSvgMode?: "solid" | "gradient" | "outline";
  /** Three-stop gradient array for the logo background / programmatic Namer vector mark */
  logoGradientColors?: [string, string, string] | string[];
  /** Solid monochrome fill color when logoSvgMode === "solid" (default: "#ffffff") */
  logoSvgColor?: string;
  /** Resting outer badge background color (default: "#111111") */
  backgroundColor?: string;
  /** Hovered outer badge background color (default: "#141414") */
  hoverBackgroundColor?: string;
  /** Resting outer badge border color (default: "#242424") */
  borderColor?: string;
  /** Hovered outer badge border color (default: "#303030") */
  hoverBorderColor?: string;
  /** Resting outer badge border width */
  borderWidth?: string | number;
  /** Outer badge corner radius (default: "12px") */
  borderRadius?: string;
  /** Outer badge internal padding override */
  padding?: string;
  /** Space between logo container, title, and optional trailing arrow (default: "12px") */
  gap?: string;
  /** Top caption resting text color (default: "#a1a1aa") */
  topTextColor?: string;
  /** Top caption hovered text color (default: "#e1e1e1") */
  hoverTopTextColor?: string;
  /** Bottom brand title resting text color (default: "#f5f5f5") */
  bottomTextColor?: string;
  /** Bottom brand title hovered text color (default: "#ffffff") */
  hoverBottomTextColor?: string;
  /** Top caption font size (default: "12px") */
  topFontSize?: string;
  /** Bottom title font size (default: "16px") */
  bottomFontSize?: string;
  /** Top caption font weight */
  topFontWeight?: number | string;
  /** Bottom title font weight */
  bottomFontWeight?: number | string;
  /** Width & height (square) of the logo container in CSS pixels (default: 32) */
  logoSize?: number;
  /** Padding inside the logo container (default: "5px") */
  logoPadding?: string;
  /** Logo area background fill when logoBackgroundMode === "solid" */
  logoBackgroundColor?: string;
  /** Hovered logo area background fill when logoBackgroundMode === "solid" */
  hoverLogoBackgroundColor?: string;
  /** Corner radius of the logo area (default: "8px") */
  logoBorderRadius?: string;
  /** Optional outline/border width around the logo area (default: "0px") */
  logoOutlineWidth?: string | number;
  /** Optional resting outline/border color around the logo area */
  logoOutlineColor?: string;
  /** Optional hovered outline/border color around the logo area */
  hoverLogoOutlineColor?: string;
  /** Optional trailing arrow indicator next to title (default: false) */
  showArrow?: boolean;
  /** Trailing arrow resting color */
  arrowColor?: string;
  /** Trailing arrow hovered color */
  hoverArrowColor?: string;
  /** Optional destination URL (renders an <a> badge) */
  href?: string;
  /** Link target attribute when href is set (default: "_blank") */
  target?: string;
  /** Link rel attribute when href is set */
  rel?: string;
  /** Optional click handler */
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  /** Optional extra CSS class */
  className?: string;
  /** Optional custom inline style overrides */
  style?: React.CSSProperties;
}

export default function BadgeHtml({
  topText,
  bottomText,
  isRTL = false,
  compact = false,
  animateFlip = true,
  customLogo,
  children,
  logoSrc,
  logoAlt = "Badge emblem",
  logoBackgroundMode = "gradient",
  logoGradientAngle,
  logoSvgMode = "solid",
  logoGradientColors = DEFAULT_BADGE_COLORS.logoGradientColors,
  logoSvgColor = DEFAULT_BADGE_COLORS.logoSvgColor,
  backgroundColor = DEFAULT_BADGE_COLORS.backgroundColor,
  hoverBackgroundColor = DEFAULT_BADGE_COLORS.hoverBackgroundColor,
  borderColor = DEFAULT_BADGE_COLORS.borderColor,
  hoverBorderColor = DEFAULT_BADGE_COLORS.hoverBorderColor,
  borderWidth = "1px",
  borderRadius = "12px",
  padding,
  gap = "12px",
  topTextColor = DEFAULT_BADGE_COLORS.topTextColor,
  hoverTopTextColor = DEFAULT_BADGE_COLORS.hoverTopTextColor,
  bottomTextColor = DEFAULT_BADGE_COLORS.bottomTextColor,
  hoverBottomTextColor = DEFAULT_BADGE_COLORS.hoverBottomTextColor,
  topFontSize = "12px",
  bottomFontSize = "16px",
  topFontWeight = 400,
  bottomFontWeight = 700,
  logoSize = 32,
  logoPadding = "5px",
  logoBackgroundColor = DEFAULT_BADGE_COLORS.logoBackgroundColor,
  hoverLogoBackgroundColor = DEFAULT_BADGE_COLORS.hoverLogoBackgroundColor,
  logoBorderRadius = "8px",
  logoOutlineWidth = "0px",
  logoOutlineColor = DEFAULT_BADGE_COLORS.logoOutlineColor,
  hoverLogoOutlineColor = DEFAULT_BADGE_COLORS.hoverLogoOutlineColor,
  showArrow = false,
  arrowColor,
  hoverArrowColor,
  href,
  target = "_blank",
  rel = "noopener noreferrer",
  onClick,
  className = "",
  style,
}: BadgeHtmlProps) {
  const [hovered, setHovered] = useState(false);
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `namer-badge-grad-${rawId}`;

  const dirMetrics = resolveBadgeDirection(isRTL, logoGradientAngle);
  const safeHref = sanitizeBadgeHref(href);
  const stops = normalizeGradientStops(logoGradientColors);

  const resolvedTopText = topText ?? (isRTL ? "מופעל על ידי" : "Powered by");
  const resolvedBottomText = bottomText ?? "Namer UI";

  const activeBg = hovered ? hoverBackgroundColor : backgroundColor;
  const activeBorder = hovered ? hoverBorderColor : borderColor;
  const activeTopColor = hovered ? hoverTopTextColor : topTextColor;
  const activeBottomColor = hovered ? hoverBottomTextColor : bottomTextColor;
  const activeLogoBg = hovered ? hoverLogoBackgroundColor : logoBackgroundColor;
  const activeLogoOutline = hovered ? hoverLogoOutlineColor : logoOutlineColor;
  const activeArrowColor = hovered
    ? hoverArrowColor ?? hoverBottomTextColor
    : arrowColor ?? topTextColor;

  const resolvedBorderWidth =
    typeof borderWidth === "number" ? `${borderWidth}px` : borderWidth;
  const resolvedPadding =
    padding ?? (compact ? "8px 16px 16px 16px" : "16px 24px 24px 24px");

  const resolvedLogoBackground = resolveLogoBoxBackground({
    mode: logoBackgroundMode,
    solidColor: activeLogoBg,
    gradientColors: stops,
    angle: dirMetrics.gradientAngle,
  });

  const containerStyle: React.CSSProperties = {
    display: "inline-flex",
    flexDirection: "column",
    padding: resolvedPadding,
    maxWidth: "max-content",
    direction: dirMetrics.dir,
    textAlign: dirMetrics.textAlign,
    backgroundColor: activeBg,
    border: `${resolvedBorderWidth} solid ${activeBorder}`,
    borderRadius,
    textDecoration: "none",
    cursor: safeHref || onClick ? "pointer" : "default",
    userSelect: "none",
    WebkitUserSelect: "none",
    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    boxSizing: "border-box",
    ...style,
  };

  const logoBoxStyle: React.CSSProperties = {
    width: `${logoSize}px`,
    height: `${logoSize}px`,
    minWidth: `${logoSize}px`,
    minHeight: `${logoSize}px`,
    padding: logoPadding,
    borderRadius: logoBorderRadius,
    background: resolvedLogoBackground,
    border: resolveLogoBoxBorder(logoOutlineWidth, activeLogoOutline),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    overflow: "hidden",
    boxSizing: "border-box",
    transition: "border-color 0.3s ease, background-color 0.3s ease",
  };

  const renderLogoSlot = () => {
    const injectedNode = customLogo ?? children;
    if (injectedNode) {
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
          }}
        >
          {injectedNode}
        </span>
      );
    }

    if (logoSrc) {
      return (
        <img
          src={logoSrc}
          alt={logoAlt}
          draggable={false}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            display: "block",
            borderRadius: "inherit",
          }}
        />
      );
    }

    const svgFill =
      logoSvgMode === "gradient"
        ? `url(#${gradId})`
        : logoSvgMode === "solid"
          ? logoSvgColor
          : "none";

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={NAMER_BADGE_VIEWBOX}
        role="img"
        aria-label="Namer UI monogram"
        data-testid="badge-html-programmatic-svg"
        style={{
          width: "100%",
          height: "auto",
          display: "block",
        }}
      >
        {logoSvgMode !== "solid" && (
          <defs>
            <linearGradient
              id={gradId}
              x1={dirMetrics.gradientX1}
              y1="0%"
              x2={dirMetrics.gradientX2}
              y2="100%"
            >
              <stop offset="0%" stopColor={stops[0]} />
              <stop offset="50%" stopColor={stops[1]} />
              <stop offset="100%" stopColor={stops[2]} />
            </linearGradient>
          </defs>
        )}
        <g>
          {NAMER_BADGE_GLYPH_PATHS.map((glyph) => (
            <path
              key={glyph.id}
              d={glyph.d}
              fill={svgFill}
              stroke={logoSvgMode === "outline" ? logoSvgColor : undefined}
              strokeWidth={logoSvgMode === "outline" ? 10 : undefined}
              strokeLinejoin="round"
            />
          ))}
        </g>
      </svg>
    );
  };

  const titleLabelStyle: React.CSSProperties = {
    fontSize: bottomFontSize,
    fontWeight: bottomFontWeight,
    color: activeBottomColor,
    lineHeight: 1.25,
    letterSpacing: isRTL ? "0em" : "-0.01em",
    whiteSpace: "nowrap",
    display: "block",
    transition: "color 0.3s ease",
  };

  const innerContent = (
    <>
      {resolvedTopText ? (
        <span
          style={{
            fontSize: topFontSize,
            fontWeight: topFontWeight,
            color: activeTopColor,
            lineHeight: 1.35,
            marginBottom: "8px",
            display: "block",
            transition: "color 0.3s ease",
            whiteSpace: "nowrap",
          }}
        >
          {resolvedTopText}
        </span>
      ) : null}

      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "flex-start",
          gap,
        }}
      >
        <span style={logoBoxStyle} data-testid="badge-html-logo-area">
          {renderLogoSlot()}
        </span>

        {animateFlip ? (
          <span className="namer-badge-flip-wrapper">
            <span>
              <em className="namer-badge-flip-text">
                <span style={titleLabelStyle}>{resolvedBottomText}</span>
              </em>
            </span>
            <span aria-hidden="true">
              <em className="namer-badge-flip-text">
                <span style={titleLabelStyle}>{resolvedBottomText}</span>
              </em>
            </span>
          </span>
        ) : (
          <span style={titleLabelStyle}>{resolvedBottomText}</span>
        )}

        {showArrow && (
          <span
            aria-hidden="true"
            data-testid="badge-html-arrow"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              color: activeArrowColor,
              marginInlineStart: "2px",
              transform: `scaleX(${dirMetrics.arrowScaleX})`,
              transition: "color 0.3s ease",
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 17L17 7" />
              <path d="M8 7h9v9" />
            </svg>
          </span>
        )}
      </div>
    </>
  );

  const sharedEvents = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: () => setHovered(true),
    onBlur: () => setHovered(false),
  };

  const combinedClass = `namer-badge-card ${className}`.trim();

  return (
    <>
      {safeHref ? (
        <a
          href={safeHref}
          target={target}
          rel={rel}
          onClick={onClick}
          dir={dirMetrics.dir}
          data-testid="badge-html-root"
          className={combinedClass}
          style={containerStyle}
          {...sharedEvents}
        >
          {innerContent}
        </a>
      ) : onClick ? (
        <button
          type="button"
          onClick={onClick}
          dir={dirMetrics.dir}
          data-testid="badge-html-root"
          className={combinedClass}
          style={containerStyle}
          {...sharedEvents}
        >
          {innerContent}
        </button>
      ) : (
        <div
          dir={dirMetrics.dir}
          data-testid="badge-html-root"
          className={combinedClass}
          style={containerStyle}
          {...sharedEvents}
        >
          {innerContent}
        </div>
      )}
      {animateFlip && <style>{BADGE_FLIP_CSS}</style>}
    </>
  );
}
