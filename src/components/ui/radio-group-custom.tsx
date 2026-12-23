'use client';
import React, { useState } from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface RadioOption {
  value: string;
  label: string;
  icon?: LucideIcon;
}

export interface RadioGroupProps {
  options: RadioOption[];
  onChange?: (value: string) => void;
  value?: string;
  defaultValue?: string;
  rtl?: boolean;
  size?: 'default' | 'sm' | 'xs';
  wrap?: boolean;
  accentColor?: string;
  inactiveBg?: string;
  inactiveFg?: string;
  inactiveBorderColor?: string;
  activeBg?: string;
  activeFg?: string;
  activeBorderColor?: string;
  activeFontWeight?: number | string;
  hoverBg?: string;
  hoverFg?: string;
  hoverBorderColor?: string;
  testIdPrefix?: string;
  className?: string;
}

export function RadioGroup({
  options,
  onChange,
  value,
  defaultValue = options[0]?.value,
  rtl = false,
  size = 'default',
  wrap = false,
  accentColor,
  inactiveBg,
  inactiveFg,
  inactiveBorderColor,
  activeBg,
  activeFg,
  activeBorderColor,
  activeFontWeight,
  hoverBg,
  hoverFg,
  hoverBorderColor,
  testIdPrefix,
  className,
}: RadioGroupProps) {
  const activeTab = value ?? defaultValue;
  const [hovered, setHovered] = useState<string | null>(null);

  const finalOptions = rtl && !wrap ? [...options].reverse() : options;

  const sizeClass =
    size === 'xs'
      ? 'h-7 px-2 text-[11px] gap-1.5'
      : size === 'sm'
      ? 'h-8 px-2.5 text-xs gap-1.5'
      : 'h-9 px-3 text-sm gap-2';

  const iconSize = size === 'xs' ? 12 : size === 'sm' ? 14 : 16;

  return (
    <div
      role="radiogroup"
      dir={rtl ? 'rtl' : 'ltr'}
      className={cn(
        'flex w-full gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-surface-well p-1',
        wrap && 'flex-wrap',
        className
      )}
    >
      {finalOptions.map((option) => {
        const isActive = activeTab === option.value;
        const isHovered = hovered === option.value;

        const Icon = option.icon;

        let bg = inactiveBg ?? 'var(--surface-recessed)';
        let fg = inactiveFg ?? 'var(--radio-group-fg-default)';
        let border = `1px solid ${inactiveBorderColor ?? 'var(--border-hairline)'}`;

        if (isActive) {
          bg = activeBg ?? accentColor ?? 'var(--radio-group-bg-active)';
          fg =
            activeFg ??
            (accentColor ? '#050505' : 'var(--radio-group-fg-active)');
          border = `1px solid ${
            activeBorderColor ?? accentColor ?? 'var(--radio-group-bg-active)'
          }`;
        } else if (isHovered) {
          bg = hoverBg ?? 'var(--surface-hover)';
          fg = hoverFg ?? 'hsl(var(--foreground))';
          border = `1px solid ${hoverBorderColor ?? 'var(--border-elevated)'}`;
        }

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={option.label}
            data-testid={testIdPrefix ? `${testIdPrefix}-${option.value}` : undefined}
            onClick={() => onChange?.(option.value)}
            onMouseEnter={() => setHovered(option.value)}
            onMouseLeave={() => setHovered(null)}
            className={cn(
              sizeClass,
              'font-medium whitespace-nowrap shrink-0 flex items-center justify-center'
            )}
            style={{
              background: bg,
              color: fg,
              border: border,
              fontWeight:
                isActive && activeFontWeight !== undefined
                  ? activeFontWeight
                  : undefined,
              flexGrow: 1,
              borderRadius: 'calc(var(--radius) - 2px)',
              cursor: 'pointer',
              outline: 'none',
              userSelect: 'none',
              transition: 'background 0.2s, color 0.2s, border-color 0.2s',
            }}
          >
            {Icon && (
              <Icon
                size={iconSize}
                style={{ transform: rtl ? 'scaleX(-1)' : 'none', flexShrink: 0 }}
              />
            )}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}