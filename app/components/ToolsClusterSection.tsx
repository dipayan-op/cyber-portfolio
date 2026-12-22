"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import {
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type MutableRefObject,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ToolItem } from "@/src/data/portfolioData";
import { HairlineRule } from "./KineticText";

export interface ToolsClusterSectionProps {
  kickerNum: string;
  kickerLabel: string;
  title: string;
  hudTag?: string;
  subtitle: string;
  tools: readonly ToolItem[];
  portraitSrc: string;
  portraitAlt: string;
  /** Parent sticky stage container ref (#seq sticky viewport) */
  stageBoxRef?: RefObject<HTMLDivElement | null>;
  /** Empty About anchor ref defining the exact starting bounds of the grayscale portrait */
  portraitAnchorRef?: RefObject<HTMLDivElement | null>;
  /** Parent continuous scroll progress ref in scaled q-space ([0..0.5]) */
  scrollProgressRef?: MutableRefObject<number>;
  reducedMotion?: boolean;
}

interface PhysicsNode {
  x: number;
  y: number;
  hx: number;
  hy: number;
  vx: number;
  vy: number;
  phase: number;
}

interface DissolveParticle {
  u: number;
  v: number;
  threshold: number;
  drawRadius: number;
  spriteIdx: number;
  targetIdx: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  wobblePhase: number;
  age: number;
  maxLife: number;
  alpha: number;
  initialized: boolean;
}

const PARTICLE_PALETTE = [
  "#FF6633", // Burp orange
  "#F05032", // Git red-orange
  "#4EAA25", // Bash green
  "#FCC624", // Linux/Python yellow
  "#FFFFFF", // OWASP / Next.js white
  "#00A4EF", // Windows / Docker cyan-blue
  "#557C94", // Kali / Nmap muted blue
] as const;

function buildGlowSprites(): HTMLCanvasElement[] {
  const size = 24;
  const center = size / 2;
  return PARTICLE_PALETTE.map((hex, idx) => {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const sctx = c.getContext("2d");
    if (!sctx) return c;

    // Pass 1 (pre-baked): Soft outer palette-colored halo
    sctx.fillStyle = hex;
    sctx.globalAlpha = 0.24;
    sctx.beginPath();
    sctx.arc(center, center, center * 0.92, 0, Math.PI * 2);
    sctx.fill();

    sctx.globalAlpha = 0.32;
    sctx.beginPath();
    sctx.arc(center, center, center * 0.56, 0, Math.PI * 2);
    sctx.fill();

    // Pass 2 (pre-baked): Crisp bright inner core
    sctx.fillStyle = idx % 2 === 0 ? hex : "#FAF9F6";
    sctx.globalAlpha = 0.95;
    sctx.beginPath();
    sctx.arc(center, center, center * 0.28, 0, Math.PI * 2);
    sctx.fill();

    return c;
  });
}

const PARTICLE_POOL_MAX = 180;
const MAX_CONSTELLATION_EDGES = 38;
const PORTRAIT_FILAMENT_COUNT = 4;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function seg(v: number, a: number, b: number): number {
  return clamp01((v - a) / (b - a));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Color-balanced home offsets alternating blues (Windows, Docker, Nmap, Kali, Wireshark, Metasploit)
// with warm, green, yellow, and monochrome buffers so no two blue nodes clump together.
const BALANCED_HOME_OFFSETS: Record<string, readonly [number, number]> = {
  "burp-suite": [0, 0],
  nmap: [0, -116],
  nextjs: [76, -178],
  windows: [180, -104],
  owasp: [116, -18],
  "kali-linux": [190, 56],
  bash: [92, 92],
  wireshark: [138, 170],
  linux: [12, 172],
  docker: [-132, 150],
  splunk: [-192, 82],
  python: [-96, 66],
  metasploit: [-168, -32],
  git: [-114, -140],
};

function seedBalancedNodes(tools: readonly ToolItem[], scale: number): PhysicsNode[] {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return tools.map((tool, i) => {
    const preset = BALANCED_HOME_OFFSETS[tool.id];
    const r = 74 * Math.sqrt(i + 0.65);
    const theta = i * goldenAngle;
    const hx = (preset ? preset[0] : Math.cos(theta) * r) * scale;
    const hy = (preset ? preset[1] : Math.sin(theta) * r * 0.84) * scale;
    return {
      x: hx,
      y: hy,
      hx,
      hy,
      vx: 0,
      vy: 0,
      phase: i * 0.85,
    };
  });
}

function buildPortraitParticles(
  img: HTMLImageElement,
  tools: readonly ToolItem[]
): DissolveParticle[] {
  const sw = 150;
  const sh = 188;
  const off = document.createElement("canvas");
  off.width = sw;
  off.height = sh;
  const octx = off.getContext("2d");
  if (!octx) return [];

  // Match object-cover object-top crop
  const iw = img.naturalWidth || sw;
  const ih = img.naturalHeight || sh;
  const srcAspect = iw / ih;
  const dstAspect = sw / sh;
  let sx = 0;
  let sy = 0;
  let sWidth = iw;
  let sHeight = ih;
  if (srcAspect > dstAspect) {
    sWidth = ih * dstAspect;
    sx = (iw - sWidth) * 0.5;
  } else {
    sHeight = iw / dstAspect;
    sy = 0; // object-top
  }

  octx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, sw, sh);
  const data = octx.getImageData(0, 0, sw, sh).data;
  const candidates: Array<{ u: number; v: number; lum: number }> = [];

  for (let py = 6; py < sh - 6; py += 3) {
    for (let px = Math.floor(sw * 0.62); px < Math.floor(sw * 0.92); px += 3) {
      const idx = (py * sw + px) * 4;
      const lum = (data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114) / 255;
      const u = px / sw;
      const v = py / sh;
      candidates.push({ u, v, lum });
    }
  }

  // Deterministic stride down to a lightweight fixed pool (120-220 max, capped at 180)
  const pool: DissolveParticle[] = [];
  const step = Math.max(1, Math.floor(candidates.length / PARTICLE_POOL_MAX));

  for (let c = 0; c < candidates.length && pool.length < PARTICLE_POOL_MAX; c += step) {
    const { u, v, lum } = candidates[c];
    const i = pool.length;
    const targetIdx = i % Math.max(1, tools.length);
    // Depth factor [0..1]: smaller dim background dust -> larger bright foreground embers
    const depth = ((i * 23) % 100) / 100;
    const isForeground = depth >= 0.5;

    // Sweet-spot speed: 28..58 px/s (0.45..0.95 px per 16ms frame)
    const speed = isForeground ? 48 + depth * 10 : 28 + depth * 16;
    const coreR = isForeground ? 1.25 + (depth - 0.5) * 0.9 : 0.8 + depth * 0.5;
    const haloMult = 2.8 + ((i * 7) % 8) * 0.1; // 2.8x .. 3.5x
    const drawRadius = coreR * haloMult;
    const alpha = (isForeground ? 0.95 : 0.65) * (0.72 + lum * 0.28);
    const maxLife = 24;
    const threshold = clamp01((1 - u) * 1.45 - 0.15 + (((i * 13) % 10) / 10 - 0.5) * 0.14);

    const spriteIdx = (i * 5) % PARTICLE_PALETTE.length;

    pool.push({
      u,
      v,
      threshold,
      drawRadius,
      spriteIdx,
      targetIdx,
      x: 0,
      y: 0,
      vx: speed,
      vy: (((i * 11) % 11) - 5) * 2.5,
      speed,
      wobblePhase: i * 0.73,
      age: (i / PARTICLE_POOL_MAX) * 12,
      maxLife,
      alpha: clamp01(alpha),
      initialized: false,
    });
  }

  return pool;
}

/**
 * Concept 1: Particle Dissolve / Portrait Disintegration -> Interactive Tool Constellation.
 * - Directly follows the flat 2D Scan stage inside #seq with zero intermediate sections
 * - Anchors the grayscale portrait on the left half while its right edge dissolves into glowing
 *   pixel particles & filaments streaming into the right-side tool constellation
 * - 12 official-brand circular badges with 60fps center gravity, collision separation,
 *   pointer repulsion (120px), and live SVG constellation lines (stroke-opacity: 0.15)
 */
export function ToolsClusterSection({
  kickerNum,
  kickerLabel,
  title,
  tools,
  portraitSrc,
  portraitAlt,
  stageBoxRef,
  portraitAnchorRef,
  scrollProgressRef,
  reducedMotion = false,
}: ToolsClusterSectionProps) {
  const overlayRef = useRef<HTMLElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const bottomFadeRef = useRef<HTMLDivElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const edgeRefs = useRef<(SVGLineElement | null)[]>([]);
  const filamentRefs = useRef<(SVGLineElement | null)[]>([]);
  const filamentGradRefs = useRef<(SVGLinearGradientElement | null)[]>([]);

  const [selectedState, setSelectedState] = useState<{
    idx: number;
    left: number;
    top: number;
  } | null>(null);
  const selectedIdxRef = useRef<number | null>(null);
  useEffect(() => {
    selectedIdxRef.current = selectedState?.idx ?? null;
  }, [selectedState]);

  const handleToolClick = useCallback((idx: number, e: ReactMouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (selectedIdxRef.current === idx) {
      setSelectedState(null);
      return;
    }

    const overlay = overlayRef.current;
    const nodeEl = nodeRefs.current[idx];
    if (!overlay || !nodeEl) {
      setSelectedState({ idx, left: 24, top: 140 });
      return;
    }

    const oRect = overlay.getBoundingClientRect();
    const nRect = nodeEl.getBoundingClientRect();
    const cardW = 220;
    const cardH = 196;
    const pad = 16;
    const gap = 14;

    const bLeft = nRect.left - oRect.left;
    const bRight = nRect.right - oRect.left;
    const bCenterY = nRect.top - oRect.top + nRect.height / 2;

    const fitsRight = bRight + gap + cardW <= oRect.width - pad;
    const rawLeft = fitsRight ? bRight + gap : bLeft - gap - cardW;
    const left = Math.max(pad, Math.min(oRect.width - cardW - pad, rawLeft));

    const minTop = Math.min(oRect.height - cardH - pad, pad + 110);
    const maxTop = Math.max(minTop, oRect.height - cardH - pad - 24);
    const rawTop = bCenterY - cardH / 2;
    const top = Math.max(minTop, Math.min(maxTop, rawTop));

    setSelectedState({ idx, left: Math.round(left), top: Math.round(top) });
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedState(null);
    };
    const onDocPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-testid="tool-detail-card"]')) return;
      if (target.closest('[data-testid^="tool-node-"]')) return;
      setSelectedState(null);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onDocPointerDown);
    };
  }, [selectedState]);

  useEffect(() => {
    if (reducedMotion) return;

    const overlay = overlayRef.current;
    const bg = bgRef.current;
    const header = headerRef.current;
    const arena = arenaRef.current;
    const portrait = portraitRef.current;
    const canvas = particleCanvasRef.current;
    const stageBox = stageBoxRef?.current;
    const anchor = portraitAnchorRef?.current;
    if (
      !overlay ||
      !bg ||
      !header ||
      !arena ||
      !portrait ||
      !canvas ||
      !stageBox ||
      !anchor ||
      !scrollProgressRef
    ) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isMobile = window.innerWidth < 768;
    let badgeSize = isMobile ? 54 : 64;
    let minDist = isMobile ? 78 : 98;

    const metrics = {
      stageW: 1440,
      stageH: 900,
      aboutLeft: 483,
      aboutTop: 171,
      aboutW: 468,
      aboutH: 585,
      targetLeft: 48,
      targetTop: 220,
      targetW: 390,
      targetH: 487.5,
      arenaLeft: 620,
      arenaTop: 210,
      arenaW: 760,
      arenaH: 520,
      arenaCx: 1000,
      arenaCy: 470,
    };

    const syncBounds = () => {
      const sr = stageBox.getBoundingClientRect();
      const ar = anchor.getBoundingClientRect();
      const rr = arena.getBoundingClientRect();

      metrics.stageW = Math.max(1, sr.width);
      metrics.stageH = Math.max(1, sr.height);

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(metrics.stageW * dpr);
      canvas.height = Math.floor(metrics.stageH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      metrics.aboutLeft = ar.left - sr.left;
      metrics.aboutTop = ar.top - sr.top;
      metrics.aboutW = Math.max(1, ar.width);
      metrics.aboutH = Math.max(1, ar.height);

      isMobile = window.innerWidth < 768;
      badgeSize = isMobile ? 54 : 64;
      minDist = isMobile ? 78 : 98;

      const pad = Math.max(20, Math.min(48, metrics.stageW * 0.03334));
      if (isMobile) {
        metrics.targetW = Math.min(220, metrics.stageW * 0.54);
        metrics.targetH = metrics.targetW * 1.25;
        metrics.targetLeft = pad;
        metrics.targetTop = Math.max(130, metrics.stageH * 0.19);
      } else {
        const maxPortraitH = Math.max(300, metrics.stageH - 250);
        metrics.targetW = Math.min(430, metrics.stageW * 0.32, maxPortraitH * 0.8);
        metrics.targetH = metrics.targetW * 1.25;
        metrics.targetLeft = pad;
        metrics.targetTop = Math.max(
          184,
          (metrics.stageH - metrics.targetH) * 0.5 + 36
        );
      }

      metrics.arenaLeft = rr.left - sr.left;
      metrics.arenaTop = rr.top - sr.top;
      metrics.arenaW = Math.max(240, rr.width);
      metrics.arenaH = Math.max(260, rr.height);
      metrics.arenaCx = metrics.arenaLeft + metrics.arenaW / 2;
      metrics.arenaCy = metrics.arenaTop + metrics.arenaH / 2;

      portrait.style.width = `${metrics.aboutW.toFixed(1)}px`;
      portrait.style.height = `${metrics.aboutH.toFixed(1)}px`;
    };
    syncBounds();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncBounds) : null;
    ro?.observe(stageBox);
    ro?.observe(anchor);
    ro?.observe(arena);
    window.addEventListener("resize", syncBounds, { passive: true });
    document.fonts?.ready.then(syncBounds);

    // Load portrait once for pixel-sampled particle disintegration + pre-bake balanced palette glow sprites
    let particles: DissolveParticle[] = [];
    const glowSprites = buildGlowSprites();
    const sampleImg = new window.Image();
    sampleImg.crossOrigin = "anonymous";
    sampleImg.onload = () => {
      if (!disposed) {
        particles = buildPortraitParticles(sampleImg, tools);
      }
    };
    sampleImg.src = portraitSrc;

    const nodes = seedBalancedNodes(tools, isMobile ? 0.66 : 0.92);
    const pointer = { x: 0, y: 0, active: false };
    let hoveredIdx: number | null = null;

    const badgeCleanups: Array<() => void> = [];
    nodeRefs.current.forEach((el, idx) => {
      if (!el) return;
      const onEnter = () => {
        hoveredIdx = idx;
        el.style.zIndex = "50";
      };
      const onLeave = () => {
        el.style.zIndex = "";
        if (hoveredIdx === idx) hoveredIdx = null;
      };
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointerleave", onLeave);
      badgeCleanups.push(() => {
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointerleave", onLeave);
      });
    });

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = arena.getBoundingClientRect();
      pointer.x = e.clientX - (rect.left + rect.width / 2);
      pointer.y = e.clientY - (rect.top + rect.height / 2);
      pointer.active =
        e.clientX >= rect.left - 80 &&
        e.clientX <= rect.right + 80 &&
        e.clientY >= rect.top - 80 &&
        e.clientY <= rect.bottom + 80;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    arena.addEventListener("pointerleave", onPointerLeave);

    let rafId = 0;
    let disposed = false;
    let isVisible = true;
    let smoothQ = clamp01(scrollProgressRef.current);
    let elapsed = 0;
    let lastTime = performance.now();

    const GRAVITY_K = 6.2;
    const FLOAT_FORCE = 18;
    const REPULSE_RADIUS = 78;
    const REPULSE_FORCE = 760;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      const physDt = Math.min(0.033, dt);
      lastTime = now;
      elapsed += dt;

      const targetQ = clamp01(scrollProgressRef.current);
      smoothQ += (targetQ - smoothQ) * (1 - Math.pow(0.0009, dt));
      if (Math.abs(targetQ - smoothQ) < 1e-5) smoothQ = targetQ;

      const stageActive = smoothQ >= 0.305;
      if (!stageActive) {
        if (selectedIdxRef.current !== null) {
          selectedIdxRef.current = null;
          setSelectedState(null);
        }
        overlay.style.visibility = "hidden";
        overlay.style.opacity = "0";
        overlay.style.pointerEvents = "none";
        overlay.style.zIndex = "1";
        ctx.clearRect(0, 0, metrics.stageW, metrics.stageH);
        if (isVisible && !document.hidden) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
        return;
      }

      overlay.style.visibility = "visible";
      overlay.style.opacity = "1";
      const pastScanHandoff = smoothQ >= 0.327;
      overlay.style.zIndex = pastScanHandoff ? "4" : "1";
      overlay.style.pointerEvents = smoothQ >= 0.34 ? "auto" : "none";

      // Scroll-driven dissolve progress [0..1] compressed proportionally to shorter runway (q: 0.327 -> 0.376)
      const dissolve = easeInOutCubic(seg(smoothQ, 0.327, 0.376));

      // Pitch-black #0A0A0A stage wash
      bg.style.opacity = clamp01(seg(smoothQ, 0.327, 0.348)).toFixed(3);

      // 1) Left-half anchored cybernetic portrait + progressive right-edge dissolve mask
      const pLeft = lerp(metrics.aboutLeft, metrics.targetLeft, dissolve);
      const pTop = lerp(metrics.aboutTop, metrics.targetTop, dissolve);
      const pScaleX = lerp(1, metrics.targetW / metrics.aboutW, dissolve);
      const pScaleY = lerp(1, metrics.targetH / metrics.aboutH, dissolve);
      const curW = metrics.aboutW * pScaleX;
      const curH = metrics.aboutH * pScaleY;

      // transformOrigin: "top left" keeps coordinate math exact
      portrait.style.transform = `translate3d(${pLeft.toFixed(1)}px, ${pTop.toFixed(1)}px, 0) scale(${pScaleX.toFixed(4)}, ${pScaleY.toFixed(4)})`;
      portrait.style.opacity = "1";
      portrait.style.visibility = "visible";

      if (dissolve > 0.01) {
        const solidStop = lerp(100, 60, dissolve);
        const fadeMid = lerp(100, 80, dissolve);
        const clearStop = lerp(100, 98, dissolve);
        const mask = `linear-gradient(to right, #000 0%, #000 ${solidStop.toFixed(1)}%, rgba(0,0,0,0.5) ${fadeMid.toFixed(1)}%, transparent ${clearStop.toFixed(1)}%)`;
        portrait.style.maskImage = mask;
        portrait.style.webkitMaskImage = mask;
      } else {
        portrait.style.maskImage = "";
        portrait.style.webkitMaskImage = "";
      }

      if (bottomFadeRef.current) {
        bottomFadeRef.current.style.opacity = dissolve.toFixed(3);
      }

      // 2) Typography reveal
      const uiIn = easeOutCubic(seg(smoothQ, 0.334, 0.37));
      header.style.opacity = uiIn.toFixed(3);
      header.style.transform = `translate3d(0px, ${((1 - uiIn) * 14).toFixed(1)}px, 0)`;

      // 3) Right-side constellation physics
      const burstRaw = seg(smoothQ, 0.332, 0.382);
      const burstPos = easeOutCubic(burstRaw);
      const iconScale = 0.22 + 0.78 * easeOutCubic(seg(smoothQ, 0.332, 0.372));
      const iconOpacity = clamp01(seg(smoothQ, 0.33, 0.354));

      const halfW = Math.max(70, metrics.arenaW / 2 - badgeSize / 2 - 14);
      const halfH = Math.max(70, metrics.arenaH / 2 - badgeSize / 2 - 14);
      const damping = Math.exp(-5.0 * physDt);
      const badgeRadius = badgeSize * 0.56;

      const homeScale = isMobile ? 0.72 : 1;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const distToCursor = pointer.active ? Math.hypot(n.x - pointer.x, n.y - pointer.y) : Infinity;
        const isDirectlyUnderCursor = distToCursor < badgeRadius;

        if (hoveredIdx === i || selectedIdxRef.current === i || isDirectlyUnderCursor) {
          n.vx *= 0.15;
          n.vy *= 0.15;
          n.x += n.vx * physDt;
          n.y += n.vy * physDt;
          continue;
        }

        let fx = -(n.x - n.hx * homeScale) * GRAVITY_K;
        let fy = -(n.y - n.hy * homeScale) * GRAVITY_K;

        fx += Math.cos(elapsed * 0.95 + n.phase) * FLOAT_FORCE;
        fy += Math.sin(elapsed * 0.8 + n.phase * 1.35) * FLOAT_FORCE;

        if (pointer.active && burstRaw > 0.45 && distToCursor < REPULSE_RADIUS) {
          const dist = distToCursor || 1;
          const dx = n.x - pointer.x;
          const dy = n.y - pointer.y;
          const falloff = 1 - dist / REPULSE_RADIUS;
          const push = falloff * falloff * REPULSE_FORCE;
          fx += (dx / dist) * push;
          fy += (dy / dist) * push;
        }

        n.vx = (n.vx + fx * physDt) * damping;
        n.vy = (n.vy + fy * physDt) * damping;
        n.x += n.vx * physDt;
        n.y += n.vy * physDt;
      }

      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dist = Math.hypot(dx, dy);
            if (dist < 0.001) {
              dx = Math.cos(i + j);
              dy = Math.sin(i + j);
              dist = 1;
            }
            if (dist < minDist) {
              const overlap = (minDist - dist) * 0.5;
              const nx = dx / dist;
              const ny = dy / dist;
              const aLocked = selectedIdxRef.current === i;
              const bLocked = selectedIdxRef.current === j;
              if (aLocked && !bLocked) {
                b.x += nx * overlap * 2;
                b.y += ny * overlap * 2;
              } else if (bLocked && !aLocked) {
                a.x -= nx * overlap * 2;
                a.y -= ny * overlap * 2;
              } else if (!aLocked && !bLocked) {
                a.x -= nx * overlap;
                a.y -= ny * overlap;
                b.x += nx * overlap;
                b.y += ny * overlap;
              }
            }
          }
        }
      }

      const renderedCenters: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.x < -halfW) {
          n.x = -halfW;
          n.vx *= -0.45;
        } else if (n.x > halfW) {
          n.x = halfW;
          n.vx *= -0.45;
        }
        if (n.y < -halfH) {
          n.y = -halfH;
          n.vy *= -0.45;
        } else if (n.y > halfH) {
          n.y = halfH;
          n.vy *= -0.45;
        }

        const rx = n.x * burstPos;
        const ry = n.y * burstPos;
        renderedCenters.push({
          x: metrics.arenaCx + rx,
          y: metrics.arenaCy + ry,
        });

        const el = nodeRefs.current[i];
        if (!el) continue;

        if (iconOpacity <= 0.005) {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
          continue;
        }

        el.style.visibility = "visible";
        el.style.opacity = iconOpacity.toFixed(3);
        el.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) scale(${iconScale.toFixed(3)})`;
      }

      // 4) Update delicate SVG Constellation Lines (stroke-opacity: 0.15)
      let edgeIdx = 0;
      const maxEdgeDist = isMobile ? 160 : 210;
      const lineFade = iconOpacity * clamp01(seg(burstRaw, 0.25, 0.85));
      for (let i = 0; i < nodes.length && edgeIdx < MAX_CONSTELLATION_EDGES; i++) {
        for (let j = i + 1; j < nodes.length && edgeIdx < MAX_CONSTELLATION_EDGES; j++) {
          const ax = metrics.arenaW / 2 + nodes[i].x * burstPos;
          const ay = metrics.arenaH / 2 + nodes[i].y * burstPos;
          const bx = metrics.arenaW / 2 + nodes[j].x * burstPos;
          const by = metrics.arenaH / 2 + nodes[j].y * burstPos;
          const d = Math.hypot(bx - ax, by - ay);
          if (d <= maxEdgeDist) {
            const lineEl = edgeRefs.current[edgeIdx];
            if (lineEl) {
              const isHighlighted = hoveredIdx === i || hoveredIdx === j;
              lineEl.setAttribute("x1", ax.toFixed(1));
              lineEl.setAttribute("y1", ay.toFixed(1));
              lineEl.setAttribute("x2", bx.toFixed(1));
              lineEl.setAttribute("y2", by.toFixed(1));
              lineEl.style.opacity = lineFade.toFixed(3);
              lineEl.style.strokeOpacity = isHighlighted ? "0.72" : "0.21";
              lineEl.style.stroke = isHighlighted
                ? tools[hoveredIdx ?? i]?.brandColor ?? "#FFFFFF"
                : "#FFFFFF";
              lineEl.style.strokeWidth = isHighlighted ? "1.9" : "1.4";
            }
            edgeIdx++;
          }
        }
      }
      for (let k = edgeIdx; k < MAX_CONSTELLATION_EDGES; k++) {
        const lineEl = edgeRefs.current[k];
        if (lineEl) lineEl.style.opacity = "0";
      }

      // 5) Portrait-to-Constellation filament strings linking dissolved portrait to leftmost nodes
      const sortedByLeft = renderedCenters
        .map((pt, idx) => ({ idx, x: pt.x, y: pt.y }))
        .sort((a, b) => a.x - b.x)
        .slice(0, PORTRAIT_FILAMENT_COUNT);

      const filamentFade = clamp01(seg(dissolve, 0.35, 0.9)) * iconOpacity;
      for (let f = 0; f < PORTRAIT_FILAMENT_COUNT; f++) {
        const fEl = filamentRefs.current[f];
        const gEl = filamentGradRefs.current[f];
        const target = sortedByLeft[f];
        if (!fEl || !target || filamentFade <= 0.01) {
          if (fEl) fEl.style.opacity = "0";
          continue;
        }
        const anchorU = 0.56 + (f % 2) * 0.07;
        const anchorV = 0.24 + (f / Math.max(1, PORTRAIT_FILAMENT_COUNT - 1)) * 0.52;
        const px1 = pLeft + curW * anchorU;
        const py1 = pTop + curH * anchorV;
        const x1s = px1.toFixed(1);
        const y1s = py1.toFixed(1);
        const x2s = target.x.toFixed(1);
        const y2s = target.y.toFixed(1);

        fEl.setAttribute("x1", x1s);
        fEl.setAttribute("y1", y1s);
        fEl.setAttribute("x2", x2s);
        fEl.setAttribute("y2", y2s);

        if (gEl) {
          gEl.setAttribute("x1", x1s);
          gEl.setAttribute("y1", y1s);
          gEl.setAttribute("x2", x2s);
          gEl.setAttribute("y2", y2s);
        }

        fEl.style.strokeWidth = "1.4";
        fEl.style.opacity = (filamentFade * 0.22).toFixed(3);
      }

      // 6) Fixed-pool Magnetic Glow Particles steering along curved arcs into live tool icons (no shadowBlur)
      ctx.clearRect(0, 0, metrics.stageW, metrics.stageH);
      if (dissolve > 0.01 && particles.length > 0 && renderedCenters.length > 0) {
        const streamBoost = clamp01(seg(dissolve, 0.08, 1.0));
        const steerMix = 1 - Math.exp(-2.4 * dt);

        ctx.globalCompositeOperation = "lighter";

        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          if (dissolve < pt.threshold) {
            pt.initialized = false;
            continue;
          }

          const targetCenter = renderedCenters[pt.targetIdx] ?? {
            x: metrics.arenaCx,
            y: metrics.arenaCy,
          };

          if (!pt.initialized) {
            const originX = pLeft + pt.u * curW;
            const originY = pTop + pt.v * curH;
            const preTravel = pt.age / 14;
            const t0 = clamp01(preTravel * 0.78);
            const arc0 = Math.sin(t0 * Math.PI) * Math.sin(pt.wobblePhase) * 28;
            pt.initialized = true;
            pt.x = lerp(originX, targetCenter.x, t0);
            pt.y = lerp(originY, targetCenter.y, t0) + arc0;
            pt.vx = pt.speed;
            pt.vy = Math.sin(pt.wobblePhase) * 14;
          }

          const dx = targetCenter.x - pt.x;
          const dy = targetCenter.y - pt.y;
          const dist = Math.hypot(dx, dy) || 1;

          // Respawn cleanly along the dissolving right edge once inside 20px of target or past maxLife
          if (dist <= 20 || pt.age >= pt.maxLife) {
            pt.age = 0;
            pt.x = pLeft + pt.u * curW;
            pt.y = pTop + pt.v * curH;
            pt.vx = pt.speed * 0.9;
            pt.vy = Math.sin(pt.wobblePhase + elapsed) * 16;
          } else {
            const nx = dx / dist;
            const ny = dy / dist;
            // Perpendicular sine-wave sway mixed with magnetic homing vector
            const sway = Math.sin(elapsed * 1.2 + pt.wobblePhase) * 11;
            const desiredVx = nx * pt.speed - ny * sway;
            const desiredVy = ny * pt.speed + nx * sway;

            pt.vx += (desiredVx - pt.vx) * steerMix;
            pt.vy += (desiredVy - pt.vy) * steerMix;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.age += dt;
          }

          // Smooth fade-in on portrait edge + smooth fade-out within 20-34px of target icon
          const fadeIn = pt.age < 0.75 ? pt.age / 0.75 : 1;
          const arrivalFade = dist < 34 ? clamp01((dist - 18) / 16) : 1;
          const env = fadeIn * arrivalFade * streamBoost;
          if (env <= 0.02) continue;

          // Pre-baked two-pass glow sprite blit (zero arc/path tessellation per frame)
          const sprite = glowSprites[pt.spriteIdx];
          if (!sprite) continue;
          const d = pt.drawRadius * 2;
          ctx.globalAlpha = pt.alpha * env;
          ctx.drawImage(sprite, pt.x - pt.drawRadius, pt.y - pt.drawRadius, d, d);
        }

        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
      }

      if (isVisible && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const wakeLoop = () => {
      if (disposed || rafId || !isVisible || document.hidden) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const vis = entries[0]?.isIntersecting ?? true;
              if (vis && !isVisible) {
                isVisible = true;
                wakeLoop();
              } else if (!vis) {
                isVisible = false;
                cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: "120px 0px" }
          )
        : null;
    io?.observe(stageBox);

    const onVisChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        wakeLoop();
      }
    };
    document.addEventListener("visibilitychange", onVisChange);

    wakeLoop();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("resize", syncBounds);
      window.removeEventListener("pointermove", onPointerMove);
      arena.removeEventListener("pointerleave", onPointerLeave);
      badgeCleanups.forEach((fn) => fn());
    };
  }, [portraitAnchorRef, portraitSrc, reducedMotion, scrollProgressRef, stageBoxRef, tools]);

  const staticNodes = reducedMotion ? seedBalancedNodes(tools, 0.92) : null;
  const selectedTool = selectedState !== null ? tools[selectedState.idx] ?? null : null;

  return (
    <section
      ref={overlayRef}
      data-testid="tools-cluster-section"
      aria-label={title}
      style={
        reducedMotion
          ? { isolation: "isolate" }
          : { isolation: "isolate", visibility: "hidden", opacity: 0, pointerEvents: "none", zIndex: 1 }
      }
      className={
        reducedMotion
          ? "relative bg-[#0A0A0A] pad-x py-24"
          : "absolute inset-0 flex h-full w-full flex-col justify-between overflow-hidden pad-x pt-20 pb-8 md:pt-22 md:pb-10"
      }
    >
      {/* Pure pitch-black #0A0A0A stage wash */}
      {!reducedMotion && (
        <div
          ref={bgRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 z-0 bg-[#0A0A0A]"
        />
      )}

      {/* Full-stage particle dissolve & streaming filament canvas (strictly behind portrait z-10) */}
      {!reducedMotion && (
        <canvas
          ref={particleCanvasRef}
          data-testid="tools-particle-canvas"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] block h-full w-full"
        />
      )}

      {/* Full-stage SVG filament strings bridging portrait right edge -> constellation with heavy fade toward face */}
      {!reducedMotion && (
        <svg
          data-testid="tools-portrait-filaments"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
        >
          <defs>
            {Array.from({ length: PORTRAIT_FILAMENT_COUNT }, (_, idx) => (
              <linearGradient
                key={idx}
                id={`tools-filament-grad-${idx}`}
                ref={(el) => {
                  filamentGradRefs.current[idx] = el;
                }}
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <stop offset="0%" stopColor="#ECEAE4" stopOpacity="0" />
                <stop offset="40%" stopColor="#ECEAE4" stopOpacity="0.03" />
                <stop offset="56%" stopColor="#ECEAE4" stopOpacity="0.16" />
                <stop offset="72%" stopColor="#ECEAE4" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#ECEAE4" stopOpacity="1" />
              </linearGradient>
            ))}
          </defs>
          {Array.from({ length: PORTRAIT_FILAMENT_COUNT }, (_, idx) => (
            <line
              key={idx}
              ref={(el) => {
                filamentRefs.current[idx] = el;
              }}
              stroke={`url(#tools-filament-grad-${idx})`}
              strokeWidth="1.4"
              strokeDasharray="2 6"
              className="transition-[stroke-width,opacity] duration-150"
              style={{ opacity: 0 }}
            />
          ))}
        </svg>
      )}

      {/* Left-half anchored half-dissolved cybernetic portrait */}
      {!reducedMotion && (
        <div
          ref={portraitRef}
          data-testid="tools-exit-portrait"
          aria-hidden="true"
          style={{
            transformOrigin: "top left",
            transform: "translate3d(0px, 0px, 0) scale(1, 1)",
            opacity: 1,
            filter: "grayscale(100%) contrast(1.05)",
          }}
          className="pointer-events-none absolute top-0 left-0 z-10 overflow-hidden will-change-[transform,opacity]"
        >
          <Image
            src={portraitSrc}
            alt={portraitAlt}
            fill
            unoptimized
            priority
            sizes="(max-width: 768px) 80vw, 45vw"
            className="object-cover object-top"
          />
          <div
            ref={bottomFadeRef}
            data-testid="tools-portrait-bottom-fade"
            aria-hidden="true"
            style={{
              background:
                "linear-gradient(to top, #0A0A0A 0%, rgba(10, 10, 10, 0.78) 7%, rgba(10, 10, 10, 0.35) 13%, rgba(10, 10, 10, 0) 19%)",
              opacity: 0,
            }}
            className="pointer-events-none absolute inset-0"
          />
        </div>
      )}

      {/* Swiss Brutalist Header */}
      <div
        ref={headerRef}
        style={reducedMotion ? undefined : { opacity: 0 }}
        className="relative z-20"
      >
        <HairlineRule className="mb-6" />
        <div className="mb-2 flex items-center gap-3">
          <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
          <span className="text-[15px] text-[#8B8B90]">{kickerLabel}</span>
          <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
            {kickerNum}
          </span>
        </div>

        <h2 className="font-display text-[clamp(40px,5.6vw,88px)] font-black leading-[0.88] uppercase text-[#ECEAE4]">
          {title}
        </h2>
      </div>

      {/* Right-Side Interactive Constellation Arena */}
      <div className="relative z-20 flex flex-1 items-center justify-end py-2">
        <div
          ref={arenaRef}
          data-testid="tools-physics-arena"
          className="relative mt-auto mb-auto h-[46svh] min-h-[320px] w-full md:mt-0 md:mb-0 md:ml-auto md:h-[56svh] md:min-h-[400px] md:w-[58%]"
        >
          {/* Subtle Swiss crosshair at exact right-cluster gravity center */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="h-px w-10 bg-white/[0.06]" />
            <span className="absolute h-10 w-px bg-white/[0.06]" />
          </div>

          {/* Delicate SVG Constellation Network Graph (stroke-opacity: 0.15) */}
          {!reducedMotion && (
            <svg
              data-testid="tools-constellation-lines"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible"
            >
              {Array.from({ length: MAX_CONSTELLATION_EDGES }, (_, idx) => (
                <line
                  key={idx}
                  ref={(el) => {
                    edgeRefs.current[idx] = el;
                  }}
                  stroke="#FFFFFF"
                  strokeWidth="1.4"
                  strokeOpacity="0.21"
                  strokeDasharray={idx % 2 === 1 ? "2 5" : undefined}
                  className="transition-[stroke,stroke-width,stroke-opacity] duration-150"
                  style={{ opacity: 0 }}
                />
              ))}
            </svg>
          )}

          {tools.map((tool, idx) => {
            const staticPos = staticNodes?.[idx];
            return (
              <div
                key={tool.id}
                ref={(el) => {
                  nodeRefs.current[idx] = el;
                }}
                data-testid={`tool-node-${tool.id}`}
                style={
                  {
                    "--brand": tool.brandColor,
                    transform: staticPos
                      ? `translate3d(${staticPos.x.toFixed(1)}px, ${staticPos.y.toFixed(1)}px, 0) scale(1)`
                      : "translate3d(0px, 0px, 0) scale(0.22)",
                    opacity: reducedMotion ? 1 : 0,
                  } as CSSProperties
                }
                className="group absolute top-1/2 left-1/2 z-[2] -mt-[27px] -ml-[27px] h-[54px] w-[54px] hover:z-50 focus-within:z-50 md:-mt-[32px] md:-ml-[32px] md:h-[64px] md:w-[64px]"
              >
                <button
                  type="button"
                  onClick={(e) => handleToolClick(idx, e)}
                  aria-expanded={selectedState?.idx === idx}
                  aria-label={`${tool.name} // ${tool.category}`}
                  style={
                    selectedState?.idx === idx
                      ? {
                          borderColor: `color-mix(in srgb, ${tool.brandColor} 80%, transparent)`,
                          boxShadow: `0 0 28px color-mix(in srgb, ${tool.brandColor} 38%, transparent)`,
                        }
                      : undefined
                  }
                  className="relative flex h-full w-full cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#111115] shadow-[0_10px_28px_rgba(0,0,0,0.65)] transition-[border-color,box-shadow,background-color] duration-300 outline-none hover:border-[color:var(--brand)]/75 hover:bg-[#16161B] hover:shadow-[0_0_26px_color-mix(in_srgb,var(--brand)_34%,transparent)] focus-visible:border-[color:var(--brand)]"
                >
                  {tool.iconSrc ? (
                    <Image
                      src={tool.iconSrc}
                      alt=""
                      width={34}
                      height={34}
                      unoptimized
                      className="h-7 w-7 object-contain transition-transform duration-300 group-hover:scale-110 md:h-8 md:w-8"
                    />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="h-6 w-6 transition-transform duration-300 group-hover:scale-110 md:h-7 md:w-7"
                    >
                      <path d={tool.svgPath} fill={tool.brandColor} />
                      {tool.secondarySvgPath && (
                        <path
                          d={tool.secondarySvgPath}
                          fill={tool.secondaryColor ?? tool.brandColor}
                        />
                      )}
                    </svg>
                  )}

                  {selectedState?.idx !== idx && (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute -top-10 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/25 bg-[#121216] px-3 py-1 font-mono text-[10px] tracking-[0.06em] uppercase text-[#ECEAE4] opacity-0 shadow-[0_10px_28px_rgba(0,0,0,0.9)] transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                    >
                      <span>{tool.name}</span>
                      <span className="ml-1.5 text-[#8B8B90]">{"//"} {tool.category}</span>
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Click-to-open Mini Square Detail Card */}
      <AnimatePresence mode="wait">
        {selectedTool && selectedState && (
          <motion.div
            key={selectedTool.id}
            data-testid="tool-detail-card"
            role="dialog"
            aria-label={`${selectedTool.name} details`}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${selectedState.left}px`,
              top: `${selectedState.top}px`,
              borderColor: `color-mix(in srgb, ${selectedTool.brandColor} 42%, rgba(255,255,255,0.12))`,
              boxShadow: `0 18px 44px rgba(0,0,0,0.86), 0 0 24px color-mix(in srgb, ${selectedTool.brandColor} 18%, transparent)`,
            }}
            className="pointer-events-auto absolute z-40 flex min-h-[190px] w-[220px] flex-col justify-between rounded-sm border bg-[#0D0D0D]/95 p-4 backdrop-blur-md"
          >
            <div>
              <div className="mb-3 flex items-start justify-between">
                <div
                  style={{
                    borderColor: `color-mix(in srgb, ${selectedTool.brandColor} 35%, rgba(255,255,255,0.12))`,
                    boxShadow: `0 0 14px color-mix(in srgb, ${selectedTool.brandColor} 28%, transparent)`,
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-sm border bg-[#141418]"
                >
                  {selectedTool.iconSrc ? (
                    <Image
                      src={selectedTool.iconSrc}
                      alt=""
                      width={20}
                      height={20}
                      unoptimized
                      className="h-5 w-5 object-contain"
                    />
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
                      <path d={selectedTool.svgPath} fill={selectedTool.brandColor} />
                      {selectedTool.secondarySvgPath && (
                        <path
                          d={selectedTool.secondarySvgPath}
                          fill={selectedTool.secondaryColor ?? selectedTool.brandColor}
                        />
                      )}
                    </svg>
                  )}
                </div>

                <button
                  type="button"
                  data-testid="tool-detail-close"
                  aria-label="Close tool details"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedState(null);
                  }}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm text-[15px] leading-none text-[#8B8B90] transition-colors hover:bg-white/[0.08] hover:text-[#ECEAE4]"
                >
                  ×
                </button>
              </div>

              <div
                style={{ color: selectedTool.brandColor }}
                className="font-mono text-[9px] tracking-[0.12em] uppercase"
              >
                {selectedTool.category}
              </div>

              <h3 className="mt-1 font-display text-[22px] font-extrabold leading-[1.02] tracking-[0.02em] uppercase text-[#ECEAE4]">
                {selectedTool.name}
              </h3>
            </div>

            <p className="mt-3 text-[11.5px] leading-[1.45] text-[#B4B4BC]">
              {selectedTool.description}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
