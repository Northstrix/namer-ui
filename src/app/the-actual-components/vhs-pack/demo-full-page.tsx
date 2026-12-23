"use client";

import React, { useRef, useState } from "react";
import VhsPack, { type VhsPackHandle } from "./VhsPack";
import {
  VHS_EFFECT_DEFINITIONS,
  VHS_PRESETS,
  type VhsEffectKey,
  type VhsEnabledMap,
  type VhsValuesMap,
  buildPresetState,
  createDefaultEnabledEffects,
  createDefaultVhsValues,
  sortActiveEffectDefinitions,
} from "./vhsPackUtils";
import { useTranslation } from "@/context/app-context";
import useIsRTL from "@/hooks/useIsRTL";
import { useToast } from "@/hooks/use-toast";
import {
  StudioButton,
  StudioColorPicker,
  StudioRadio,
  StudioSlider,
  StudioSwitch,
} from "@/components/studio/StudioControls";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Grid,
  ImagePlus,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";

const DEFAULT_IMAGE_SRC = "/assets/aistudio/landscape.jpg";

export default function VhsPackFullPageDemo() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const { toast } = useToast();
  const vhsRef = useRef<VhsPackHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageSrc, setImageSrc] = useState<string>(DEFAULT_IMAGE_SRC);
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const [calibrationMode, setCalibrationMode] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [manualTime, setManualTime] = useState(2.4);
  const [activePresetId, setActivePresetId] = useState<string>("classic-vhs");

  const [enabledEffects, setEnabledEffects] = useState<VhsEnabledMap>(() =>
    createDefaultEnabledEffects()
  );
  const [values, setValues] = useState<VhsValuesMap>(() =>
    createDefaultVhsValues()
  );
  const [expandedCards, setExpandedCards] = useState<Record<VhsEffectKey, boolean>>(
    () => {
      const initial = {} as Record<VhsEffectKey, boolean>;
      for (const def of VHS_EFFECT_DEFINITIONS) {
        initial[def.key] = def.defaultEnabled;
      }
      return initial;
    }
  );

  const activeEffects = sortActiveEffectDefinitions(enabledEffects);

  const tr = (key: string, fallback: string) => {
    const res = t(key as Parameters<typeof t>[0]);
    return res === key ? fallback : res;
  };

  const applyPreset = (presetId: string) => {
    const next = buildPresetState(presetId);
    setActivePresetId(presetId);
    setEnabledEffects(next.enabled);
    setValues(next.values);
    const nextExpanded = {} as Record<VhsEffectKey, boolean>;
    for (const def of VHS_EFFECT_DEFINITIONS) {
      nextExpanded[def.key] = Boolean(next.enabled[def.key]);
    }
    setExpandedCards(nextExpanded);
  };

  const handleToggleEffect = (key: VhsEffectKey) => {
    setActivePresetId("custom");
    setEnabledEffects((prev) => {
      const nextState = !prev[key];
      if (nextState) {
        setExpandedCards((ex) => ({ ...ex, [key]: true }));
      }
      return { ...prev, [key]: nextState };
    });
  };

  const handleControlChange = (
    effectKey: VhsEffectKey,
    controlKey: string,
    val: number | string
  ) => {
    setActivePresetId("custom");
    setValues((prev) => ({
      ...prev,
      [effectKey]: {
        ...prev[effectKey],
        [controlKey]: val,
      },
    }));
  };

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageSrc(reader.result);
        setCalibrationMode(false);
        toast({
          title: tr("vhs_pack_title", "VHS Pack"),
          description: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSnapshotPng = () => {
    const dataUrl = vhsRef.current?.capturePng();
    if (!dataUrl) {
      toast({
        title: tr("vhs_pack_title", "VHS Pack"),
        description: tr("vhs_pack_snapshot_unavailable", "Canvas capture unavailable."),
      });
      return;
    }
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = `vhs-pack-${activePresetId}.png`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    toast({
      title: tr("vhs_pack_title", "VHS Pack"),
      description: tr("vhs_pack_snapshot_saved", "PNG snapshot exported."),
    });
  };

  const handleResetAll = () => {
    setImageSrc(DEFAULT_IMAGE_SRC);
    setFit("cover");
    setCalibrationMode(false);
    setFrozen(false);
    setManualTime(2.4);
    applyPreset("classic-vhs");
  };

  return (
    <div
      className="flex w-full flex-col gap-5 rounded-xl border border-border bg-surface-void p-4 sm:p-6"
      data-testid="vhs-pack-studio"
    >
      {/* Top Studio Controls */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-recessed p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StudioRadio
            value={activePresetId}
            isRTL={isRTL}
            testIdPrefix="vhs-preset"
            options={VHS_PRESETS.map((preset) => ({
              value: preset.id,
              label: tr(preset.nameKey, preset.nameFallback),
            }))}
            onChange={(id) => applyPreset(id)}
          />

          <div className="flex flex-wrap items-center gap-2">
            <StudioButton
              testId="vhs-snapshot-btn"
              isRTL={isRTL}
              onClick={handleSnapshotPng}
            >
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-[#00A2FA]" />
                <span>{tr("vhs_pack_snapshot", "Snapshot PNG")}</span>
              </span>
            </StudioButton>
            <StudioButton
              testId="vhs-reset-all-btn"
              variant="ghost"
              isRTL={isRTL}
              onClick={handleResetAll}
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{tr("vhs_pack_reset", "Reset")}</span>
              </span>
            </StudioButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImageFile(file);
                e.target.value = "";
              }}
            />
            <StudioButton
              testId="vhs-upload-btn"
              isRTL={isRTL}
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="inline-flex items-center gap-1.5">
                <ImagePlus className="h-3.5 w-3.5 text-[#00A2FA]" />
                <span>{tr("vhs_pack_upload_image", "Upload Image")}</span>
              </span>
            </StudioButton>

            <StudioButton
              testId="vhs-calibration-btn"
              active={calibrationMode}
              isRTL={isRTL}
              onClick={() => setCalibrationMode((v) => !v)}
            >
              <span className="inline-flex items-center gap-1.5">
                <Grid className="h-3.5 w-3.5" />
                <span>{tr("vhs_pack_test_card", "Test Card")}</span>
              </span>
            </StudioButton>

            <StudioRadio
              value={fit}
              isRTL={isRTL}
              testIdPrefix="vhs-fit"
              options={[
                { value: "cover", label: "Cover" },
                { value: "contain", label: "Contain" },
              ]}
              onChange={(mode) => setFit(mode)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <StudioButton
              testId="vhs-freeze-btn"
              active={frozen}
              isRTL={isRTL}
              onClick={() => setFrozen((v) => !v)}
            >
              <span className="inline-flex items-center gap-1.5">
                {frozen ? (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>{tr("vhs_pack_resume", "Resume Deck")}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#00A2FA]" />
                    <span>{tr("vhs_pack_freeze", "Freeze Frame")}</span>
                  </>
                )}
              </span>
            </StudioButton>

            {frozen && (
              <div className="w-52">
                <StudioSlider
                  label={tr("vhs_pack_time_scrub", "Clock")}
                  value={manualTime}
                  min={0}
                  max={24}
                  step={0.05}
                  isRTL={isRTL}
                  formatValue={(v) => `${v.toFixed(2)}s`}
                  onChange={setManualTime}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main WebGL Stage */}
      <div className="w-full">
        <VhsPack
          ref={vhsRef}
          src={imageSrc}
          fit={fit}
          enabledEffects={enabledEffects}
          values={values}
          frozen={frozen}
          manualTime={manualTime}
          useCalibrationFallback={calibrationMode}
          onDropImageFile={handleImageFile}
          aspectRatio="16 / 10"
          className="max-h-[520px] w-full shadow-[0_20px_52px_rgba(0,0,0,0.58)]"
        />
      </div>

      {/* Pipeline Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
        <span>
          {tr("vhs_pack_active_passes", "Active shader passes")}:{" "}
          <strong className="font-mono text-foreground">{activeEffects.length}</strong> / 12
        </span>
        <div className="flex items-center gap-2">
          <StudioButton
            variant="ghost"
            isRTL={isRTL}
            onClick={() => {
              const allOpen = {} as Record<VhsEffectKey, boolean>;
              for (const def of VHS_EFFECT_DEFINITIONS) allOpen[def.key] = true;
              setExpandedCards(allOpen);
            }}
          >
            {tr("vhs_pack_expand_all", "Expand all")}
          </StudioButton>
          <StudioButton
            variant="ghost"
            isRTL={isRTL}
            onClick={() => {
              const allClosed = {} as Record<VhsEffectKey, boolean>;
              for (const def of VHS_EFFECT_DEFINITIONS) allClosed[def.key] = false;
              setExpandedCards(allClosed);
            }}
          >
            {tr("vhs_pack_collapse_all", "Collapse all")}
          </StudioButton>
        </div>
      </div>

      {/* 12 Effect Modules Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {VHS_EFFECT_DEFINITIONS.map((def) => {
          const isEnabled = enabledEffects[def.key];
          const isExpanded = expandedCards[def.key];
          const cardVals = values[def.key];

          return (
            <section
              key={def.key}
              data-testid={`vhs-card-${def.key}`}
              className={`flex flex-col rounded-xl border transition-colors ${
                isEnabled
                  ? "border-accent/60 bg-surface-recessed"
                  : "border-border bg-surface-base/70"
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] tracking-wider text-muted-foreground">
                      P{String(def.passOrder).padStart(3, "0")}
                    </span>
                    <h3 className="truncate text-xs font-semibold text-foreground">
                      {tr(def.nameKey, def.nameFallback)}
                    </h3>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <StudioButton
                    testId={`vhs-toggle-${def.key}`}
                    active={isEnabled}
                    isRTL={isRTL}
                    onClick={() => handleToggleEffect(def.key)}
                  >
                    <span className="font-mono text-[10px]">
                      {isEnabled ? tr("vhs_pack_on", "ON") : tr("vhs_pack_off", "OFF")}
                    </span>
                  </StudioButton>

                  <StudioButton
                    testId={`vhs-expand-${def.key}`}
                    variant="ghost"
                    isRTL={isRTL}
                    onClick={() =>
                      setExpandedCards((ex) => ({
                        ...ex,
                        [def.key]: !ex[def.key],
                      }))
                    }
                  >
                    <span className="inline-flex items-center" aria-label={tr(def.nameKey, def.nameFallback)}>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </StudioButton>
                </div>
              </div>

              {isExpanded && (
                <div className="flex flex-col gap-2.5 border-t border-border/70 px-3.5 py-3">
                  <StudioSwitch
                    label={tr(def.nameKey, def.nameFallback)}
                    checked={isEnabled}
                    onText={tr("vhs_pack_on", "ON")}
                    offText={tr("vhs_pack_off", "OFF")}
                    isRTL={isRTL}
                    onChange={() => handleToggleEffect(def.key)}
                  />
                  {def.controls.map((ctrl) => {
                    const currentVal = cardVals[ctrl.k];
                    const controlLabel = tr(ctrl.labelKey, ctrl.labelFallback);

                    if (ctrl.t === "select" && ctrl.options) {
                      return (
                        <StudioRadio
                          key={ctrl.k}
                          label={controlLabel}
                          value={String(currentVal)}
                          isRTL={isRTL}
                          options={ctrl.options.map((opt) => ({
                            value: String(opt.value),
                            label: tr(opt.labelKey, opt.labelFallback),
                          }))}
                          onChange={(next) =>
                            handleControlChange(def.key, ctrl.k, Number(next))
                          }
                        />
                      );
                    }

                    if (ctrl.t === "color") {
                      return (
                        <StudioColorPicker
                          key={ctrl.k}
                          label={controlLabel}
                          value={String(currentVal)}
                          isRTL={isRTL}
                          onChange={(hex) =>
                            handleControlChange(def.key, ctrl.k, hex)
                          }
                        />
                      );
                    }

                    const numVal = Number(currentVal);
                    return (
                      <StudioSlider
                        key={ctrl.k}
                        label={controlLabel}
                        value={numVal}
                        min={ctrl.min ?? 0}
                        max={ctrl.max ?? 1}
                        step={ctrl.step ?? 0.01}
                        isRTL={isRTL}
                        formatValue={(v) =>
                          Number.isInteger(ctrl.step) ? v.toFixed(0) : v.toFixed(2)
                        }
                        onChange={(next) =>
                          handleControlChange(def.key, ctrl.k, next)
                        }
                      />
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
