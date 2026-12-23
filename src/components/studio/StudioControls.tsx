"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import { CustomSlider } from "@/app/the-actual-components/custom-slider/CustomSlider";
import CustomSwitch from "@/app/the-actual-components/custom-switch/CustomSwitch";
import CustomCheckbox from "@/app/the-actual-components/custom-checkbox/CustomCheckbox";
import RefinedChronicleButton from "@/app/the-actual-components/refined-chronicle-button/RefinedChronicleButton";
import { RadioGroup } from "@/components/ui/radio-group-custom";
import ColorPicker from "@/app/the-actual-components/color-picker/ColorPicker";
import { cn } from "@/lib/utils";

export function StudioSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  formatValue,
  onChange,
  disabled = false,
  isRTL = false,
  accentColor = "#00A2FA",
  hoverAccentColor = "#39BDFF",
  testId,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  formatValue?: (val: number) => string;
  onChange: (next: number) => void;
  disabled?: boolean;
  isRTL?: boolean;
  accentColor?: string;
  hoverAccentColor?: string;
  testId?: string;
}) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const display = formatValue
    ? formatValue(value)
    : `${Number.isInteger(step) ? Math.round(value) : Number(value.toFixed(3))}${unit}`;

  return (
    <div
      data-testid={testId}
      className={cn(
        "flex flex-col gap-1.5 rounded-lg border border-[#1f1f1f] bg-[#0e0e0e] px-3 py-2",
        disabled && "opacity-55 pointer-events-none"
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="truncate font-medium text-neutral-300">{label}</span>
        <span
          dir="ltr"
          className="shrink-0 font-mono text-[11px] tabular-nums text-white"
        >
          {display}
        </span>
      </div>
      <CustomSlider
        id={`studio-${reactId}`}
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        ariaLabel={label}
        isRTL={isRTL}
        trackHeight="6px"
        thumbWidth="15px"
        thumbHeight="15px"
        thumbBorderWidth="2px"
        colorTrackBackground="#222222"
        colorFillDefault={accentColor}
        colorFillHover={hoverAccentColor}
        colorFillActive={hoverAccentColor}
        colorThumbDefault="#151515"
        colorThumbHover="#1e1e1e"
        colorThumbActive="#0c0c0c"
        colorThumbBorderDefault={accentColor}
        colorThumbBorderHover={hoverAccentColor}
        colorThumbBorderActive="#ffffff"
      />
    </div>
  );
}

export function StudioSwitch({
  label,
  checked,
  onChange,
  onText = "ON",
  offText = "OFF",
  disabled = false,
  isRTL = false,
  accentColor = "#00A2FA",
  testId,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  onText?: string;
  offText?: string;
  disabled?: boolean;
  isRTL?: boolean;
  accentColor?: string;
  testId?: string;
}) {
  return (
    <div
      data-testid={testId}
      className="flex items-center justify-between gap-2.5 rounded-lg border border-[#1f1f1f] bg-[#0e0e0e] px-2.5 py-1.5 transition-colors hover:border-[#2d2d2d]"
    >
      <span className="truncate text-[11px] font-medium text-neutral-300">
        {label}
      </span>
      <div className="shrink-0">
        <CustomSwitch
          checked={checked}
          onChange={onChange}
          onText={onText}
          offText={offText}
          disabled={disabled}
          isRTL={isRTL}
          accentColor={accentColor}
          trackColor="#18181b"
          trackHoverColor="#232328"
          knobColor="#d4d4d8"
          knobActiveColor="#ffffff"
          onTextColor="#04131c"
          offTextColor="#8c929c"
          borderColor="#2a2a2e"
          width={54}
          height={23}
          inset={2}
        />
      </div>
    </div>
  );
}

export function StudioCheckbox({
  label,
  checked,
  onChange,
  disabled = false,
  isRTL = false,
  accentColor = "#00A2FA",
  testId,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  isRTL?: boolean;
  accentColor?: string;
  testId?: string;
}) {
  return (
    <div
      data-testid={testId}
      className="flex items-center rounded-lg border border-[#1f1f1f] bg-[#0e0e0e] px-2.5 py-1.5 transition-colors hover:border-[#2d2d2d]"
    >
      <CustomCheckbox
        checked={checked}
        onChange={onChange}
        label={label}
        disabled={disabled}
        direction={isRTL ? "rtl" : "ltr"}
        accentColor={accentColor}
        checkmarkColor="#050505"
        backgroundColor="#161616"
        borderColor="#2f2f2f"
        outlineHoverColor="#4a4a4a"
        borderRadius={5}
        borderWidth={1.5}
        size={17}
        labelColor="#d4d4d4"
        labelFontSize={11}
        labelFontWeight={500}
        labelSpacing={8}
        style={{ width: "100%" }}
      />
    </div>
  );
}

export function StudioRadio<T extends string>({
  label,
  value,
  options,
  onChange,
  size = "xs",
  wrap = true,
  isRTL = false,
  accentColor,
  testIdPrefix,
}: {
  label?: string;
  value: T;
  options: Array<{ value: T; label: string; icon?: LucideIcon }>;
  onChange: (next: T) => void;
  size?: "default" | "sm" | "xs";
  wrap?: boolean;
  isRTL?: boolean;
  accentColor?: string;
  testIdPrefix?: string;
}) {
  return (
    <div
      className="flex flex-col gap-1.5"
      data-testid={testIdPrefix ? `${testIdPrefix}-group` : undefined}
    >
      {label && (
        <span className="text-[11px] font-medium text-neutral-400">
          {label}
        </span>
      )}
      <RadioGroup
        value={value}
        options={options}
        onChange={(next) => onChange(next as T)}
        rtl={isRTL}
        size={size}
        wrap={wrap}
        accentColor={accentColor}
        testIdPrefix={testIdPrefix}
      />
    </div>
  );
}

export function StudioButton({
  children,
  onClick,
  active = false,
  variant = "default",
  disabled = false,
  isRTL = false,
  className,
  testId,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  variant?: "default" | "primary" | "ghost";
  disabled?: boolean;
  isRTL?: boolean;
  className?: string;
  testId?: string;
}) {
  const isPrimary = variant === "primary" || active;
  return (
    <RefinedChronicleButton
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      isRTL={isRTL}
      variant="default"
      backgroundColor={
        isPrimary ? "#00A2FA" : variant === "ghost" ? "#111111" : "#151515"
      }
      hoverBackgroundColor={isPrimary ? "#39BDFF" : "#222222"}
      textColor={isPrimary ? "#050505" : "#e5e5e5"}
      hoverTextColor={isPrimary ? "#050505" : "#ffffff"}
      borderColor={isPrimary ? "#00A2FA" : "#2a2a2a"}
      hoverBorderColor={isPrimary ? "#39BDFF" : "#3f3f46"}
      borderVisible={true}
      hoverBorderVisible={true}
      borderWidth={1}
      borderRadius={7}
      buttonHeight={30}
      padding="0.25rem 0.7rem"
      fontSize={11}
      fontWeight={isPrimary ? 600 : 500}
      className={className}
    >
      {children}
    </RefinedChronicleButton>
  );
}

export function StudioColorPicker({
  label,
  value,
  onChange,
  isRTL = false,
  testId,
}: {
  label: string;
  value: string;
  onChange: (nextHex: string) => void;
  isRTL?: boolean;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const place = () => {
    const btn = triggerRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const panelW = Math.min(308, window.innerWidth - 16);
    const estH = 380;
    const spaceBelow = window.innerHeight - r.bottom - 8;
    const top =
      spaceBelow < estH && r.top > estH
        ? Math.max(8, r.top - estH - 8)
        : Math.min(window.innerHeight - estH - 8, r.bottom + 8);
    const left = Math.max(
      8,
      Math.min(
        isRTL ? r.right - panelW : r.left,
        window.innerWidth - panelW - 8
      )
    );
    setPos({ left, top });
  };

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target) ||
        target?.closest('[role="listbox"]') ||
        target?.closest("[data-cv-eyedrop]")
      ) {
        return;
      }
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        data-testid={testId}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#1f1f1f] bg-[#0e0e0e] px-2.5 py-1.5 text-[11px] text-neutral-300 transition-colors hover:border-[#343434]"
      >
        <span className="truncate font-medium">{label}</span>
        <span className="inline-flex items-center gap-1.5 shrink-0">
          <span
            dir="ltr"
            className="font-mono text-[10px] uppercase text-neutral-400"
          >
            {value}
          </span>
          <span
            className="h-4 w-5 rounded border border-white/20 shadow-inner"
            style={{ backgroundColor: value }}
          />
        </span>
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            className="fixed z-[9990] w-[308px] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
            style={{ left: pos.left, top: pos.top }}
          >
            <ColorPicker
              value={value}
              onValueChange={onChange}
              enabledModes={["hex", "rgb", "hsl"]}
              defaultFormat="hex"
              isRTL={isRTL}
              showAlpha={false}
              showContrast={false}
              showPalette={true}
              showVariations={false}
              showPresetColors={true}
              showHarmonies={false}
              showColorDerivation={false}
              showEyedropper={true}
              saturationHeight={108}
              inputHeight={36}
              dropdownHeight={36}
              containerPadding="12px"
              containerElementGap="10px"
            />
          </div>,
          document.body
        )}
    </div>
  );
}

export function StudioTextInput({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
  inputClassName,
  testId,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  placeholder?: string;
  inputClassName?: string;
  testId?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-lg border border-[#1f1f1f] bg-[#0e0e0e] px-2.5 py-1.5 text-[11px] text-neutral-300">
      <span className="truncate font-medium">{label}</span>
      <input
        type="text"
        data-testid={testId}
        maxLength={maxLength}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "w-20 rounded border border-[#2a2a2a] bg-[#070707] px-2 py-0.5 text-center font-mono text-[11px] text-white outline-none focus:border-[#00A2FA]",
          inputClassName
        )}
      />
    </label>
  );
}
