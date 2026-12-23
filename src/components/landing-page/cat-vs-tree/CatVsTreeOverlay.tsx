"use client";

import React, { useEffect, useRef } from "react";
import {
  CAT_FLOOR_Y,
  CAT_SCENE_H,
  CAT_SCENE_W,
  computeCatOverlayPlacement,
} from "./catVsTreeUtils";

export interface CatVsTreeOverlayProps {
  active: boolean;
  placement: "hero" | "footer";
  anchorEl: HTMLElement | null;
  mirrored: boolean;
  scrollContainerEl?: HTMLElement | null;
}

export default function CatVsTreeOverlay({
  active,
  placement,
  anchorEl,
  mirrored,
  scrollContainerEl,
}: CatVsTreeOverlayProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const sceneCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const placementRef = useRef(placement);
  const anchorElRef = useRef(anchorEl);
  const mirroredRef = useRef(mirrored);
  placementRef.current = placement;
  anchorElRef.current = anchorEl;
  mirroredRef.current = mirrored;

  useEffect(() => {
    if (!active || !anchorEl) return;

    const wrapperEl = wrapperRef.current;
    const sceneCanvas = sceneCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    if (!wrapperEl || !sceneCanvas || !fxCanvas) return;

    const ctx = sceneCanvas.getContext("2d");
    const fCtx = fxCanvas.getContext("2d");
    if (!ctx || !fCtx) return;

    const PAL = {
      ink: "#0B0B12",
      accent: "#00a2fa",
      potBlue: "#4776cb",
      potHi: "#74A1EE",
      potSh: "#2B4E91",
      ringLav: "#a19fe5",
      ringLavHi: "#CAC8F7",
      ringLime: "#6cc606",
      pineDark: "#0A4B38",
      pineMid: "#127D57",
      pineHi: "#24B878",
      catWhite: "#FAF8F3",
      catShade: "#DFE5F5",
      catFar: "#D2D9EC",
      catFarSh: "#BFC8E0",
      catPink: "#FF9CB5",
      catNose: "#FF7597",
      starGold: "#FFD93D",
      popPink: "#FF4D8D",
    };

    const W = CAT_SCENE_W;
    const H = CAT_SCENE_H;
    const FLOOR_Y = CAT_FLOOR_Y;
    const TREE_PIVOT_X = 838;
    const TREE_PIVOT_Y = FLOOR_Y + 4;
    const FALLEN_ANGLE = -1.62;
    const CYCLE_DURATION = 14.2;

    const drawRoundRect = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      const rad = Math.min(r || 0, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
      c.moveTo(x + rad, y);
      c.arcTo(x + w, y, x + w, y + h, rad);
      c.arcTo(x + w, y + h, x, y + h, rad);
      c.arcTo(x, y + h, x, y, rad);
      c.arcTo(x, y, x + w, y, rad);
      c.closePath();
    };

    let halftoneDark: CanvasPattern | null = null;
    function makeDotPattern(col: string, size: number, r: number) {
      const p = document.createElement("canvas");
      p.width = size;
      p.height = size;
      const pc = p.getContext("2d");
      if (!pc) return null;
      pc.fillStyle = col;
      pc.beginPath();
      pc.arc(size * 0.25, size * 0.25, r, 0, Math.PI * 2);
      pc.arc(size * 0.75, size * 0.75, r, 0, Math.PI * 2);
      pc.fill();
      return ctx!.createPattern(p, "repeat");
    }
    halftoneDark = makeDotPattern("rgba(11, 11, 18, 0.22)", 10, 1.5);

    let simTime = 0;
    let starTime = 0;
    let lastFrameMs = performance.now();
    let stageScale = 1;
    let stageDpr = 1;
    let rafId = 0;

    const clamp = (v: number, lo: number, hi: number) =>
      v < lo ? lo : v > hi ? hi : v;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const smoothstep = (t: number) => {
      const x = clamp(t, 0, 1);
      return x * x * (3 - 2 * x);
    };
    const easeInOutCubic = (t: number) => {
      const x = clamp(t, 0, 1);
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    };
    const easeOutCubic = (t: number) => {
      const x = clamp(t, 0, 1);
      return 1 - Math.pow(1 - x, 3);
    };
    const easeInQuad = (t: number) => {
      const x = clamp(t, 0, 1);
      return x * x;
    };
    const segProg = (t: number, s: number, e: number) =>
      clamp((t - s) / (e - s), 0, 1);
    const circle = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number
    ) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
    };
    const oval = (
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      rx: number,
      ry: number,
      rot = 0
    ) => {
      c.beginPath();
      c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    };

    const treeState = {
      angle: 0,
      tierOffsets: [0, 0, 0, 0, 0],
      tierVels: [0, 0, 0, 0, 0],
      tierSquash: [0, 0, 0, 0, 0],
      fallen: false,
      shakePower: 0,
    };

    function treeToWorld(lx: number, ly: number, angle = treeState.angle) {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return {
        x: TREE_PIVOT_X + lx * c - ly * s,
        y: TREE_PIVOT_Y + lx * s + ly * c,
      };
    }

    function evalSpeedsterArc(u: number) {
      const sx = 668;
      const sy = FLOOR_Y - 22;
      const ex = 872;
      const ey = 205;
      return {
        x: lerp(sx, ex, u),
        y: lerp(sy, ey, u) - Math.sin(u * Math.PI) * 145,
      };
    }

    function evalSpeedsterTangent(u: number) {
      const p0 = evalSpeedsterArc(clamp(u - 0.004, 0, 1));
      const p1 = evalSpeedsterArc(clamp(u + 0.004, 0, 1));
      return Math.atan2(p1.y - p0.y, p1.x - p0.x);
    }

    function drawSpeedsterLightning(
      targetCtx: CanvasRenderingContext2D,
      uStart: number,
      uEnd: number,
      color: string,
      width: number,
      seedShift: number,
      jitterAmp: number
    ) {
      targetCtx.save();
      targetCtx.strokeStyle = color;
      targetCtx.lineWidth = width;
      targetCtx.lineCap = "round";
      targetCtx.lineJoin = "round";
      targetCtx.beginPath();
      const segs = 14;
      for (let i = 0; i <= segs; i++) {
        const k = i / segs;
        const u = lerp(uStart, uEnd, k);
        const pt = evalSpeedsterArc(u);
        const tan = evalSpeedsterTangent(u);
        const nx = -Math.sin(tan);
        const ny = Math.cos(tan);
        const env = Math.sin(k * Math.PI);
        const jag =
          (Math.sin(u * 48 + starTime * 55 + seedShift) +
            Math.cos(u * 83 - starTime * 42 + seedShift * 2.1)) *
          0.5;
        const off = jag * jitterAmp * env;
        const px = pt.x + nx * off;
        const py = pt.y + ny * off;
        i === 0 ? targetCtx.moveTo(px, py) : targetCtx.lineTo(px, py);
      }
      targetCtx.stroke();
      targetCtx.restore();
    }

    function drawSpeedsterSilhouette(
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      pitch: number,
      color: string,
      alpha: number
    ) {
      c.save();
      c.globalAlpha = alpha;
      c.translate(x, y);
      c.rotate(pitch);
      c.fillStyle = color;
      c.strokeStyle = color;
      c.lineCap = "round";
      oval(c, 0, 0, 40, 20);
      c.fill();
      circle(c, 36, -10, 24);
      c.fill();
      for (const ex of [23, 48]) {
        c.beginPath();
        c.moveTo(ex - 11, -26);
        c.lineTo(ex, -48);
        c.lineTo(ex + 11, -26);
        c.fill();
      }
      c.lineWidth = 15;
      c.beginPath();
      c.moveTo(-32, -3);
      c.quadraticCurveTo(-58, 4, -74, -16);
      c.stroke();
      c.restore();
    }

    function drawSpeedsterTrailFX(u: number) {
      const startU = Math.max(0, u - 0.56);
      drawSpeedsterLightning(fCtx!, startU, u, PAL.potBlue, 9.5, 0.3, 24);
      drawSpeedsterLightning(fCtx!, startU, u, PAL.ringLav, 6.5, 2.2, 22);
      drawSpeedsterLightning(fCtx!, startU, u, PAL.ringLime, 4.5, 4.7, 19);
      drawSpeedsterLightning(fCtx!, startU, u, "#FFFFFF", 1.9, 4.7, 16);

      fCtx!.save();
      fCtx!.lineCap = "round";
      const curveCols = [PAL.ringLime, PAL.ringLav, PAL.potBlue, PAL.accent];
      for (let s = 0; s < 4; s++) {
        const sideOff =
          (s % 2 === 0 ? -1 : 1) * (18 + Math.floor(s / 2) * 14);
        fCtx!.strokeStyle = curveCols[s];
        fCtx!.lineWidth = 2.6 - Math.floor(s / 2) * 0.7;
        fCtx!.globalAlpha = 0.78 - Math.floor(s / 2) * 0.2;
        fCtx!.beginPath();
        for (let i = 0; i <= 10; i++) {
          const uu = lerp(startU, u, i / 10);
          const pt = evalSpeedsterArc(uu);
          const tan = evalSpeedsterTangent(uu);
          const px = pt.x - Math.sin(tan) * sideOff;
          const py = pt.y + Math.cos(tan) * sideOff;
          i === 0 ? fCtx!.moveTo(px, py) : fCtx!.lineTo(px, py);
        }
        fCtx!.stroke();
      }
      fCtx!.restore();

      const ghostColors = [
        PAL.ringLime,
        PAL.ringLav,
        PAL.potBlue,
        PAL.accent,
        PAL.ringLime,
        PAL.ringLav,
      ];
      for (let g = 6; g >= 1; g--) {
        const gu = u - g * 0.072;
        if (gu < 0) continue;
        const gp = evalSpeedsterArc(gu);
        const gt = evalSpeedsterTangent(gu);
        drawSpeedsterSilhouette(
          fCtx!,
          gp.x,
          gp.y,
          gt,
          ghostColors[(g - 1) % ghostColors.length],
          lerp(0.68, 0.14, (g - 1) / 5)
        );
      }

      const head = evalSpeedsterArc(u);
      const hTan = evalSpeedsterTangent(u);
      fCtx!.save();
      fCtx!.translate(head.x + Math.cos(hTan) * 28, head.y + Math.sin(hTan) * 28);
      fCtx!.rotate(hTan);
      fCtx!.strokeStyle = PAL.ringLime;
      fCtx!.lineWidth = 4;
      fCtx!.lineCap = "round";
      fCtx!.globalAlpha = 0.85;
      fCtx!.beginPath();
      fCtx!.moveTo(-26, -30);
      fCtx!.quadraticCurveTo(18, 0, -26, 30);
      fCtx!.stroke();
      fCtx!.strokeStyle = "#FFFFFF";
      fCtx!.lineWidth = 2;
      fCtx!.beginPath();
      fCtx!.moveTo(-20, -22);
      fCtx!.quadraticCurveTo(14, 0, -20, 22);
      fCtx!.stroke();
      fCtx!.restore();
    }

    function drawSpeedsterChargeFX(cx: number, cy: number, charge: number) {
      if (charge <= 0.02) return;
      fCtx!.save();
      fCtx!.globalAlpha = charge * 0.72;
      fCtx!.strokeStyle = PAL.ringLav;
      fCtx!.lineWidth = 3.5;
      oval(fCtx!, cx, FLOOR_Y + 4, 34 + charge * 18, 8 + charge * 4);
      fCtx!.stroke();
      fCtx!.strokeStyle = PAL.ringLime;
      fCtx!.lineWidth = 2.0;
      oval(fCtx!, cx, FLOOR_Y + 4, 24 + charge * 12, 5 + charge * 3);
      fCtx!.stroke();

      const cols = [PAL.ringLime, PAL.ringLav, PAL.potBlue];
      for (let i = 0; i < 6; i++) {
        if (Math.sin(starTime * 42 + i * 2.1) < 0.15) continue;
        const a = (i / 6) * Math.PI * 2 + starTime * 8;
        const r0 = 26;
        const r1 = 44 + charge * 20;
        const mx = cx + Math.cos(a + 0.18) * ((r0 + r1) * 0.5);
        const my = cy + Math.sin(a - 0.18) * ((r0 + r1) * 0.42);
        fCtx!.strokeStyle = cols[i % 3];
        fCtx!.lineWidth = 2.8;
        fCtx!.lineCap = "round";
        fCtx!.beginPath();
        fCtx!.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * (r0 * 0.7));
        fCtx!.lineTo(mx, my);
        fCtx!.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * (r1 * 0.65));
        fCtx!.stroke();
      }
      fCtx!.restore();
    }

    const particles: any[] = [];
    let activeSpeedsterU = -1;
    let activeCharge = 0;

    function spawnDustCloud(x: number, y: number, count = 7, color = "#FAF8F3") {
      for (let i = 0; i < count; i++) {
        const ang =
          Math.PI +
          (i / Math.max(1, count - 1)) * Math.PI +
          (Math.random() - 0.5) * 0.35;
        const spd = 45 + Math.random() * 115;
        particles.push({
          kind: "dust",
          x: x + (Math.random() - 0.5) * 60,
          y: y + (Math.random() - 0.5) * 16,
          vx: Math.cos(ang) * spd * 1.4,
          vy: -Math.abs(Math.sin(ang) * spd) - 18,
          r: 13 + Math.random() * 17,
          col: color,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
        });
      }
    }

    function spawnImpactStars(
      x: number,
      y: number,
      count = 4,
      palette = [PAL.starGold, PAL.ringLime, PAL.ringLav, PAL.accent]
    ) {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + 0.4;
        const spd = 75 + Math.random() * 95;
        particles.push({
          kind: "star",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          r: 9 + Math.random() * 7,
          col: palette[i % palette.length],
          rot: Math.random() * Math.PI,
          rotV: (Math.random() - 0.5) * 10,
          life: 0,
          maxLife: 0.44 + Math.random() * 0.16,
        });
      }
    }

    function spawnSonicRing(
      x: number,
      y: number,
      maxR: number,
      col: string,
      ryScale = 0.52
    ) {
      particles.push({
        kind: "shock_ring",
        x,
        y,
        r: 14,
        maxR,
        col,
        ryScale,
        life: 0,
        maxLife: 0.42,
      });
    }

    function spawnPineNeedles(x: number, y: number, count = 10, spread = 140) {
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const spd = 65 + Math.random() * spread;
        particles.push({
          kind: "needle",
          x: x + (Math.random() - 0.5) * 55,
          y: y + (Math.random() - 0.5) * 30,
          vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 90,
          vy: Math.sin(ang) * spd - 40,
          rot: Math.random() * Math.PI * 2,
          rotV: (Math.random() - 0.5) * 14,
          floorY: FLOOR_Y + 6 + Math.random() * 34,
          life: 0,
          maxLife: 2.2 + Math.random() * 1.4,
        });
      }
    }

    function spawnSpeedsterLaunchBurst(x: number, y: number) {
      spawnSonicRing(x, y, 118, PAL.ringLime, 0.34);
      spawnSonicRing(x, y, 86, PAL.ringLav, 0.34);
      const cols = [PAL.ringLime, PAL.ringLav, PAL.potBlue, PAL.accent];
      for (let i = 0; i < 12; i++) {
        const ang = Math.PI * 0.8 + (i / 11) * Math.PI * 1.4;
        particles.push({
          kind: "burst_ray",
          x: x + Math.cos(ang) * 12,
          y: y + Math.sin(ang) * 6,
          ang,
          spd: 260 + Math.random() * 220,
          len: 24 + Math.random() * 28,
          w: 3.4,
          col: cols[i % cols.length],
          life: 0,
          maxLife: 0.34,
        });
      }
    }

    function updateParticles(dt: number) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        if (p.kind === "dust") {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.92;
          p.vy *= 0.92;
          p.r += 16 * dt;
        } else if (p.kind === "star") {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 180 * dt;
          p.rot += p.rotV * dt;
        } else if (p.kind === "needle" && p.y < p.floorY) {
          p.vy += 420 * dt;
          p.vx *= 0.98;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.rotV * dt;
          if (p.y >= p.floorY) {
            p.y = p.floorY;
            p.vx = 0;
            p.vy = 0;
            p.rotV = 0;
          }
        } else if (p.kind === "burst_ray") {
          p.x += Math.cos(p.ang) * p.spd * dt;
          p.y += Math.sin(p.ang) * p.spd * dt;
          p.spd *= 0.91;
        } else if (p.kind === "shock_ring") {
          p.r = lerp(14, p.maxR, easeOutCubic(p.life / p.maxLife));
        }
      }
    }

    function drawParticlesFX() {
      fCtx!.setTransform(stageScale * stageDpr, 0, 0, stageScale * stageDpr, 0, 0);
      fCtx!.clearRect(0, 0, W, H);

      if (activeCharge > 0) drawSpeedsterChargeFX(665, FLOOR_Y - 22, activeCharge);
      if (activeSpeedsterU >= 0 && activeSpeedsterU <= 1)
        drawSpeedsterTrailFX(activeSpeedsterU);

      for (const p of particles) {
        const tNorm = p.life / p.maxLife;
        const alpha = 1 - easeInQuad(tNorm);
        if (p.kind === "dust") {
          fCtx!.save();
          fCtx!.globalAlpha = alpha * 0.92;
          fCtx!.fillStyle = p.col;
          fCtx!.strokeStyle = PAL.ink;
          fCtx!.lineWidth = 2.4;
          circle(fCtx!, p.x, p.y, p.r);
          fCtx!.fill();
          fCtx!.stroke();
          fCtx!.restore();
        } else if (p.kind === "star") {
          fCtx!.save();
          fCtx!.globalAlpha = alpha;
          fCtx!.translate(p.x, p.y);
          fCtx!.rotate(p.rot);
          fCtx!.fillStyle = p.col;
          fCtx!.strokeStyle = PAL.ink;
          fCtx!.lineWidth = 2.1;
          fCtx!.beginPath();
          for (let k = 0; k < 8; k++) {
            const rad = k % 2 === 0 ? p.r : p.r * 0.34;
            const a = (k / 8) * Math.PI * 2;
            k === 0
              ? fCtx!.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
              : fCtx!.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          fCtx!.closePath();
          fCtx!.fill();
          fCtx!.stroke();
          fCtx!.restore();
        } else if (p.kind === "needle") {
          fCtx!.save();
          fCtx!.globalAlpha = clamp(alpha * 1.4, 0, 1);
          fCtx!.translate(p.x, p.y);
          fCtx!.rotate(p.rot);
          fCtx!.strokeStyle = PAL.pineHi;
          fCtx!.lineWidth = 2.5;
          fCtx!.lineCap = "round";
          fCtx!.beginPath();
          fCtx!.moveTo(-6, -2);
          fCtx!.lineTo(0, 1);
          fCtx!.lineTo(6, -3);
          fCtx!.stroke();
          fCtx!.restore();
        } else if (p.kind === "burst_ray") {
          fCtx!.save();
          fCtx!.globalAlpha = alpha;
          fCtx!.translate(p.x, p.y);
          fCtx!.rotate(p.ang);
          const tailLen = p.len * (1 - tNorm * 0.42);
          fCtx!.fillStyle = p.col;
          fCtx!.strokeStyle = PAL.ink;
          fCtx!.lineWidth = 1.8;
          fCtx!.beginPath();
          fCtx!.moveTo(tailLen * 0.5, 0);
          fCtx!.lineTo(-tailLen * 0.5, -p.w * 0.58);
          fCtx!.lineTo(-tailLen * 0.3, 0);
          fCtx!.lineTo(-tailLen * 0.5, p.w * 0.58);
          fCtx!.closePath();
          fCtx!.fill();
          fCtx!.stroke();
          fCtx!.restore();
        } else if (p.kind === "shock_ring") {
          fCtx!.save();
          fCtx!.globalAlpha = (1 - tNorm) * 0.82;
          fCtx!.strokeStyle = p.col;
          fCtx!.lineWidth = 4.0 * (1 - tNorm) + 1.0;
          oval(fCtx!, p.x, p.y, p.r, p.r * p.ryScale);
          fCtx!.stroke();
          fCtx!.restore();
        }
      }
    }

    let gifts: any[] = [];
    let decorations: any[] = [];
    let fairyLights: any[] = [];

    function initSceneObjects() {
      particles.length = 0;
      activeSpeedsterU = -1;
      activeCharge = 0;
      treeState.angle = 0;
      treeState.fallen = false;
      treeState.shakePower = 0;
      treeState.tierOffsets = [0, 0, 0, 0, 0];
      treeState.tierVels = [0, 0, 0, 0, 0];
      treeState.tierSquash = [0, 0, 0, 0, 0];

      gifts = [
        { x: 804, y: FLOOR_Y + 14, w: 48, h: 38, angle: 0, col: PAL.accent, rib: "#F2F6FC", pat: "stripe", vx: 0, vy: 0, targetAngle: 0, bumped: false, baseFloorY: FLOOR_Y + 26, fg: true },
        { x: 936, y: FLOOR_Y + 4, w: 52, h: 44, angle: 0, col: "#2EBD59", rib: PAL.starGold, pat: "dots", vx: 0, vy: 0, targetAngle: 0, bumped: false, baseFloorY: FLOOR_Y + 6, fg: false },
        { x: 906, y: FLOOR_Y + 24, w: 38, h: 30, angle: 0, col: "#7656E8", rib: "#5CE082", pat: "dots", vx: 0, vy: 0, targetAngle: 0, bumped: false, baseFloorY: FLOOR_Y + 24, fg: true },
      ];

      decorations = [
        { id: "bauble_red_hero", type: "bauble", lx: -16, ly: -236, r: 15, col: PAL.popPink, band: "#FFFFFF", pat: "zigzag", detach: true, burstVx: -165, burstVy: -240, floorY: FLOOR_Y + 8, fric: 0.958 },
        { id: "star_topper", type: "star", lx: 34, ly: -360, r: 24, col: PAL.starGold, band: "#FFFFFF", pat: "star", detach: true, burstVx: -102, burstVy: -265, floorY: FLOOR_Y + 18, fric: 0.925 },
        { id: "bauble_teal", type: "bauble", lx: -8, ly: -162, r: 14, col: PAL.accent, band: "#FFFFFF", pat: "stripe", detach: true, burstVx: -315, burstVy: -240, floorY: FLOOR_Y + 24, fric: 0.962 },
        { id: "bauble_gold", type: "bauble", lx: 78, ly: -138, r: 14, col: PAL.ringLime, band: "#FFFFFF", pat: "dots", detach: true, burstVx: -180, burstVy: -260, floorY: FLOOR_Y - 5, fric: 0.956 },
        { id: "candy_cane_free", type: "cane", lx: 10, ly: -210, r: 16, col: PAL.popPink, band: "#FFFFFF", pat: "cane", detach: true, burstVx: -120, burstVy: -230, floorY: FLOOR_Y + 26, fric: 0.925 },
        { id: "bauble_magenta", type: "bauble", lx: 82, ly: -196, r: 13, col: PAL.ringLav, band: PAL.ringLime, pat: "zigzag", detach: true, burstVx: -35, burstVy: -255, floorY: FLOOR_Y + 22, fric: 0.958 },
        { id: "bauble_cobalt", type: "bauble", lx: -28, ly: -110, r: 14, col: PAL.potBlue, band: PAL.starGold, pat: "stripe", detach: true, burstVx: 75, burstVy: -250, floorY: FLOOR_Y + 28, fric: 0.962 },
        { id: "tinsel_1", type: "tinsel", lx: 16, ly: -264, r: 22, col: PAL.ringLime, band: "#E8FFBE", pat: "tinsel", detach: true, burstVx: -215, burstVy: -235, floorY: FLOOR_Y + 4, fric: 0.9 },
        { id: "tinsel_2", type: "tinsel", lx: 58, ly: -242, r: 22, col: PAL.ringLav, band: "#FFFFFF", pat: "tinsel", detach: true, burstVx: 45, burstVy: -225, floorY: FLOOR_Y + 16, fric: 0.9 },
        { id: "tap_gold", type: "bauble", lx: -50, ly: -120, r: 14, col: PAL.starGold, band: PAL.potBlue, pat: "dots", detach: false, layer: "front" },
        { id: "att_red_low", type: "bauble", lx: 98, ly: -108, r: 14, col: PAL.accent, band: "#FFFFFF", pat: "zigzag", detach: false, layer: "front" },
        { id: "att_teal_mid", type: "bauble", lx: 66, ly: -225, r: 13, col: PAL.ringLime, band: "#FFFFFF", pat: "stripe", detach: false, layer: "front" },
        { id: "att_blue_high", type: "bauble", lx: 18, ly: -290, r: 12, col: PAL.ringLav, band: PAL.starGold, pat: "dots", detach: false, layer: "front" },
        { id: "att_coral_low", type: "bauble", lx: 46, ly: -120, r: 13, col: PAL.popPink, band: "#FFFFFF", pat: "stripe", detach: false, layer: "front" },
        { id: "att_cane", type: "cane", lx: 52, ly: -176, r: 15, col: PAL.accent, band: "#FFFFFF", pat: "cane", detach: false, layer: "front" },
        { id: "att_back_1", type: "bauble", lx: -50, ly: -98, r: 13, col: PAL.ringLav, band: "#FFFFFF", pat: "zigzag", detach: false, layer: "back" },
        { id: "att_back_2", type: "bauble", lx: 88, ly: -158, r: 12, col: PAL.starGold, band: PAL.popPink, pat: "stripe", detach: false, layer: "back" },
      ].map((d) => ({
        ...d,
        detached: false,
        onFloor: false,
        squash: 0,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        rot: 0,
        rotV: 0,
        swing: 0,
        swingV: 0,
      }));

      fairyLights = [
        { lx: -50, ly: -96, tier: 0, col: PAL.accent, phase: 0.0 },
        { lx: -4, ly: -90, tier: 0, col: PAL.ringLime, phase: 1.2 },
        { lx: 52, ly: -92, tier: 0, col: PAL.ringLav, phase: 2.4 },
        { lx: 108, ly: -100, tier: 0, col: PAL.starGold, phase: 3.6 },
        { lx: 92, ly: -148, tier: 1, col: PAL.popPink, phase: 0.8 },
        { lx: 42, ly: -140, tier: 1, col: PAL.accent, phase: 2.0 },
        { lx: -14, ly: -145, tier: 1, col: PAL.ringLime, phase: 3.2 },
        { lx: -16, ly: -196, tier: 2, col: PAL.starGold, phase: 1.5 },
        { lx: 34, ly: -190, tier: 2, col: PAL.ringLav, phase: 2.7 },
        { lx: 80, ly: -198, tier: 2, col: PAL.popPink, phase: 0.4 },
        { lx: 62, ly: -244, tier: 3, col: PAL.accent, phase: 1.9 },
        { lx: 14, ly: -248, tier: 3, col: PAL.ringLime, phase: 3.1 },
        { lx: 34, ly: -295, tier: 4, col: PAL.starGold, phase: 4.2 },
      ];
    }

    const impulseTreeTier = (i: number, amt: number) => {
      treeState.tierVels[i] += amt;
    };
    function impulseAllOrnaments(power: number) {
      for (const d of decorations)
        if (!d.detached)
          d.swingV += (Math.random() - 0.5) * power + power * 0.25;
    }

    function triggerTreeCrashScatter() {
      treeState.fallen = true;
      for (const d of decorations) {
        if (d.detach && !d.detached) {
          const w = treeToWorld(d.lx, d.ly, treeState.angle);
          d.detached = true;
          d.onFloor = false;
          d.squash = 0;
          d.x = w.x;
          d.y = w.y;
          d.vx = d.burstVx;
          d.vy = d.burstVy;
          d.rot = treeState.angle;
          d.rotV =
            d.type === "bauble"
              ? (d.burstVx / Math.max(8, d.r)) * 0.9
              : (d.burstVx < 0 ? -1 : 1) * (4.5 + Math.random() * 4);
        }
      }
      gifts[0].bumped = true;
      gifts[0].vx = -120;
      gifts[0].vy = -120;
      gifts[0].targetAngle = -0.24;
      gifts[1].bumped = true;
      gifts[1].vx = 30;
      gifts[1].vy = -55;
      gifts[1].targetAngle = 0.08;
    }

    function updateTreeAndDecorations(dt: number) {
      for (let i = 0; i < 5; i++) {
        const acc =
          -155 * treeState.tierOffsets[i] - 7.5 * treeState.tierVels[i];
        treeState.tierVels[i] += acc * dt;
        treeState.tierOffsets[i] += treeState.tierVels[i] * dt;
        treeState.tierSquash[i] = lerp(
          treeState.tierSquash[i],
          0,
          Math.min(1, dt * 8)
        );
      }
      treeState.shakePower = Math.max(0, treeState.shakePower - dt * 2.2);

      for (const d of decorations) {
        if (!d.detached) {
          d.swingV += -Math.sin(d.swing + treeState.angle) * 32 * dt;
          d.swingV *= Math.exp(-3.1 * dt);
          d.swing += d.swingV * dt;
          if (treeState.fallen) d.swing = clamp(d.swing, 0.7, 2.25);
        } else {
          d.squash = Math.max(0, (d.squash || 0) - dt * 1.9);
          if (d.type === "bauble" && d.onFloor) {
            d.y = d.floorY;
            d.vy = 0;
            d.x += d.vx * dt;
            d.rotV = d.vx / Math.max(8, d.r);
            d.rot += d.rotV * dt;
            d.vx *= Math.pow(d.fric, dt * 60);
            if (Math.abs(d.vx) < 2) {
              d.vx = 0;
              d.rotV = 0;
            }
          } else {
            d.vy += 900 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.rot += d.rotV * dt;
            if (d.y >= d.floorY) {
              d.y = d.floorY;
              if (Math.abs(d.vy) > 42) {
                d.squash = clamp(Math.abs(d.vy) / 560, 0.06, 0.24);
                d.vy = -d.vy * 0.48;
                d.vx *= 0.86;
                d.rotV =
                  d.type === "bauble"
                    ? lerp(d.rotV, d.vx / Math.max(8, d.r), 0.78)
                    : d.rotV * 0.72;
              } else {
                d.vy = 0;
                if (d.type === "bauble") {
                  d.onFloor = true;
                  d.rotV = d.vx / Math.max(8, d.r);
                  d.squash = Math.max(d.squash, 0.06);
                } else {
                  d.vx *= Math.pow(d.fric, dt * 60);
                  d.rotV *= Math.pow(0.84, dt * 60);
                  if (Math.abs(d.vx) < 2) d.vx = 0;
                }
              }
            }
          }
          if (d.x < 135) {
            d.x = 135;
            d.vx = Math.abs(d.vx) * 0.55;
            if (d.type === "bauble") d.rotV = d.vx / Math.max(8, d.r);
          } else if (d.x > 1060) {
            d.x = 1060;
            d.vx = -Math.abs(d.vx) * 0.55;
            if (d.type === "bauble") d.rotV = d.vx / Math.max(8, d.r);
          }
        }
      }

      for (const g of gifts) {
        if (g.bumped) {
          g.vy += 680 * dt;
          g.x += g.vx * dt;
          g.y += g.vy * dt;
          g.angle = lerp(g.angle, g.targetAngle, Math.min(1, dt * 8));
          if (g.y >= g.baseFloorY) {
            g.y = g.baseFloorY;
            if (Math.abs(g.vy) > 30) {
              g.vy = -g.vy * 0.35;
              g.vx *= 0.65;
            } else {
              g.vy = 0;
              g.vx *= Math.pow(0.88, dt * 60);
            }
          }
        }
      }
    }

    function drawGift(g: any) {
      ctx!.save();
      ctx!.translate(g.x, g.y);
      ctx!.rotate(g.angle);
      ctx!.fillStyle = "rgba(0, 0, 0, 0.34)";
      oval(ctx!, 2, 3, g.w * 0.56, 7);
      ctx!.fill();
      ctx!.fillStyle = g.col;
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 2.8;
      ctx!.beginPath();
      drawRoundRect(ctx!, -g.w / 2, -g.h, g.w, g.h, 5);
      ctx!.fill();
      ctx!.save();
      ctx!.clip();
      if (halftoneDark) {
        ctx!.fillStyle = halftoneDark;
        ctx!.fillRect(2, -g.h, g.w * 0.5, g.h);
      }
      ctx!.fillStyle = "rgba(255,255,255,0.25)";
      ctx!.fillRect(-g.w / 2 + 2, -g.h + 2, g.w - 4, 8);
      if (g.pat === "dots") {
        ctx!.fillStyle = "rgba(255,255,255,0.28)";
        for (const [dx, dy] of [
          [-13, -12],
          [12, -26],
          [-11, -28],
          [13, -10],
        ]) {
          circle(ctx!, dx, dy, 3.2);
          ctx!.fill();
        }
      }
      ctx!.restore();
      ctx!.beginPath();
      drawRoundRect(ctx!, -g.w / 2, -g.h, g.w, g.h, 5);
      ctx!.stroke();

      ctx!.fillStyle = g.rib;
      ctx!.fillRect(-5, -g.h + 1, 10, g.h - 2);
      ctx!.fillRect(-g.w / 2 + 1, -g.h * 0.56, g.w - 2, 8);
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 2.0;
      ctx!.strokeRect(-5, -g.h + 1, 10, g.h - 2);
      ctx!.fillStyle = g.rib;
      oval(ctx!, -8.5, -g.h - 4.5, 9, 5.5, -0.35);
      ctx!.fill();
      ctx!.stroke();
      oval(ctx!, 8.5, -g.h - 4.5, 9, 5.5, 0.35);
      ctx!.fill();
      ctx!.stroke();
      ctx!.restore();
    }

    function drawBoughTierShape(
      c: CanvasRenderingContext2D,
      hw: number,
      h: number,
      squishBottom: number
    ) {
      const sq = squishBottom * 34;
      c.beginPath();
      c.moveTo(0, -h * 0.28);
      c.quadraticCurveTo(hw * 0.45, h * 0.06, hw * 0.88, h * 0.48);
      c.quadraticCurveTo(hw * 0.99, h * 0.6, hw, h * 0.71);
      c.quadraticCurveTo(hw * 0.76, h * 0.99, hw * 0.5, h * 0.8);
      c.quadraticCurveTo(hw * 0.25, h * 1.04, 0, h * 0.86);
      c.quadraticCurveTo(
        -hw * 0.25,
        h * 1.04 - sq * 0.4,
        -hw * 0.5,
        h * 0.8 - sq * 0.6
      );
      c.quadraticCurveTo(
        -hw * 0.76,
        h * 0.99 - sq * 0.9,
        -hw + sq * 0.5,
        h * 0.71 - sq
      );
      c.quadraticCurveTo(
        -hw * 0.97 + sq * 0.45,
        h * 0.6 - sq * 0.85,
        -hw * 0.86 + sq * 0.4,
        h * 0.48 - sq * 0.7
      );
      c.quadraticCurveTo(-hw * 0.45, h * 0.06 - sq * 0.3, 0, -h * 0.28);
      c.closePath();
    }

    const TIERS = [
      { ly: -132, halfW: 112, h: 68 },
      { ly: -180, halfW: 95, h: 66 },
      { ly: -228, halfW: 78, h: 62 },
      { ly: -275, halfW: 60, h: 58 },
      { ly: -323, halfW: 41, h: 54 },
    ];

    function drawGoldCrown(capY: number) {
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 1.7;
      circle(ctx!, 0, capY - 4.0, 3.0);
      ctx!.stroke();
      ctx!.fillStyle = PAL.starGold;
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 1.8;
      ctx!.beginPath();
      drawRoundRect(ctx!, -4.6, capY - 2.3, 9.2, 5.2, 1.5);
      ctx!.fill();
      ctx!.save();
      ctx!.clip();
      ctx!.fillStyle = "#D69518";
      ctx!.fillRect(0.6, capY - 2.3, 4.5, 5.2);
      ctx!.fillStyle = "#FFF3B0";
      ctx!.fillRect(-3.4, capY - 1.7, 2.0, 4.0);
      ctx!.restore();
      ctx!.beginPath();
      drawRoundRect(ctx!, -4.6, capY - 2.3, 9.2, 5.2, 1.5);
      ctx!.stroke();
    }

    function drawBaubleShape(
      x: number,
      y: number,
      r: number,
      col: string,
      bandCol: string,
      pat: string,
      patternRot: number,
      withHanger: boolean,
      squash = 0
    ) {
      ctx!.save();
      ctx!.translate(x, y + r * squash * 0.65);
      ctx!.scale(1 + squash, 1 - squash);

      ctx!.fillStyle = col;
      circle(ctx!, 0, 0, r);
      ctx!.fill();
      ctx!.save();
      circle(ctx!, 0, 0, r);
      ctx!.clip();
      ctx!.save();
      ctx!.rotate(patternRot);
      if (pat === "stripe") {
        ctx!.fillStyle = bandCol;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 1.7;
        ctx!.beginPath();
        ctx!.moveTo(-r - 2, -r * 0.22);
        ctx!.quadraticCurveTo(0, -r * 0.02, r + 2, -r * 0.22);
        ctx!.lineTo(r + 2, r * 0.2);
        ctx!.quadraticCurveTo(0, r * 0.4, -r - 2, r * 0.2);
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();

        ctx!.fillStyle = bandCol === PAL.starGold ? "#FFFFFF" : PAL.starGold;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 1.4;
        ctx!.beginPath();
        for (let k = 0; k < 8; k++) {
          const sr = k % 2 === 0 ? r * 0.29 : r * 0.1;
          const sa = (k / 8) * Math.PI * 2;
          const sx = r * 0.14 + Math.cos(sa) * sr;
          const sy = -r * 0.44 + Math.sin(sa) * sr;
          k === 0 ? ctx!.moveTo(sx, sy) : ctx!.lineTo(sx, sy);
        }
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();

        ctx!.fillStyle = bandCol;
        circle(ctx!, -r * 0.34, r * 0.5, r * 0.11);
        ctx!.fill();
        circle(ctx!, r * 0.2, r * 0.56, r * 0.08);
        ctx!.fill();
      } else if (pat === "zigzag") {
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 5.2;
        ctx!.lineJoin = "round";
        ctx!.lineCap = "round";
        ctx!.beginPath();
        for (let k = -3; k <= 3; k++) {
          const px = k * (r * 0.38);
          const py = ((k & 1) !== 0 ? -r * 0.18 : r * 0.18) + r * 0.08;
          k === -3 ? ctx!.moveTo(px, py) : ctx!.lineTo(px, py);
        }
        ctx!.stroke();
        ctx!.strokeStyle = bandCol;
        ctx!.lineWidth = 2.8;
        ctx!.stroke();

        ctx!.fillStyle = PAL.starGold;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 1.4;
        ctx!.beginPath();
        ctx!.moveTo(-r * 0.12, -r * 0.68);
        ctx!.lineTo(r * 0.08, -r * 0.45);
        ctx!.lineTo(-r * 0.12, -r * 0.22);
        ctx!.lineTo(-r * 0.32, -r * 0.45);
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();

        ctx!.fillStyle = bandCol;
        circle(ctx!, -r * 0.34, r * 0.48, r * 0.1);
        ctx!.fill();
        circle(ctx!, r * 0.34, r * 0.5, r * 0.1);
        ctx!.fill();
      } else if (pat === "dots") {
        ctx!.fillStyle = bandCol;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 1.6;
        circle(ctx!, r * 0.16, -r * 0.14, r * 0.4);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = bandCol === PAL.starGold ? "#FFFFFF" : PAL.starGold;
        circle(ctx!, r * 0.16, -r * 0.14, r * 0.22);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = "#FFFFFF";
        circle(ctx!, r * 0.12, -r * 0.18, r * 0.08);
        ctx!.fill();

        ctx!.fillStyle = bandCol;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 1.2;
        for (const [dx, dy, dr] of [
          [-r * 0.48, -r * 0.26, r * 0.14],
          [-r * 0.4, r * 0.38, r * 0.17],
          [r * 0.2, r * 0.54, r * 0.13],
        ]) {
          circle(ctx!, dx, dy, dr);
          ctx!.fill();
          ctx!.stroke();
        }
      }
      ctx!.restore();

      ctx!.fillStyle = "rgba(11, 11, 18, 0.20)";
      ctx!.beginPath();
      ctx!.arc(0, 0, r + 2, -0.35, Math.PI * 0.85, false);
      ctx!.quadraticCurveTo(
        r * 0.18,
        r * 0.22,
        (r + 2) * Math.cos(-0.35),
        (r + 2) * Math.sin(-0.35)
      );
      ctx!.closePath();
      ctx!.fill();
      if (halftoneDark) {
        ctx!.fillStyle = halftoneDark;
        ctx!.fill();
      }
      ctx!.restore();

      ctx!.strokeStyle = "rgba(255, 255, 255, 0.28)";
      ctx!.lineWidth = 1.8;
      ctx!.lineCap = "round";
      ctx!.beginPath();
      ctx!.arc(0, 0, r - 2.3, 0.25, 1.35);
      ctx!.stroke();

      ctx!.fillStyle = "#FFFFFF";
      oval(ctx!, -r * 0.38, -r * 0.38, r * 0.3, r * 0.16, -0.68);
      ctx!.fill();
      circle(ctx!, -r * 0.14, -r * 0.6, r * 0.09);
      ctx!.fill();

      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 2.5;
      circle(ctx!, 0, 0, r);
      ctx!.stroke();

      if (withHanger) {
        drawGoldCrown(-r - 0.5);
      } else {
        ctx!.save();
        ctx!.rotate(patternRot);
        drawGoldCrown(-r - 0.2);
        ctx!.restore();
      }
      ctx!.restore();
    }

    function drawStarShape(
      x: number,
      y: number,
      r: number,
      col: string,
      innerCol: string
    ) {
      ctx!.save();
      ctx!.translate(x, y);
      ctx!.fillStyle = col;
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 2.8;
      ctx!.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.44;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        i === 0
          ? ctx!.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
          : ctx!.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx!.closePath();
      ctx!.fill();
      ctx!.stroke();
      ctx!.fillStyle = innerCol;
      ctx!.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r * 0.48 : r * 0.22;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        i === 0
          ? ctx!.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
          : ctx!.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx!.closePath();
      ctx!.fill();
      ctx!.restore();
    }

    function drawCandyCaneShape(x: number, y: number, s: number) {
      ctx!.save();
      ctx!.translate(x, y);
      ctx!.scale(s, s);
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";
      ctx!.beginPath();
      ctx!.moveTo(0, 14);
      ctx!.lineTo(0, -10);
      ctx!.arc(7, -10, 7, Math.PI, 0, false);
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 12;
      ctx!.stroke();
      ctx!.strokeStyle = "#FFFFFF";
      ctx!.lineWidth = 7.4;
      ctx!.stroke();
      ctx!.strokeStyle = PAL.popPink;
      ctx!.lineWidth = 7.2;
      ctx!.setLineDash([5, 6]);
      ctx!.stroke();
      ctx!.setLineDash([]);
      ctx!.restore();
    }

    function drawLooseTinselShape(
      x: number,
      y: number,
      s: number,
      col = PAL.ringLime,
      hi = "#E8FFBE"
    ) {
      ctx!.save();
      ctx!.translate(x, y);
      ctx!.scale(s, s);
      ctx!.lineCap = "round";
      ctx!.beginPath();
      ctx!.moveTo(-22, 4);
      ctx!.bezierCurveTo(-10, -12, 6, 14, 22, -4);
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 9.0;
      ctx!.stroke();
      ctx!.strokeStyle = col;
      ctx!.lineWidth = 5.2;
      ctx!.stroke();
      ctx!.strokeStyle = hi;
      ctx!.lineWidth = 1.9;
      ctx!.setLineDash([4, 6]);
      ctx!.stroke();
      ctx!.setLineDash([]);
      ctx!.restore();
    }

    function drawOrnamentTreeLocal(d: any) {
      ctx!.save();
      ctx!.translate(d.lx, d.ly);
      ctx!.rotate(d.swing);
      if (d.type === "star") drawStarShape(0, 0, d.r, d.col, d.band);
      else if (d.type === "cane") drawCandyCaneShape(0, 12, 1.0);
      else if (d.type === "tinsel")
        drawLooseTinselShape(0, 0, 1.0, d.col, d.band);
      else drawBaubleShape(0, d.r + 3, d.r, d.col, d.band, d.pat, 0, true);
      ctx!.restore();
    }

    function drawTreeBackLayer() {
      const fallT = clamp(-treeState.angle / Math.abs(FALLEN_ANGLE), 0, 1);
      const s = smoothstep(fallT);
      const leanX = Math.sin(treeState.angle) * 26;
      const shX = lerp(TREE_PIVOT_X + 34 + leanX * 0.4, TREE_PIVOT_X - 166, s);
      const shY = lerp(TREE_PIVOT_Y + 4, FLOOR_Y + 24, s);
      const shRx = lerp(60, 182, s);
      const shRy = lerp(12, 20, s);
      ctx!.fillStyle = `rgba(0, 0, 0, ${lerp(0.38, 0.34, s).toFixed(3)})`;
      oval(ctx!, shX, shY, shRx, shRy);
      ctx!.fill();

      ctx!.save();
      ctx!.translate(TREE_PIVOT_X, TREE_PIVOT_Y);
      ctx!.rotate(treeState.angle);

      ctx!.save();
      ctx!.translate(34, 0);

      const potBody = () => {
        ctx!.beginPath();
        ctx!.moveTo(-34, 0);
        ctx!.lineTo(-43, -52);
        ctx!.lineTo(43, -52);
        ctx!.lineTo(34, 0);
        ctx!.closePath();
      };
      potBody();
      ctx!.fillStyle = PAL.potBlue;
      ctx!.fill();
      ctx!.save();
      potBody();
      ctx!.clip();
      ctx!.fillStyle = PAL.potHi;
      ctx!.beginPath();
      ctx!.moveTo(-29, -3);
      ctx!.lineTo(-36, -50);
      ctx!.lineTo(-14, -50);
      ctx!.lineTo(-10, -3);
      ctx!.closePath();
      ctx!.fill();
      ctx!.fillStyle = PAL.potSh;
      ctx!.beginPath();
      ctx!.moveTo(14, 1);
      ctx!.lineTo(18, -52);
      ctx!.lineTo(44, -52);
      ctx!.lineTo(36, 1);
      ctx!.closePath();
      ctx!.fill();
      if (halftoneDark) {
        ctx!.fillStyle = halftoneDark;
        ctx!.fillRect(4, -52, 42, 54);
      }
      ctx!.restore();
      potBody();
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 3.0;
      ctx!.stroke();

      ctx!.fillStyle = PAL.ringLav;
      ctx!.beginPath();
      drawRoundRect(ctx!, -48, -64, 96, 16, 7);
      ctx!.fill();
      ctx!.save();
      ctx!.clip();
      ctx!.fillStyle = PAL.ringLavHi;
      ctx!.fillRect(-48, -64, 96, 5);
      ctx!.fillStyle = PAL.ringLime;
      ctx!.fillRect(-48, -56, 96, 5);
      ctx!.fillStyle = PAL.accent;
      for (let dx = -34; dx <= 34; dx += 17) {
        ctx!.beginPath();
        ctx!.moveTo(dx, -60);
        ctx!.lineTo(dx + 3.5, -56);
        ctx!.lineTo(dx, -52);
        ctx!.lineTo(dx - 3.5, -56);
        ctx!.closePath();
        ctx!.fill();
      }
      ctx!.restore();
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 2.8;
      ctx!.beginPath();
      drawRoundRect(ctx!, -48, -64, 96, 16, 7);
      ctx!.stroke();

      ctx!.fillStyle = "#4B2E22";
      ctx!.beginPath();
      ctx!.rect(-13, -112, 26, 50);
      ctx!.fill();
      ctx!.save();
      ctx!.clip();
      ctx!.fillStyle = "#6E4534";
      ctx!.fillRect(-13, -112, 9, 50);
      ctx!.fillStyle = "#311B13";
      ctx!.fillRect(-13, -112, 26, 36);
      ctx!.restore();
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 2.8;
      ctx!.strokeRect(-13, -112, 26, 50);
      ctx!.restore();

      const topOff =
        treeState.tierOffsets[4] * 0.6 + treeState.tierSquash[4] * 0.5;
      ctx!.fillStyle = PAL.starGold;
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = 2.2;
      ctx!.beginPath();
      ctx!.moveTo(30.5, -336 + topOff);
      ctx!.lineTo(34, -356 + topOff);
      ctx!.lineTo(37.5, -336 + topOff);
      ctx!.closePath();
      ctx!.fill();
      ctx!.stroke();

      const sqF = clamp(Math.abs(treeState.angle) / 1.5, 0, 1);
      for (let i = 0; i < TIERS.length; i++) {
        const tr = TIERS[i];
        ctx!.save();
        ctx!.translate(34, tr.ly + treeState.tierOffsets[i] * 0.6);
        ctx!.fillStyle = PAL.pineDark;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 2.8;
        drawBoughTierShape(
          ctx!,
          tr.halfW * 1.03,
          tr.h * 1.02,
          sqF * (1 - i * 0.14)
        );
        ctx!.fill();
        ctx!.stroke();
        ctx!.restore();
      }
      for (const d of decorations)
        if (!d.detached && d.layer === "back") drawOrnamentTreeLocal(d);
      ctx!.restore();
    }

    function drawTreeFrontLayer() {
      ctx!.save();
      ctx!.translate(TREE_PIVOT_X, TREE_PIVOT_Y);
      ctx!.rotate(treeState.angle);
      const sqF = clamp(Math.abs(treeState.angle) / 1.5, 0, 1);
      const gCols = [PAL.ringLime, PAL.ringLav, PAL.accent];
      const gHi = ["#E8FFBE", "#FFFFFF", "#D9F4FF"];

      for (let i = 0; i < TIERS.length; i++) {
        const tr = TIERS[i];
        const sq = sqF * (1 - i * 0.14);
        ctx!.save();
        ctx!.translate(
          34,
          tr.ly + treeState.tierOffsets[i] + treeState.tierSquash[i]
        );
        drawBoughTierShape(ctx!, tr.halfW, tr.h, sq);
        ctx!.fillStyle = PAL.pineMid;
        ctx!.fill();

        ctx!.save();
        ctx!.clip();
        ctx!.fillStyle = PAL.pineHi;
        ctx!.beginPath();
        ctx!.moveTo(-tr.halfW * 0.22, -tr.h * 0.3);
        ctx!.quadraticCurveTo(
          tr.halfW * 0.44,
          tr.h * 0.04,
          tr.halfW * 0.96,
          tr.h * 0.62
        );
        ctx!.lineTo(tr.halfW * 0.28, tr.h * 0.62);
        ctx!.quadraticCurveTo(
          0,
          tr.h * 0.14,
          -tr.halfW * 0.22,
          -tr.h * 0.3
        );
        ctx!.closePath();
        ctx!.fill();

        ctx!.strokeStyle = PAL.ringLime;
        ctx!.lineWidth = 2.6;
        ctx!.globalAlpha = 0.36;
        ctx!.lineCap = "round";
        ctx!.beginPath();
        ctx!.moveTo(2, -tr.h * 0.22);
        ctx!.quadraticCurveTo(
          tr.halfW * 0.44,
          tr.h * 0.08,
          tr.halfW * 0.86,
          tr.h * 0.56
        );
        ctx!.stroke();
        ctx!.globalAlpha = 1;

        ctx!.fillStyle = PAL.pineDark;
        ctx!.beginPath();
        ctx!.moveTo(-tr.halfW - 4, tr.h * 0.62 - sq * 22);
        ctx!.quadraticCurveTo(
          -tr.halfW * 0.46,
          tr.h * 0.7 - sq * 12,
          0,
          tr.h * 0.66 - sq * 5
        );
        ctx!.quadraticCurveTo(
          tr.halfW * 0.46,
          tr.h * 0.7,
          tr.halfW + 4,
          tr.h * 0.62
        );
        ctx!.lineTo(tr.halfW + 6, tr.h * 1.15);
        ctx!.lineTo(-tr.halfW - 6, tr.h * 1.15);
        ctx!.closePath();
        ctx!.fill();
        if (halftoneDark) {
          ctx!.fillStyle = halftoneDark;
          ctx!.fill();
        }

        if (i < 3) {
          const sqPx = sq * 34;
          const gx1 = -tr.halfW * 0.92 + sqPx * 0.35;
          const gy1 = tr.h * 0.39 - sqPx * 0.52;
          const gcx = 0;
          const gcy = tr.h * 0.72 - sqPx * 0.24;
          const gx2 = tr.halfW * 0.92;
          const gy2 = tr.h * 0.36;
          ctx!.lineCap = "round";
          ctx!.beginPath();
          ctx!.moveTo(gx1, gy1);
          ctx!.quadraticCurveTo(gcx, gcy, gx2, gy2);
          ctx!.strokeStyle = PAL.ink;
          ctx!.lineWidth = 8.4;
          ctx!.stroke();
          ctx!.strokeStyle = gCols[i];
          ctx!.lineWidth = 4.6;
          ctx!.stroke();
          ctx!.strokeStyle = gHi[i];
          ctx!.lineWidth = 1.9;
          ctx!.setLineDash([4, 7]);
          ctx!.stroke();
          ctx!.setLineDash([]);
          for (const u of [0.22, 0.5, 0.78]) {
            const mu = 1 - u;
            const bx = mu * mu * gx1 + 2 * mu * u * gcx + u * u * gx2;
            const by = mu * mu * gy1 + 2 * mu * u * gcy + u * u * gy2;
            ctx!.fillStyle = PAL.starGold;
            ctx!.strokeStyle = PAL.ink;
            ctx!.lineWidth = 1.6;
            circle(ctx!, bx, by, 3.0);
            ctx!.fill();
            ctx!.stroke();
          }
        }
        ctx!.restore();

        drawBoughTierShape(ctx!, tr.halfW, tr.h, sq);
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 2.9;
        ctx!.stroke();

        ctx!.strokeStyle = "#09392A";
        ctx!.lineWidth = 2.0;
        ctx!.lineCap = "round";
        ctx!.beginPath();
        ctx!.moveTo(-tr.halfW * 0.3, tr.h * 0.3);
        ctx!.quadraticCurveTo(
          -tr.halfW * 0.14,
          tr.h * 0.41,
          -tr.halfW * 0.01,
          tr.h * 0.32
        );
        ctx!.moveTo(tr.halfW * 0.16, tr.h * 0.4);
        ctx!.quadraticCurveTo(
          tr.halfW * 0.3,
          tr.h * 0.49,
          tr.halfW * 0.43,
          tr.h * 0.39
        );
        ctx!.stroke();
        ctx!.restore();
      }

      const lightPts = fairyLights.map((f) => ({
        ...f,
        fx: f.lx,
        fy:
          f.ly +
          treeState.tierOffsets[f.tier] * 0.85 +
          treeState.tierSquash[f.tier] * 0.6,
      }));
      ctx!.strokeStyle = "#0D261C";
      ctx!.lineWidth = 2.2;
      ctx!.lineCap = "round";
      ctx!.beginPath();
      lightPts.forEach((p, idx) => {
        if (idx === 0) ctx!.moveTo(p.fx, p.fy);
        else {
          const prev = lightPts[idx - 1];
          ctx!.quadraticCurveTo(
            (prev.fx + p.fx) * 0.5,
            (prev.fy + p.fy) * 0.5 + 6,
            p.fx,
            p.fy
          );
        }
      });
      ctx!.stroke();

      for (const f of lightPts) {
        const pulse = 0.65 + 0.35 * Math.sin(starTime * 3.8 + f.phase);
        ctx!.save();
        ctx!.globalCompositeOperation = "lighter";
        ctx!.globalAlpha = 0.38 * pulse;
        ctx!.fillStyle = f.col;
        circle(ctx!, f.fx, f.fy, 16);
        ctx!.fill();
        ctx!.restore();
        ctx!.fillStyle = f.col;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 1.9;
        circle(ctx!, f.fx, f.fy, 5.0);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = "#FFFFFF";
        circle(ctx!, f.fx - 1.4, f.fy - 1.4, 1.7);
        ctx!.fill();
      }

      for (const d of decorations)
        if (!d.detached && d.layer !== "back") drawOrnamentTreeLocal(d);
      ctx!.restore();
    }

    function drawTreeForegroundSprigs(mode: string) {
      ctx!.save();
      ctx!.translate(TREE_PIVOT_X, TREE_PIVOT_Y);
      ctx!.rotate(treeState.angle);
      const sprigs =
        mode === "upright"
          ? [
              { x: 18, y: -195, rx: 46, ry: 24, rot: -0.22 },
              { x: 46, y: -232, rx: 34, ry: 18, rot: 0.18 },
              { x: 12, y: -252, rx: 28, ry: 15, rot: -0.3 },
            ]
          : [
              { x: 48, y: -286, rx: 44, ry: 23, rot: 0.4 },
              { x: 24, y: -248, rx: 46, ry: 24, rot: -0.22 },
              { x: 56, y: -322, rx: 28, ry: 16, rot: 0.2 },
            ];
      for (const sp of sprigs) {
        ctx!.save();
        ctx!.translate(sp.x, sp.y + treeState.tierOffsets[3] * 0.7);
        ctx!.rotate(sp.rot);
        ctx!.fillStyle = PAL.pineMid;
        ctx!.strokeStyle = PAL.ink;
        ctx!.lineWidth = 2.8;
        ctx!.beginPath();
        ctx!.moveTo(-sp.rx, 0);
        ctx!.quadraticCurveTo(-sp.rx * 0.4, -sp.ry, 0, -sp.ry * 0.65);
        ctx!.quadraticCurveTo(sp.rx * 0.5, -sp.ry, sp.rx, 0);
        ctx!.quadraticCurveTo(sp.rx * 0.45, sp.ry * 0.85, 0, sp.ry * 0.5);
        ctx!.quadraticCurveTo(-sp.rx * 0.5, sp.ry * 0.85, -sp.rx, 0);
        ctx!.closePath();
        ctx!.fill();
        ctx!.stroke();
        ctx!.strokeStyle = PAL.pineHi;
        ctx!.lineWidth = 2.2;
        ctx!.lineCap = "round";
        ctx!.beginPath();
        ctx!.moveTo(-sp.rx * 0.45, -sp.ry * 0.2);
        ctx!.quadraticCurveTo(
          0,
          -sp.ry * 0.45,
          sp.rx * 0.45,
          -sp.ry * 0.2
        );
        ctx!.stroke();
        ctx!.restore();
      }
      ctx!.restore();
    }

    function drawDetachedDecorations() {
      const list = decorations
        .filter((d) => d.detached)
        .sort((a, b) => a.y - b.y);
      for (const d of list) {
        const sc = clamp(1 - Math.max(0, d.floorY - d.y) / 220, 0.35, 1);
        ctx!.fillStyle = `rgba(0, 0, 0, ${0.34 * sc})`;
        oval(
          ctx!,
          d.x + 3,
          d.floorY + (d.type === "bauble" ? d.r * 0.72 : 5),
          d.r * 0.95 * sc,
          6 * sc
        );
        ctx!.fill();
        if (d.type === "bauble") {
          const capHop =
            d.onFloor && Math.abs(d.vx) > 2
              ? Math.pow(Math.max(0, Math.cos(d.rot + Math.PI)), 6) *
                1.8 *
                smoothstep(Math.abs(d.vx) / 40)
              : 0;
          drawBaubleShape(
            d.x,
            d.y - capHop,
            d.r,
            d.col,
            d.band,
            d.pat,
            d.rot,
            false,
            d.squash || 0
          );
        } else if (d.type === "star") {
          ctx!.save();
          ctx!.translate(d.x, d.y);
          ctx!.rotate(d.rot * 0.35);
          drawStarShape(0, 0, d.r * 0.95, d.col, d.band);
          ctx!.restore();
        } else if (d.type === "cane") {
          ctx!.save();
          ctx!.translate(d.x, d.y);
          ctx!.rotate(d.rot * 0.45 + 1.1);
          drawCandyCaneShape(0, 0, 1.0);
          ctx!.restore();
        } else if (d.type === "tinsel") {
          ctx!.save();
          ctx!.translate(d.x, d.y);
          ctx!.rotate(d.rot * 0.2);
          drawLooseTinselShape(0, 0, 1.0, d.col, d.band);
          ctx!.restore();
        }
      }
    }

    const catState = {
      hipX: 240,
      hipY: FLOOR_Y - 39,
      shoulderX: 290,
      shoulderY: FLOOR_Y - 41,
      spineArch: 0,
      facing: 1,
      crouch: 0,
      headX: 306,
      headY: FLOOR_Y - 66,
      headAngle: 0,
      headTurn: 0.72,
      headScaleX: 1,
      headScaleY: 1,
      eyeOpen: 1,
      pupilScale: 0.42,
      lookX: 850,
      lookY: 220,
      earFlatten: 0,
      mouth: "smile",
      whiskerAmp: 0.04,
      tailBaseAng: -1.7,
      tailCurl: -0.58,
      tailWaveAmp: 0.12,
      tailWaveFreq: 4.5,
      paws: [
        { x: 296, y: FLOOR_Y + 2, curl: 0, pad: false },
        { x: 286, y: FLOOR_Y + 3, curl: 0, pad: false },
        { x: 246, y: FLOOR_Y + 2, curl: 0, pad: false },
        { x: 236, y: FLOOR_Y + 3, curl: 0, pad: false },
      ],
      zLayer: "front",
      shadowY: FLOOR_Y + 3,
      shadowAlpha: 1,
    };

    const CAT = {
      white: "#FFFBF4",
      far: "#D6DCEF",
      shade: "#E4E7F7",
      pink: "#FF9DBB",
      line: 2.8,
    };

    function catLimb(
      x: number,
      y: number,
      paw: { x: number; y: number },
      bend: number,
      width: number
    ) {
      return (color: string, extra: number) => {
        ctx!.strokeStyle = color;
        ctx!.lineWidth = width + extra;
        ctx!.lineCap = "round";
        ctx!.beginPath();
        ctx!.moveTo(x, y);
        ctx!.quadraticCurveTo(
          (x + paw.x) / 2 + bend,
          (y + paw.y) / 2,
          paw.x,
          paw.y - 2
        );
        ctx!.stroke();
      };
    }

    function drawPaw(
      p: { x: number; y: number; curl?: number; pad?: boolean },
      fill: string
    ) {
      const f = catState.facing;
      ctx!.save();
      ctx!.translate(p.x, p.y - 1);
      ctx!.rotate((p.curl || 0) * f);
      ctx!.scale(f, 1);
      ctx!.fillStyle = fill;
      ctx!.strokeStyle = PAL.ink;
      ctx!.lineWidth = CAT.line;
      ctx!.lineCap = "round";
      oval(ctx!, 3, 0, 10.5, 7.2);
      ctx!.fill();
      ctx!.stroke();
      if (p.pad) {
        ctx!.fillStyle = CAT.pink;
        oval(ctx!, 2.5, 1.5, 4, 3);
        ctx!.fill();
        for (const [x, y] of [
          [6.5, -3.2],
          [9.5, 0],
          [8, 3.5],
        ]) {
          circle(ctx!, x, y, 1.6);
          ctx!.fill();
        }
      } else {
        ctx!.lineWidth = 1.7;
        ctx!.beginPath();
        ctx!.moveTo(6, 6);
        ctx!.lineTo(6, 2.5);
        ctx!.moveTo(10, 4.8);
        ctx!.lineTo(9.5, 1.8);
        ctx!.stroke();
      }
      ctx!.restore();
    }

    function drawFluffyTail(x: number, y: number) {
      const pts = [{ x, y }];
      let a = catState.tailBaseAng;
      for (let i = 1; i <= 7; i++) {
        a +=
          catState.tailCurl * (i / 7) * 0.36 +
          Math.sin(starTime * catState.tailWaveFreq - i * 0.62) *
            catState.tailWaveAmp;
        pts.push({
          x: pts[i - 1].x + Math.cos(a) * 12,
          y: pts[i - 1].y + Math.sin(a) * 12,
        });
      }
      for (const [color, extra] of [
        [PAL.ink, 2.8],
        [CAT.white, 0],
      ] as [string, number][]) {
        ctx!.fillStyle = color;
        for (let n = 0; n <= 28; n++) {
          const u = n / 4;
          const i = Math.min(6, Math.floor(u));
          const k = u - i;
          circle(
            ctx!,
            lerp(pts[i].x, pts[i + 1].x, k),
            lerp(pts[i].y, pts[i + 1].y, k),
            6 + 3.5 * Math.sin((u / 7) * Math.PI * 0.85) + extra
          );
          ctx!.fill();
        }
      }
    }

    function drawCartoonHead() {
      const s = catState;
      const turn = s.headTurn;
      const flat = s.earFlatten;
      const mouth = s.mouth;
      ctx!.save();
      ctx!.translate(s.headX, s.headY - 3);
      ctx!.rotate(s.headAngle);
      ctx!.scale(s.headScaleX * 1.06, s.headScaleY * 1.06);
      ctx!.lineJoin = "round";
      ctx!.lineCap = "round";
      ctx!.strokeStyle = PAL.ink;

      for (const side of [-1, 1]) {
        ctx!.save();
        ctx!.translate(side * 19 + turn * 2, -17 + flat * 6);
        ctx!.rotate(side * (0.38 + flat * 0.8));
        ctx!.beginPath();
        ctx!.moveTo(-13, 8);
        ctx!.quadraticCurveTo(-11, -14, -3, -21);
        ctx!.quadraticCurveTo(0, -24, 3, -21);
        ctx!.quadraticCurveTo(11, -14, 13, 8);
        ctx!.closePath();
        ctx!.fillStyle = CAT.white;
        ctx!.lineWidth = CAT.line;
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = CAT.pink;
        ctx!.beginPath();
        ctx!.moveTo(-7, 4);
        ctx!.quadraticCurveTo(-5, -12, 0, -16);
        ctx!.quadraticCurveTo(5, -12, 7, 4);
        ctx!.closePath();
        ctx!.fill();
        ctx!.restore();
      }

      ctx!.fillStyle = CAT.white;
      ctx!.lineWidth = CAT.line;
      ctx!.beginPath();
      ctx!.moveTo(0, -27);
      ctx!.bezierCurveTo(21, -27, 33, -13, 32, 4);
      ctx!.lineTo(38, 12);
      ctx!.lineTo(31, 13);
      ctx!.lineTo(33, 18);
      ctx!.bezierCurveTo(26, 26, 14, 28, 0, 28);
      ctx!.bezierCurveTo(-14, 28, -26, 26, -33, 18);
      ctx!.lineTo(-31, 13);
      ctx!.lineTo(-38, 12);
      ctx!.lineTo(-32, 4);
      ctx!.bezierCurveTo(-33, -13, -21, -27, 0, -27);
      ctx!.closePath();
      ctx!.fill();
      ctx!.stroke();
      ctx!.lineWidth = 2.2;
      ctx!.beginPath();
      ctx!.moveTo(-5, -26);
      ctx!.quadraticCurveTo(-3, -36, 6, -35);
      ctx!.quadraticCurveTo(0, -32, 3, -26.5);
      ctx!.fill();
      ctx!.stroke();

      const fx = turn * 7;
      const dx = s.lookX - s.headX;
      const dy = s.lookY - s.headY;
      const d = Math.hypot(dx, dy) || 1;
      const px = (dx / d) * 2.4;
      const py = (dy / d) * 2.2;
      const closed = s.eyeOpen < 0.35 || mouth === "happy_open";
      for (const side of [-1, 1]) {
        ctx!.save();
        ctx!.translate(fx + side * 13, 0);
        ctx!.scale(1 - Math.max(0, turn * side) * 0.16, 1);
        ctx!.strokeStyle = PAL.ink;
        if (closed) {
          ctx!.lineWidth = 3;
          ctx!.beginPath();
          ctx!.arc(0, 3, 7.5, Math.PI * 1.12, Math.PI * 1.88);
          ctx!.stroke();
        } else {
          const r = 4.5 + 4 * clamp(s.pupilScale, 0, 1);
          ctx!.fillStyle = "#FFFFFF";
          oval(ctx!, 0, 0, 9.5, 11.2 * clamp(s.eyeOpen, 0.6, 1.18));
          ctx!.fill();
          ctx!.lineWidth = 2.4;
          ctx!.stroke();
          ctx!.save();
          ctx!.clip();
          ctx!.fillStyle = "#2FB4F5";
          oval(ctx!, px, py, r, r * 1.18);
          ctx!.fill();
          ctx!.fillStyle = "#171326";
          oval(ctx!, px, py - 0.6, r * 0.72, r * 0.9);
          ctx!.fill();
          ctx!.fillStyle = "#FFFFFF";
          circle(ctx!, px - 2.4, py - 3.6, 2.8);
          ctx!.fill();
          circle(ctx!, px + 2.6, py + 3, 1.3);
          ctx!.fill();
          ctx!.restore();
        }
        if (mouth === "gasp" || mouth === "grin") {
          const y = mouth === "gasp" ? -18 : -15.5;
          ctx!.lineWidth = 2.4;
          ctx!.beginPath();
          ctx!.moveTo(-side * 4.5, y + (mouth === "gasp" ? -2 : 2));
          ctx!.lineTo(side * 4.5, y);
          ctx!.stroke();
        }
        ctx!.fillStyle = "rgba(255,110,155,0.38)";
        oval(ctx!, side * 8, 14, 6.5, 3.8);
        ctx!.fill();
        ctx!.restore();
      }

      const mx = turn * 8.5;
      ctx!.fillStyle = PAL.catNose;
      ctx!.lineWidth = 1.6;
      ctx!.beginPath();
      ctx!.moveTo(mx - 3.6, 9.5);
      ctx!.quadraticCurveTo(mx, 7.5, mx + 3.6, 9.5);
      ctx!.quadraticCurveTo(mx + 2, 13, mx, 13.5);
      ctx!.quadraticCurveTo(mx - 2, 13, mx - 3.6, 9.5);
      ctx!.fill();
      ctx!.stroke();
      ctx!.lineWidth = 2.1;
      ctx!.fillStyle = "#6A1E38";
      if (mouth === "gasp") {
        oval(ctx!, mx, 19.5, 4.5, 5.2);
        ctx!.fill();
        ctx!.stroke();
      } else if (mouth === "happy_open") {
        ctx!.beginPath();
        ctx!.moveTo(mx - 8, 16);
        ctx!.lineTo(mx + 8, 16);
        ctx!.quadraticCurveTo(mx + 7, 26, mx, 26);
        ctx!.quadraticCurveTo(mx - 7, 26, mx - 8, 16);
        ctx!.fill();
        ctx!.stroke();
        ctx!.fillStyle = CAT.pink;
        oval(ctx!, mx, 23, 4.5, 2.4);
        ctx!.fill();
      } else {
        ctx!.beginPath();
        ctx!.moveTo(mx - 8, 15.5);
        ctx!.quadraticCurveTo(mx - 4, 20.5, mx, 15);
        ctx!.quadraticCurveTo(mx + 4, 20.5, mx + 8, 15.5);
        ctx!.stroke();
      }

      const w = Math.sin(starTime * 10.5) * s.whiskerAmp * 16;
      ctx!.lineWidth = 1.5;
      for (const side of [-1, 1])
        for (const i of [0, 1]) {
          ctx!.beginPath();
          ctx!.moveTo(fx + side * 25, 10 + i * 5);
          ctx!.quadraticCurveTo(
            side * 38,
            8 + i * 8 + w * 0.5,
            side * 47,
            7 + i * 11 + w
          );
          ctx!.stroke();
        }
      ctx!.restore();
    }

    function drawWhiteCat() {
      const {
        hipX: hx,
        hipY: hy,
        shoulderX: sx,
        shoulderY: sy,
        facing: f,
        paws,
      } = catState;
      if (catState.shadowAlpha > 0.05) {
        const sc = clamp(
          1 - Math.max(0, catState.shadowY - Math.max(hy, sy)) / 260,
          0.35,
          1.05
        );
        ctx!.fillStyle = `rgba(0,0,0,${0.38 * catState.shadowAlpha * sc})`;
        oval(ctx!, (hx + sx) / 2, catState.shadowY + 3, 50 * sc, 9 * sc);
        ctx!.fill();
      }
      const len = Math.max(12, Math.hypot(sx - hx, sy - hy));
      const ux = (sx - hx) / len;
      const uy = (sy - hy) / len;
      const nx = f * uy;
      const ny = -f * ux;
      const arch = catState.spineArch * 1.6;
      const cx = (hx + sx) / 2 + nx * arch;
      const cy = (hy + sy) / 2 + ny * arch;

      ctx!.save();
      drawFluffyTail(hx - ux * 16 + nx * 6, hy - uy * 16 + ny * 6);

      const farHind = { ...paws[2], x: paws[2].x + f * 7, y: paws[2].y - 2 };
      const farFront = { ...paws[0], x: paws[0].x + f * 7, y: paws[0].y - 2 };
      for (const limb of [
        catLimb(hx + f * 6, hy + 6, farHind, -f * 6, 14),
        catLimb(sx - f * 2, sy + 8, farFront, f * 2, 14),
      ]) {
        limb(PAL.ink, 5.6);
        limb(CAT.far, 0);
      }
      drawPaw(farHind, CAT.far);
      drawPaw(farFront, CAT.far);

      const near = [
        catLimb(hx - f * 2, hy + 8, paws[3], -f * 7, 15.5),
        catLimb(sx + f, sy + 9, paws[1], f * 2, 15.5),
      ];
      const body = (color: string, extra: number) => {
        ctx!.strokeStyle = color;
        ctx!.fillStyle = color;
        ctx!.lineCap = "round";
        ctx!.lineWidth = 42 + extra;
        ctx!.beginPath();
        ctx!.moveTo(hx, hy);
        ctx!.quadraticCurveTo(cx, cy, sx, sy);
        ctx!.stroke();
        circle(ctx!, hx, hy + 1, 23 + extra / 2);
        ctx!.fill();
        ctx!.lineWidth = 26 + extra;
        ctx!.beginPath();
        ctx!.moveTo(sx, sy);
        ctx!.lineTo(catState.headX, catState.headY + 6);
        ctx!.stroke();
      };
      body(PAL.ink, 5.6);
      near.forEach((l) => l(PAL.ink, 5.6));
      body(CAT.white, 0);
      ctx!.strokeStyle = CAT.shade;
      ctx!.lineWidth = 10;
      ctx!.beginPath();
      ctx!.moveTo(
        lerp(hx, sx, 0.2) - nx * 13,
        lerp(hy, sy, 0.2) - ny * 13
      );
      ctx!.lineTo(
        lerp(hx, sx, 0.8) - nx * 13,
        lerp(hy, sy, 0.8) - ny * 13
      );
      ctx!.stroke();
      near.forEach((l) => l(CAT.white, 0));

      drawPaw(paws[3], CAT.white);
      drawPaw(paws[1], CAT.white);
      drawCartoonHead();
      ctx!.restore();
    }

    let eventFired: Record<string, boolean> = {};
    function fireOnce(key: string, fn: () => void) {
      if (!eventFired[key]) {
        eventFired[key] = true;
        fn();
      }
    }

    function setWalkRig(
      hipX: number,
      hipY: number,
      walkDist: number,
      facing: number,
      strideScale = 1,
      tiltRad = -0.04
    ) {
      const cycle = walkDist / 70.6;
      const f = facing;
      const S = 24 * strideScale;
      function evalLeg(phaseOff: number) {
        const p = (((cycle + phaseOff) % 1) + 1) % 1;
        if (p < 0.68) {
          const u = p / 0.68;
          return { dx: lerp(S, -S, u), lift: 0, curl: 0 };
        }
        const u = (p - 0.68) / 0.32;
        return {
          dx: lerp(-S, S, smoothstep(u)),
          lift: Math.sin(u * Math.PI) * 14 * strideScale,
          curl: Math.sin(u * Math.PI) * 0.68 * strideScale,
        };
      }
      const hl = evalLeg(0.0);
      const fl = evalLeg(0.25);
      const hr = evalLeg(0.5);
      const fr = evalLeg(0.75);
      const hipBob = Math.sin(cycle * Math.PI * 4) * 2.3 * strideScale;
      const shBob = Math.sin(cycle * Math.PI * 4 + 1.1) * 2.3 * strideScale;

      catState.facing = facing;
      catState.crouch = 0;
      catState.hipX = hipX;
      catState.hipY = hipY + hipBob;
      catState.shoulderX = hipX + Math.cos(tiltRad) * 49 * f;
      catState.shoulderY = hipY + Math.sin(tiltRad) * 49 + shBob;
      catState.spineArch =
        2 + Math.sin(cycle * Math.PI * 4 + 0.5) * 2.6 * strideScale;
      catState.paws[0] = {
        x: catState.shoulderX + f * 4 + fl.dx * f,
        y: FLOOR_Y + 2 - fl.lift,
        curl: fl.curl,
        pad: false,
      };
      catState.paws[1] = {
        x: catState.shoulderX - f * 2 + fr.dx * f,
        y: FLOOR_Y + 3 - fr.lift,
        curl: fr.curl,
        pad: false,
      };
      catState.paws[2] = {
        x: catState.hipX + f * 2 + hl.dx * f,
        y: FLOOR_Y + 2 - hl.lift,
        curl: hl.curl,
        pad: false,
      };
      catState.paws[3] = {
        x: catState.hipX - f * 4 + hr.dx * f,
        y: FLOOR_Y + 3 - hr.lift,
        curl: hr.curl,
        pad: false,
      };
      return { hipBob, shBob, sway: Math.sin(cycle * Math.PI * 2) * 0.14 };
    }

    function setStandingStatic(
      hipX: number,
      hipY: number,
      bodyLen: number,
      tiltRad: number,
      facing: number,
      arch: number,
      crouch = 0
    ) {
      catState.facing = facing;
      catState.crouch = crouch;
      catState.hipX = hipX;
      catState.hipY = hipY;
      catState.shoulderX = hipX + Math.cos(tiltRad) * bodyLen * facing;
      catState.shoulderY = hipY + Math.sin(tiltRad) * bodyLen;
      catState.spineArch = arch;
      const f = facing;
      catState.paws[0] = {
        x: catState.shoulderX + f * 5,
        y: FLOOR_Y + 2,
        curl: 0,
        pad: false,
      };
      catState.paws[1] = {
        x: catState.shoulderX - f * 3,
        y: FLOOR_Y + 3,
        curl: 0,
        pad: false,
      };
      catState.paws[2] = {
        x: catState.hipX + f * 3,
        y: FLOOR_Y + 2,
        curl: 0,
        pad: false,
      };
      catState.paws[3] = {
        x: catState.hipX - f * 5,
        y: FLOOR_Y + 3,
        curl: 0,
        pad: false,
      };
    }

    function resetEpisode() {
      simTime = 0;
      eventFired = {};
      sceneCanvas!.style.opacity = "0";
      sceneCanvas!.style.filter = "blur(18px)";
      sceneCanvas!.style.transform = "scale(1)";
      initSceneObjects();
      updateChoreography(0);
    }

    function updateChoreography(t: number) {
      const bc = (t * 0.38) % 1;
      const autoBlink =
        bc > 0.95 ? Math.abs(Math.cos(((bc - 0.95) / 0.05) * Math.PI)) : 1;
      catState.headScaleX = 1;
      catState.headScaleY = 1;
      catState.earFlatten = 0;
      catState.whiskerAmp = 0.04;
      catState.eyeOpen = autoBlink;
      catState.pupilScale = 0.42;
      catState.mouth = "smile";
      catState.zLayer = "front";
      catState.shadowY = FLOOR_Y + 3;
      catState.shadowAlpha = 1;
      activeSpeedsterU = -1;
      activeCharge = 0;

      if (t < 1.25) {
        const em = easeOutCubic(t / 1.25);
        sceneCanvas!.style.opacity = em.toFixed(3);
        sceneCanvas!.style.filter = `blur(${((1 - em) * 18).toFixed(2)}px)`;
        sceneCanvas!.style.transform = "scale(1)";

        setStandingStatic(240, FLOOR_Y - 39, 49, -0.04, 1, 2, 0);
        catState.headX = catState.shoulderX + 15;
        catState.headY = catState.shoulderY - 25;
        catState.headTurn = 0.72;
        catState.headAngle = lerp(-0.14, -0.04, em);
        catState.lookX = 870;
        catState.lookY = 230;
        catState.tailBaseAng = -1.72;
        catState.tailCurl = -0.58;
        catState.tailWaveAmp = 0.14;
        catState.tailWaveFreq = 4.5;
        treeState.angle = 0;
        return;
      }

      if (t < 12.65 && sceneCanvas!.style.filter !== "none") {
        sceneCanvas!.style.filter = "none";
        sceneCanvas!.style.opacity = "1";
        sceneCanvas!.style.transform = "scale(1)";
      }

      if (t < 3.05) {
        const p = easeInOutCubic(segProg(t, 1.25, 3.05));
        const hipX = lerp(240, 595, p);
        const w = setWalkRig(
          hipX,
          FLOOR_Y - 39,
          hipX - 240,
          1,
          Math.sin(p * Math.PI) * 0.95 + 0.05,
          -0.04
        );
        catState.headX = catState.shoulderX + 15;
        catState.headY = catState.shoulderY - 25 - w.shBob * 0.45;
        catState.headTurn = 0.72;
        catState.headAngle = -0.04 + w.shBob * 0.012;
        catState.lookX = 870;
        catState.lookY = 220;
        catState.tailBaseAng = -1.72 + w.sway;
        catState.tailCurl = -0.58;
        catState.tailWaveAmp = 0.14;
        catState.tailWaveFreq = 4.5;
        treeState.angle = 0;
      } else if (t < 3.65) {
        const p = easeInOutCubic(segProg(t, 3.05, 3.65));
        setStandingStatic(
          595,
          FLOOR_Y - 39,
          49,
          lerp(-0.04, -0.2, p),
          1,
          lerp(2, 5, p),
          0
        );
        catState.headX = catState.shoulderX + 15;
        catState.headY = catState.shoulderY - 26;
        catState.headTurn = lerp(0.72, 0.56, p);
        catState.headAngle = lerp(-0.04, -0.34, p);
        catState.eyeOpen = 1.22 * autoBlink;
        catState.pupilScale = lerp(0.44, 0.82, p);
        catState.mouth = p > 0.42 ? "gasp" : "smile";
        catState.lookX = 860;
        catState.lookY = 175;
        catState.tailBaseAng = -1.85;
        catState.tailCurl = -0.48;
      } else if (t < 4.95) {
        const walkP = easeInOutCubic(segProg(t, 3.65, 4.2));
        const rearP = easeInOutCubic(segProg(t, 4.1, 4.38));
        const hipX = lerp(595, 725, walkP);
        if (walkP < 0.99)
          setWalkRig(
            hipX,
            FLOOR_Y - 39,
            hipX - 595 + 355,
            1,
            1 - walkP,
            lerp(-0.2, -0.35, walkP)
          );
        else
          setStandingStatic(
            725,
            FLOOR_Y - 38,
            49,
            lerp(-0.25, -0.68, rearP),
            1,
            4,
            0.15
          );

        if (t >= 4.2) {
          const swipe = Math.max(
            0,
            Math.abs(Math.sin(clamp((t - 4.24) / 0.68, 0, 1) * Math.PI * 2))
          );
          catState.paws[1] = {
            x: lerp(catState.shoulderX + 6, 779, swipe),
            y: lerp(FLOOR_Y + 2, 333, swipe),
            curl: -0.35 * swipe,
            pad: swipe > 0.35,
          };
          if (t > 4.38)
            fireOnce("tap1", () => {
              const d = decorations.find((o) => o.id === "tap_gold");
              if (d) d.swingV += 9.5;
              impulseTreeTier(0, 24);
              spawnImpactStars(788, 331, 3);
            });
          if (t > 4.7)
            fireOnce("tap2", () => {
              const d = decorations.find((o) => o.id === "tap_gold");
              if (d) d.swingV -= 11.5;
              impulseTreeTier(0, -28);
              impulseTreeTier(1, 20);
              spawnImpactStars(788, 331, 3);
            });
        }
        catState.headX = catState.shoulderX + 14;
        catState.headY = catState.shoulderY - 25;
        catState.headTurn = 0.74;
        catState.headAngle = -0.18;
        catState.pupilScale = 0.84;
        catState.mouth = "grin";
        catState.lookX = 795;
        catState.lookY = 328;
        catState.tailBaseAng = -1.72;
        catState.tailCurl = -0.45;
        catState.tailWaveAmp = 0.24;
        catState.tailWaveFreq = 9;
      } else if (t < 6.18) {
        const p1 = easeInOutCubic(segProg(t, 4.95, 5.45));
        const wiggle =
          Math.sin(segProg(t, 5.38, 6.18) * Math.PI * 8) *
          7.5 *
          smoothstep(segProg(t, 5.38, 5.65));
        const hipX = lerp(725, 645, p1) + wiggle * 0.42;
        const hipY = lerp(FLOOR_Y - 38, FLOOR_Y - 22, p1);
        const shX = lerp(725 + Math.cos(-0.68) * 49, hipX + 49, p1);
        const shY = lerp(FLOOR_Y - 68, FLOOR_Y - 19, p1);
        activeCharge = segProg(t, 5.45, 6.18);

        catState.facing = 1;
        catState.crouch = 0.88 * p1;
        catState.hipX = hipX;
        catState.hipY = hipY + wiggle * 0.35;
        catState.shoulderX = shX;
        catState.shoulderY = shY;
        catState.spineArch = lerp(2, -7.5, p1);
        catState.paws[0] = { x: shX + 9, y: FLOOR_Y + 2, curl: 0, pad: false };
        catState.paws[1] = { x: shX + 2, y: FLOOR_Y + 3, curl: 0, pad: false };
        catState.paws[2] = { x: hipX + 6, y: FLOOR_Y + 2, curl: 0, pad: false };
        catState.paws[3] = { x: hipX - 4, y: FLOOR_Y + 3, curl: 0, pad: false };
        catState.headX = shX + 18;
        catState.headY = shY - 13;
        catState.headTurn = 0.8;
        catState.headAngle = -0.22;
        catState.earFlatten = 0.72 * p1;
        catState.pupilScale = 0.9;
        catState.eyeOpen = 0.92;
        catState.mouth = "grin";
        catState.whiskerAmp = 0.18;
        catState.lookX = 875;
        catState.lookY = 195;
        catState.tailBaseAng = -2.1 + wiggle * 0.04;
        catState.tailCurl = -0.5;
        catState.tailWaveAmp = 0.36;
        catState.tailWaveFreq = 18;
      } else if (t < 6.62) {
        fireOnce("flashLaunch", () =>
          spawnSpeedsterLaunchBurst(668, FLOOR_Y + 2)
        );
        const u = segProg(t, 6.18, 6.62);
        activeSpeedsterU = u;
        const pos = evalSpeedsterArc(u);
        const pitch = evalSpeedsterTangent(u);

        catState.facing = 1;
        catState.crouch = 0;
        catState.hipX = pos.x - Math.cos(pitch) * 28;
        catState.hipY = pos.y - Math.sin(pitch) * 28;
        catState.shoulderX = pos.x + Math.cos(pitch) * 28;
        catState.shoulderY = pos.y + Math.sin(pitch) * 28;
        catState.spineArch = -5;
        catState.paws[0] = {
          x: catState.shoulderX + Math.cos(pitch) * 28,
          y: catState.shoulderY + Math.sin(pitch) * 28 - 4,
          curl: -0.35,
          pad: true,
        };
        catState.paws[1] = {
          x: catState.shoulderX + Math.cos(pitch) * 24,
          y: catState.shoulderY + Math.sin(pitch) * 24 + 7,
          curl: -0.25,
          pad: true,
        };
        catState.paws[2] = {
          x: catState.hipX - Math.cos(pitch) * 22,
          y: catState.hipY - Math.sin(pitch) * 22 + 12,
          curl: 0.4,
          pad: true,
        };
        catState.paws[3] = {
          x: catState.hipX - Math.cos(pitch) * 28,
          y: catState.hipY - Math.sin(pitch) * 28 + 5,
          curl: 0.4,
          pad: true,
        };
        catState.headX = catState.shoulderX + Math.cos(pitch) * 16;
        catState.headY = catState.shoulderY + Math.sin(pitch) * 16 - 8;
        catState.headTurn = 0.78;
        catState.headAngle = clamp(pitch * 0.42, -0.55, 0.55);
        catState.headScaleX = 1.22;
        catState.headScaleY = 0.86;
        catState.earFlatten = 0.92;
        catState.pupilScale = 0.78;
        catState.mouth = "happy_open";
        catState.whiskerAmp = 0.22;
        catState.lookX = 878;
        catState.lookY = 195;
        catState.tailBaseAng = pitch + Math.PI;
        catState.tailCurl = 0.04;
        catState.tailWaveAmp = 0.08;
        catState.shadowY = FLOOR_Y + 4;
        catState.shadowAlpha = 0.35;
      } else if (t < 8.55) {
        fireOnce("treeGrab", () => {
          spawnPineNeedles(872, 205, 14, 150);
          spawnSonicRing(872, 205, 92, PAL.ringLime, 0.7);
          spawnImpactStars(872, 205, 6, [
            PAL.ringLime,
            PAL.ringLav,
            PAL.potBlue,
            PAL.accent,
          ]);
          impulseAllOrnaments(8);
          impulseTreeTier(2, 48);
          impulseTreeTier(3, -40);
        });
        const localT = t - 6.62;
        let ang = 0;
        if (t < 7.18) ang = Math.sin(segProg(t, 6.62, 7.18) * Math.PI) * 0.15;
        else if (t < 7.68)
          ang = -easeInOutCubic(segProg(t, 7.18, 7.68)) * 0.18;
        else if (t < 8.08)
          ang = lerp(-0.18, 0.12, easeInOutCubic(segProg(t, 7.68, 8.08)));
        else ang = lerp(0.12, -0.28, easeInQuad(segProg(t, 8.08, 8.55)));
        treeState.angle = ang;

        const scrab = Math.sin(localT * 18);
        const anchor = treeToWorld(34, -222, ang);
        catState.zLayer = "inside_upright";
        catState.facing = 1;
        catState.crouch = 0.3;
        catState.hipX = anchor.x - 10 + scrab * 3;
        catState.hipY = anchor.y + 16;
        catState.shoulderX = anchor.x + 12;
        catState.shoulderY = anchor.y - 24;
        catState.spineArch = 4;
        catState.paws[0] = {
          x: anchor.x + 28,
          y: anchor.y - 20 + scrab * 9,
          curl: -0.2,
          pad: true,
        };
        catState.paws[1] = {
          x: anchor.x + 22,
          y: anchor.y - 8 - scrab * 9,
          curl: -0.2,
          pad: true,
        };
        catState.paws[2] = {
          x: anchor.x - 16,
          y: anchor.y + 24 - scrab * 6,
          curl: 0.2,
          pad: true,
        };
        catState.paws[3] = {
          x: anchor.x - 22,
          y: anchor.y + 20 + scrab * 6,
          curl: 0.2,
          pad: true,
        };
        catState.headX = anchor.x + 14;
        catState.headY = anchor.y - 44;
        catState.headTurn = Math.sin(localT * 6) * 0.45;
        catState.headAngle = ang * 0.7;
        catState.earFlatten = t > 8.05 ? 0.65 : 0.25;
        catState.pupilScale = t > 8.05 ? 0.22 : 0.85;
        catState.eyeOpen = t > 8.05 ? 1.34 : 1.05;
        catState.mouth = t > 8.05 ? "gasp" : "grin";
        catState.lookX = t > 8.05 ? 600 : 880;
        catState.lookY = t > 8.05 ? 430 : 170;
        catState.tailBaseAng = 2.6;
        catState.tailCurl = 0.25;
        catState.tailWaveAmp = 0.35;
        catState.tailWaveFreq = 16;
        catState.shadowAlpha = 0;
        if (t > 7.4)
          fireOnce("needlesMid", () => {
            spawnPineNeedles(860, 230, 9, 120);
            impulseAllOrnaments(6);
          });
      } else if (t < 9.15) {
        const p = easeInQuad(segProg(t, 8.55, 9.05));
        treeState.angle = lerp(-0.28, FALLEN_ANGLE, p);
        if (t >= 9.05)
          treeState.angle =
            FALLEN_ANGLE + Math.sin(segProg(t, 9.05, 9.15) * Math.PI) * 0.05;
        if (t > 8.92) fireOnce("scatterOrnaments", triggerTreeCrashScatter);
        if (t > 9.04)
          fireOnce("crashImpact", () => {
            spawnDustCloud(565, FLOOR_Y + 10, 9);
            spawnPineNeedles(585, FLOOR_Y - 24, 18, 210);
            spawnImpactStars(545, FLOOR_Y - 4, 6);
            impulseTreeTier(0, 30);
            impulseTreeTier(1, -35);
            impulseTreeTier(2, 40);
            impulseTreeTier(3, -30);
            impulseTreeTier(4, 25);
            impulseAllOrnaments(12);
            treeState.shakePower = 1.0;
          });
        const cp = segProg(t, 8.55, 9.15);
        const cx = lerp(809, 640, cp);
        const cy = lerp(206, 318, cp) - Math.sin(cp * Math.PI) * 85;
        const rot = lerp(0.15, -0.35, cp);
        catState.facing = -1;
        catState.crouch = 0;
        catState.hipX = cx + Math.cos(rot) * 24;
        catState.hipY = cy + Math.sin(rot) * 24;
        catState.shoulderX = cx - Math.cos(rot) * 24;
        catState.shoulderY = cy - Math.sin(rot) * 24;
        catState.spineArch = 8;
        const flail = Math.sin(t * 26);
        catState.paws[0] = {
          x: catState.shoulderX - 18,
          y: catState.shoulderY + 14 + flail * 10,
          curl: 0.3,
          pad: true,
        };
        catState.paws[1] = {
          x: catState.shoulderX - 24,
          y: catState.shoulderY + 2 - flail * 10,
          curl: -0.3,
          pad: true,
        };
        catState.paws[2] = {
          x: catState.hipX + 16,
          y: catState.hipY + 18 - flail * 8,
          curl: 0.3,
          pad: true,
        };
        catState.paws[3] = {
          x: catState.hipX + 22,
          y: catState.hipY + 8 + flail * 8,
          curl: -0.3,
          pad: true,
        };
        catState.headX = catState.shoulderX - 12;
        catState.headY = catState.shoulderY - 22;
        catState.headTurn = -0.35;
        catState.headAngle = -0.15;
        catState.earFlatten = 0.72;
        catState.eyeOpen = 1.35;
        catState.pupilScale = 0.18;
        catState.mouth = "gasp";
        catState.lookX = 560;
        catState.lookY = FLOOR_Y - 8;
        catState.tailBaseAng = -0.6;
        catState.tailCurl = -0.45;
        catState.tailWaveAmp = 0.3;
        catState.tailWaveFreq = 20;
        catState.shadowY = FLOOR_Y + 14;
        catState.shadowAlpha = 0.4;
      } else if (t < 9.65) {
        treeState.angle = FALLEN_ANGLE;
        const p = segProg(t, 9.15, 9.65);
        const landAnchor = treeToWorld(96, -195, FALLEN_ANGLE);
        const cx = lerp(640, landAnchor.x, easeOutCubic(p));
        const cy = lerp(318, landAnchor.y - 34, easeOutCubic(p));
        const sq = Math.sin(clamp((p - 0.35) / 0.65, 0, 1) * Math.PI);
        treeState.tierSquash[2] = sq * 10;
        catState.facing = -1;
        catState.crouch = sq * 0.6;
        catState.hipX = cx + 24;
        catState.hipY = cy + sq * 7;
        catState.shoulderX = cx - 22;
        catState.shoulderY = cy + sq * 8;
        catState.spineArch = -5;
        catState.paws[0] = {
          x: catState.shoulderX - 8,
          y: landAnchor.y + sq * 6,
          curl: 0,
          pad: false,
        };
        catState.paws[1] = {
          x: catState.shoulderX + 2,
          y: landAnchor.y + 2 + sq * 6,
          curl: 0,
          pad: false,
        };
        catState.paws[2] = {
          x: catState.hipX - 4,
          y: landAnchor.y + sq * 6,
          curl: 0,
          pad: false,
        };
        catState.paws[3] = {
          x: catState.hipX + 6,
          y: landAnchor.y + 2 + sq * 6,
          curl: 0,
          pad: false,
        };
        catState.headX = catState.shoulderX - 10;
        catState.headY = catState.shoulderY - 24 + sq * 4;
        catState.headTurn = -0.35;
        catState.headScaleX = 1 + sq * 0.14;
        catState.headScaleY = 1 - sq * 0.12;
        catState.eyeOpen = 1.1;
        catState.pupilScale = 0.65;
        catState.mouth = p > 0.5 ? "smile" : "gasp";
        catState.lookX = 420;
        catState.lookY = FLOOR_Y + 12;
        catState.tailBaseAng = -0.8;
        catState.tailCurl = 0.55;
        catState.shadowY = landAnchor.y + 4;
        catState.shadowAlpha = 0.6;
      } else if (t < 11.65) {
        treeState.angle = FALLEN_ANGLE;
        const anchor = treeToWorld(96, -195, FALLEN_ANGLE);
        if (t < 10.35) {
          const p = segProg(t, 9.65, 10.35);
          const hx = lerp(anchor.x + 24, 486, easeInOutCubic(p));
          const hy =
            lerp(anchor.y - 34, FLOOR_Y - 38, p) -
            Math.sin(p * Math.PI) * 65;
          setStandingStatic(hx, hy, 49, lerp(-0.1, 0.04, p), -1, 3, 0);
          catState.paws[0].y =
            lerp(anchor.y, FLOOR_Y + 2, p) - Math.sin(p * Math.PI) * 55;
          catState.paws[1].y = catState.paws[0].y + 2;
          catState.paws[2].y =
            lerp(anchor.y, FLOOR_Y + 2, p) - Math.sin(p * Math.PI) * 48;
          catState.paws[3].y = catState.paws[2].y + 2;
          catState.headX = catState.shoulderX - 16;
          catState.headY = catState.shoulderY - 24;
          catState.headTurn = -0.7;
          catState.pupilScale = 0.72;
          catState.mouth = "happy_open";
          catState.lookX = 370;
          catState.lookY = FLOOR_Y + 14;
          catState.tailBaseAng = -1.2;
          catState.tailCurl = 0.5;
          catState.shadowY = lerp(anchor.y + 4, FLOOR_Y + 4, p);
        } else {
          const walkP = easeInOutCubic(segProg(t, 10.35, 11.05));
          const hipX = lerp(486, 434, walkP);
          if (walkP < 0.99)
            setWalkRig(
              hipX,
              FLOOR_Y - 38,
              486 - hipX,
              -1,
              1 - walkP * 0.6,
              0.08
            );
          else
            setStandingStatic(434, FLOOR_Y - 38, 49, 0.16, -1, 2, 0.25);

          const swatP = segProg(t, 11.05, 11.65);
          const swipe = Math.sin(swatP * Math.PI);
          const redBall = decorations.find((o) => o.id === "bauble_red_hero");
          const targetX = redBall ? redBall.x + 6 : 374;
          if (swatP > 0 && swatP < 1) {
            catState.shoulderY += swipe * 4;
            catState.paws[1] = {
              x: lerp(catState.shoulderX - 6, targetX, swipe),
              y: lerp(FLOOR_Y + 2, FLOOR_Y + 8, swipe),
              curl: -0.35 * swipe,
              pad: true,
            };
          }
          if (t > 11.28)
            fireOnce("batRedBall", () => {
              if (redBall) {
                redBall.vx = -235;
                redBall.vy = -52;
                redBall.rotV = redBall.vx / redBall.r;
                redBall.onFloor = false;
                redBall.squash = 0.16;
              }
              spawnImpactStars(targetX, FLOOR_Y + 6, 4);
            });
          catState.headX = catState.shoulderX - 16;
          catState.headY = catState.shoulderY - 22;
          catState.headTurn = -0.75;
          catState.headAngle = swipe * -0.15;
          catState.pupilScale = 0.85;
          catState.mouth = "grin";
          catState.lookX = redBall ? redBall.x : 220;
          catState.lookY = FLOOR_Y + 14;
          catState.tailBaseAng = -1.2;
          catState.tailCurl = 0.5;
          catState.tailWaveAmp = 0.25;
          catState.tailWaveFreq = 10;
        }
      } else {
        treeState.angle = FALLEN_ANGLE;
        const relax = easeInOutCubic(segProg(t, 11.65, 12.0));
        const breath = Math.sin((t - 11.65) * 3.8) * relax;
        const redBall = decorations.find((o) => o.id === "bauble_red_hero");

        setStandingStatic(
          434,
          FLOOR_Y - 38 - breath * 1.0,
          49,
          lerp(0.16, -0.04, relax) + breath * 0.025,
          -1,
          2 + breath * 0.8,
          lerp(0.25, 0, relax)
        );
        catState.headX = catState.shoulderX - 16;
        catState.headY = catState.shoulderY - lerp(22, 25, relax) - breath * 0.6;
        catState.headTurn = lerp(-0.75, -0.72, relax);
        catState.headAngle = lerp(0, 0.04, relax) + breath * 0.035;
        catState.pupilScale = lerp(0.85, 0.52, relax);
        catState.mouth = relax > 0.5 ? "smile" : "grin";
        catState.lookX = redBall ? redBall.x : 245;
        catState.lookY = FLOOR_Y + 12;
        catState.tailBaseAng =
          lerp(-1.2, -1.65, relax) + Math.sin(t * 2.4) * 0.08 * relax;
        catState.tailCurl = lerp(0.5, 0.58, relax);
        catState.tailWaveAmp = lerp(0.25, 0.14, relax);
        catState.tailWaveFreq = lerp(10, 4.5, relax);

        if (t >= 12.65) {
          const u = segProg(t, 12.65, 13.9);
          const em = easeOutCubic(1 - u);
          sceneCanvas!.style.opacity = em.toFixed(3);
          sceneCanvas!.style.filter = `blur(${((1 - em) * 18).toFixed(2)}px)`;
          sceneCanvas!.style.transform = "scale(1)";
        }
      }
    }

    function renderScene() {
      ctx!.setTransform(stageScale * stageDpr, 0, 0, stageScale * stageDpr, 0, 0);
      ctx!.clearRect(0, 0, W, H);
      if (simTime >= 13.92) return;

      const sx =
        treeState.shakePower > 0.01
          ? (Math.random() - 0.5) * 10 * treeState.shakePower
          : 0;
      const sy =
        treeState.shakePower > 0.01
          ? (Math.random() - 0.5) * 14 * treeState.shakePower
          : 0;

      ctx!.save();
      ctx!.translate(sx, sy);
      for (const g of gifts) if (!g.fg) drawGift(g);
      drawTreeBackLayer();

      if (catState.zLayer === "inside_upright") {
        drawTreeFrontLayer();
        drawWhiteCat();
        drawTreeForegroundSprigs("upright");
      } else if (catState.zLayer === "inside_fallen") {
        drawTreeFrontLayer();
        drawWhiteCat();
        drawTreeForegroundSprigs("fallen");
      } else {
        drawTreeFrontLayer();
      }

      for (const g of gifts) if (g.fg) drawGift(g);
      drawDetachedDecorations();
      if (catState.zLayer === "front") drawWhiteCat();
      ctx!.restore();
    }

    function syncPosition() {
      const target = anchorElRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const layout = computeCatOverlayPlacement({
        anchor: {
          top: rect.top,
          left: rect.left,
          right: rect.right,
          width: rect.width,
          height: rect.height,
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        placement: placementRef.current,
        mirrored: mirroredRef.current,
      });

      stageScale = layout.scale;
      stageDpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixW = Math.max(240, Math.round(layout.cssW * stageDpr));
      const pixH = Math.max(120, Math.round(layout.cssH * stageDpr));

      wrapperEl!.style.left = `${layout.leftPx}px`;
      wrapperEl!.style.top = `${layout.topPx}px`;
      wrapperEl!.style.width = `${layout.cssW}px`;
      wrapperEl!.style.height = `${layout.cssH}px`;
      wrapperEl!.style.transform = mirroredRef.current ? "scaleX(-1)" : "none";

      for (const el of [sceneCanvas!, fxCanvas!]) {
        el.style.width = `${layout.cssW}px`;
        el.style.height = `${layout.cssH}px`;
        if (el.width !== pixW || el.height !== pixH) {
          el.width = pixW;
          el.height = pixH;
        }
      }
    }

    function step(nowMs: number) {
      const rawDt = Math.min(0.05, Math.max(0.0001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;
      starTime += rawDt;

      syncPosition();

      simTime += rawDt;
      if (simTime >= CYCLE_DURATION) {
        resetEpisode();
      } else {
        updateChoreography(simTime);
        updateTreeAndDecorations(rawDt);
        updateParticles(rawDt);
      }

      renderScene();
      drawParticlesFX();
      rafId = window.requestAnimationFrame(step);
    }

    syncPosition();
    resetEpisode();
    window.addEventListener("resize", syncPosition);
    const scroller = scrollContainerEl ?? window;
    scroller.addEventListener("scroll", syncPosition, { passive: true });
    rafId = window.requestAnimationFrame(step);

    return () => {
      window.removeEventListener("resize", syncPosition);
      scroller.removeEventListener("scroll", syncPosition);
      window.cancelAnimationFrame(rafId);
    };
  }, [active, anchorEl, placement, mirrored, scrollContainerEl]);

  if (!active || !anchorEl) return null;

  return (
    <div
      ref={wrapperRef}
      data-testid="cat-vs-tree-overlay"
      data-placement={placement}
      data-mirrored={mirrored ? "true" : "false"}
      aria-hidden="true"
      className="pointer-events-none fixed z-30 overflow-visible"
      style={{
        transformOrigin: "50% 50%",
      }}
    >
      <canvas
        ref={sceneCanvasRef}
        className="pointer-events-none absolute inset-0 block"
        style={{
          transformOrigin: "50% 78%",
          willChange: "opacity, filter, transform",
        }}
      />
      <canvas
        ref={fxCanvasRef}
        className="pointer-events-none absolute inset-0 block"
        style={{
          transformOrigin: "50% 78%",
          willChange: "opacity, filter, transform",
        }}
      />
    </div>
  );
}
