'use client';
import React, { ReactNode, useEffect, useRef, useState } from 'react';

export interface RefinedChronicleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  backgroundColor?: string;
  hoverBackgroundColor?: string;
  textColor?: string;
  hoverTextColor?: string;
  borderColor?: string;
  hoverBorderColor?: string;
  borderWidth?: string | number;
  borderVisible?: boolean;
  hoverBorderVisible?: boolean;
  borderRadius?: string | number;
  fontSize?: string | number;
  fontWeight?: number | string;
  buttonHeight?: string | number;
  padding?: string;
  iconSize?: number;
  iconStrokeWidth?: number;
  iconTextGap?: string | number;
  isRTL?: boolean;
  width?: string | number;
  disabled?: boolean;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
}

function separateContent(children: ReactNode): ReactNode[] {
  if (typeof children === 'string' || typeof children === 'number') return [children];
  if (Array.isArray(children)) return children;
  if (React.isValidElement(children)) return [children];
  return [children];
}

const RefinedChronicleButton = React.forwardRef<HTMLElement, RefinedChronicleButtonProps>(
  (
    {
      children,
      variant = 'default',
      size = 'default',
      backgroundColor = '#fafafa',
      hoverBackgroundColor = '#00a7fa',
      textColor = '#0a0a0a',
      hoverTextColor = '#fff',
      borderColor = '#cccccc',
      hoverBorderColor = '#999999',
      borderWidth = 1,
      borderVisible = false,
      hoverBorderVisible = false,
      borderRadius = 8,
      fontSize = '1rem',
      fontWeight = 500,
      buttonHeight = '2.5rem',
      padding = '0.75rem 1.5rem',
      iconSize = 18,
      iconStrokeWidth = 2,
      iconTextGap = '0.5rem',
      isRTL = false,
      width = 'auto',
      disabled = false,
      href,
      target,
      rel,
      className,
      onClick,
      ...props
    },
    ref
  ) => {
    const internalRef = useRef<HTMLElement | null>(null);
    const buttonRef = (ref as React.RefObject<HTMLElement>) || internalRef;
    const [isHovered, setIsHovered] = useState(false);

    const contentChildren = separateContent(children);
    const buttonClasses = `RefinedchronicleButton variant-${variant} ${
      size !== 'default' ? `size-${size}` : ''
    } ${className ?? ''}`;

    const gapValue = typeof iconTextGap === 'number' ? `${iconTextGap}px` : iconTextGap;
    const showBorder = borderVisible || variant === 'outline';
    const showHoverBorder = hoverBorderVisible || variant === 'outline';

    const resolvedBorder = showBorder
      ? `${typeof borderWidth === 'number' ? borderWidth + 'px' : borderWidth} solid ${borderColor}`
      : '0px solid transparent';
    const resolvedHoverBorderColor = showHoverBorder ? hoverBorderColor : 'transparent';

    const resolvedFontSize =
      typeof fontSize === 'number'
        ? `${fontSize}px`
        : typeof fontSize === 'string'
        ? fontSize
        : '1rem';

    const resolvedHeight =
      size === 'lg'
        ? '2.75rem'
        : size === 'sm'
        ? '2.25rem'
        : typeof buttonHeight === 'number'
        ? `${buttonHeight}px`
        : buttonHeight;

    const baseStyle: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: gapValue,
      lineHeight: 1,
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.6 : 1,
      borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
      backgroundColor: isHovered && !disabled ? hoverBackgroundColor || backgroundColor : backgroundColor,
      color: isHovered && !disabled ? hoverTextColor || textColor : textColor,
      border: resolvedBorder,
      borderColor:
        isHovered && !disabled
          ? showHoverBorder
            ? resolvedHoverBorderColor
            : 'transparent'
          : showBorder
          ? borderColor
          : 'transparent',
      fontSize: resolvedFontSize,
      fontWeight,
      height: resolvedHeight,
      padding,
      transition:
        'background-color 0.25s ease-in-out, color 0.25s ease-in-out, border-color 0.25s ease-in-out, opacity 0.25s ease-in-out, transform 0.25s ease-in-out',
      direction: isRTL ? 'rtl' : 'ltr',
      userSelect: 'none',
      overflow: 'hidden',
      position: 'relative',
      width: typeof width === 'number' ? `${width}px` : width,
      textDecoration: 'none',
      whiteSpace: 'nowrap',
    };

    const baseEmStyle: React.CSSProperties = {
      fontStyle: 'normal',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: gapValue,
      fontSize: 'inherit',
      fontWeight: 'inherit',
      lineHeight: 'inherit',
      whiteSpace: 'nowrap',
      willChange: 'transform, opacity',
    };

    const frontEmStyle: React.CSSProperties = {
      ...baseEmStyle,
      transformOrigin: 'top',
      opacity: isHovered && !disabled ? 0 : 1,
      transform:
        isHovered && !disabled
          ? 'rotateX(90deg) scaleX(0.9) translate3d(0, -10px, 0)'
          : 'rotateX(0deg)',
      transition:
        'color 0.3s ease-in-out, transform 0.55s cubic-bezier(0.645, 0.045, 0.355, 1), opacity 0.35s linear 0.1s',
    };

    const backEmStyle: React.CSSProperties = {
      ...baseEmStyle,
      transformOrigin: 'bottom',
      opacity: isHovered && !disabled ? 1 : 0,
      transform:
        isHovered && !disabled
          ? 'rotateX(0deg) scaleX(1) translateZ(0)'
          : 'rotateX(-90deg) scaleX(0.9) translate3d(0, 10px, 0)',
      transition:
        isHovered && !disabled
          ? 'color 0.3s ease-in-out, transform 0.7s cubic-bezier(0.645, 0.045, 0.355, 1), opacity 0.35s linear 0.15s'
          : 'color 0.3s ease-in-out, transform 0.55s cubic-bezier(0.645, 0.045, 0.355, 1), opacity 0.2s linear',
    };

    useEffect(() => {
      if (disabled) setIsHovered(false);
    }, [disabled]);

    const renderChildrenWithKey = (suffix: string) =>
      contentChildren.map((child, i) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{ style?: React.CSSProperties }>,
              {
                key: `${i}-${suffix}`,
                style: {
                  ...((child.props as { style?: React.CSSProperties })?.style || {}),
                },
              }
            )
          : child
      );

    const innerContent =
      variant === 'default' ? (
        <span
          className="flip-wrapper"
          style={{
            position: 'relative',
            display: 'inline-block',
            perspective: '108px',
          }}
        >
          <span style={{ display: 'block' }}>
            <em style={frontEmStyle}>{renderChildrenWithKey('front')}</em>
          </span>
          <span
            aria-hidden="true"
            style={{
              display: 'block',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
            }}
          >
            <em style={backEmStyle}>{renderChildrenWithKey('back')}</em>
          </span>
        </span>
      ) : (
        <span style={baseEmStyle}>{renderChildrenWithKey('single')}</span>
      );

    return href ? (
      <a
        href={disabled ? undefined : href}
        target={target}
        rel={rel}
        ref={buttonRef as React.RefObject<HTMLAnchorElement>}
        className={buttonClasses}
        style={baseStyle}
        aria-disabled={disabled || undefined}
        data-testid={(props as Record<string, unknown>)['data-testid'] as string | undefined}
        onClick={(e) => {
          if (disabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
        onMouseEnter={() => !disabled && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onBlur={() => setIsHovered(false)}
      >
        {innerContent}
      </a>
    ) : (
      <button
        {...props}
        ref={buttonRef as React.RefObject<HTMLButtonElement>}
        className={buttonClasses}
        type="button"
        style={baseStyle}
        disabled={disabled}
        onClick={(e) => !disabled && onClick?.(e)}
        onMouseEnter={() => !disabled && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onBlur={() => setIsHovered(false)}
      >
        {innerContent}
      </button>
    );
  }
);

RefinedChronicleButton.displayName = 'RefinedChronicleButton';
export default RefinedChronicleButton;