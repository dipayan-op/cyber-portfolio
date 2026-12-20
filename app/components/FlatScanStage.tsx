"use client";

import Image from "next/image";
import {
  type CSSProperties,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
} from "react";

export interface FlatScanStageProps {
  /** Path to the unmodified 2D portrait image (e.g. "/images/profile.png") */
  src: string;
  alt: string;
  /** Parent sticky stage container ref for anchor-relative positioning */
  stageBoxRef: RefObject<HTMLDivElement | null>;
  /** Empty layout anchor ref defining the exact flat 2D portrait bounds */
  anchorRef: RefObject<HTMLDivElement | null>;
  /** Parent continuous scroll progress ref normalized to [0..1] */
  scrollProgressRef: MutableRefObject<number>;
  /** Scroll timeline [start, end] in q-space where the flat scan stage is visible */
  activeWindow?: readonly [number, number];
  /** Scroll timeline [start, end] in q-space where the horizontal laser sweeps 0% -> 100% */
  scanWindow?: readonly [number, number];
  /** Optional lifecycle callbacks for chaining custom transitions into the next stage (e.g. Tools) */
  onScanEnter?: () => void;
  onScanProgress?: (progress: number) => void;
  onScanExit?: () => void;
  /** Optional slot for chaining overlays or next-stage transition markers */
  children?: ReactNode;
}

const DEFAULT_ACTIVE_WINDOW: readonly [number, number] = [0.141, 0.327];
const DEFAULT_SCAN_WINDOW: readonly [number, number] = [0.149, 0.312];

// Match HeroAboutSection / PortraitWebGLStage piecewise q -> p mapping for frame-exact handoff
const QK = [0, 0.52, 0.8, 1] as const;
const PK = [0, 0.7, 0.74, 1] as const;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function toP(q: number): number {
  for (let i = 1; i < QK.length; i++) {
    if (q <= QK[i]) {
      return PK[i - 1] + ((PK[i] - PK[i - 1]) * (q - QK[i - 1])) / (QK[i] - QK[i - 1]);
    }
  }
  return 1;
}

/**
 * Self-contained, completely flat 2D portrait scan stage.
 * - Zero WebGL / Three.js, zero depth map, zero blur, zero distortion
 * - Zero 3D perspective, rotateX, or rotateY on the frame or corner viewfinder brackets
 * - Unmodified /images/profile.png (object-cover object-top)
 * - Subtle crisp horizontal 2D scanline sweeping top -> bottom with SCAN 000%–100% readout
 * - Clean onScanEnter / onScanProgress / onScanExit hooks for chaining into "Tools I Work On"
 */
export function FlatScanStage({
  src,
  alt,
  stageBoxRef,
  anchorRef,
  scrollProgressRef,
  activeWindow = DEFAULT_ACTIVE_WINDOW,
  scanWindow = DEFAULT_SCAN_WINDOW,
  onScanEnter,
  onScanProgress,
  onScanExit,
  children,
}: FlatScanStageProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const scanLineRef = useRef<HTMLDivElement>(null);
  const desktopCounterRef = useRef<HTMLSpanElement>(null);
  const mobileCounterRef = useRef<HTMLSpanElement>(null);

  const callbacksRef = useRef({ onScanEnter, onScanProgress, onScanExit });
  useEffect(() => {
    callbacksRef.current = { onScanEnter, onScanProgress, onScanExit };
  }, [onScanEnter, onScanProgress, onScanExit]);

  useEffect(() => {
    const stageBox = stageBoxRef.current;
    const anchor = anchorRef.current;
    const section = sectionRef.current;
    const frame = frameRef.current;
    const scanLine = scanLineRef.current;
    if (!stageBox || !anchor || !section || !frame || !scanLine) return;

    let frameH = 450;
    let isInsideScan = false;
    let lastPct = -1;
    let rafId = 0;
    let disposed = false;
    let smoothP = toP(clamp01(scrollProgressRef.current));
    let lastTime = performance.now();

    const syncFrameBounds = () => {
      const sr = stageBox.getBoundingClientRect();
      const ar = anchor.getBoundingClientRect();
      const left = ar.left - sr.left;
      const top = ar.top - sr.top;
      const width = Math.max(1, ar.width);
      const height = Math.max(1, ar.height);
      frameH = height;

      frame.style.left = `${left.toFixed(1)}px`;
      frame.style.top = `${top.toFixed(1)}px`;
      frame.style.width = `${width.toFixed(1)}px`;
      frame.style.height = `${height.toFixed(1)}px`;
    };

    syncFrameBounds();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncFrameBounds) : null;
    ro?.observe(stageBox);
    ro?.observe(anchor);
    window.addEventListener("resize", syncFrameBounds, { passive: true });
    document.fonts?.ready.then(syncFrameBounds);

    const activeStartP = toP(activeWindow[0]);
    const activeEndP = toP(activeWindow[1]);
    const scanStartP = toP(scanWindow[0]);
    const scanEndP = toP(scanWindow[1]);
    const fadeInLen = Math.max(0.01, (activeEndP - activeStartP) * 0.1);
    const fadeOutLen = Math.max(0.01, (activeEndP - activeStartP) * 0.1);

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetP = toP(clamp01(scrollProgressRef.current));
      smoothP += (targetP - smoothP) * (1 - Math.pow(0.0009, dt));
      if (Math.abs(targetP - smoothP) < 1e-5) smoothP = targetP;

      const p = smoothP;
      const vis =
        smooth(activeStartP, activeStartP + fadeInLen, p) *
        (1 - smooth(activeEndP - fadeOutLen, activeEndP, p));

      const nowActive = p >= activeStartP && p <= activeEndP;
      if (nowActive && !isInsideScan) {
        isInsideScan = true;
        callbacksRef.current.onScanEnter?.();
      } else if (!nowActive && isInsideScan) {
        isInsideScan = false;
        callbacksRef.current.onScanExit?.();
      }

      if (vis > 0.002) {
        section.style.visibility = "visible";
        section.style.opacity = vis.toFixed(3);

        const scanProgress = clamp01((p - scanStartP) / Math.max(0.001, scanEndP - scanStartP));
        const yPx = scanProgress * frameH;
        frame.style.setProperty("--scan-progress", `${(scanProgress * 100).toFixed(2)}%`);
        scanLine.style.transform = `translate3d(0px, ${yPx.toFixed(1)}px, 0px)`;

        const pct = Math.round(scanProgress * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          const label = `SCAN ${String(pct).padStart(3, "0")}%`;
          if (desktopCounterRef.current) desktopCounterRef.current.textContent = label;
          if (mobileCounterRef.current) mobileCounterRef.current.textContent = label;
        }

        if (nowActive) {
          callbacksRef.current.onScanProgress?.(scanProgress);
        }
      } else {
        section.style.opacity = "0";
        section.style.visibility = "hidden";
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", syncFrameBounds);
    };
  }, [activeWindow, anchorRef, scanWindow, scrollProgressRef, stageBoxRef]);

  return (
    <div
      ref={sectionRef}
      data-testid="flat-scan-stage"
      aria-hidden="true"
      style={{ opacity: 0, visibility: "hidden" }}
      className="pointer-events-none absolute inset-0 z-[2]"
    >
      {/* Completely flat 2D portrait frame aligned to the About anchor (zero perspective / rotateX / rotateY) */}
      <div
        ref={frameRef}
        data-testid="flat-scan-frame"
        style={{ "--scan-progress": "0%" } as CSSProperties}
        className="pointer-events-none absolute bg-[#09090A]"
      >
        {/* Flat 2D corner viewfinder brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 -left-3 h-5 w-5 border-t border-l border-[#E8E2D8]/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 -right-3 h-5 w-5 border-t border-r border-[#E8E2D8]/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -left-3 h-5 w-5 border-b border-l border-[#E8E2D8]/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 -right-3 h-5 w-5 border-b border-r border-[#E8E2D8]/60"
        />

        {/* Dual-layer flat 2D portrait: full-color base + grayscale reveal synced to --scan-progress */}
        <div className="relative h-full w-full overflow-hidden">
          {/* Base Layer: unmodified full-color portrait */}
          <Image
            src={src}
            alt={alt}
            fill
            unoptimized
            priority
            sizes="(max-width: 768px) 80vw, 45vw"
            data-testid="flat-scan-base-image"
            className="object-cover object-top"
          />

          {/* Top Layer: crisp monochrome portrait clipped to the exact position of the scanline */}
          <div
            data-testid="flat-scan-grayscale-layer"
            aria-hidden="true"
            style={{
              clipPath: "inset(0 0 calc(100% - var(--scan-progress, 0%)) 0)",
              filter: "grayscale(100%) contrast(1.05)",
            }}
            className="pointer-events-none absolute inset-0"
          >
            <Image
              src={src}
              alt=""
              fill
              unoptimized
              priority
              sizes="(max-width: 768px) 80vw, 45vw"
              className="object-cover object-top"
            />
          </div>
        </div>

        {/* Subtle, crisp 2D horizontal laser scanline (does not alter or distort image underneath) */}
        <div
          ref={scanLineRef}
          data-testid="flat-scan-line"
          style={{ transform: "translate3d(0px, 0px, 0px)" }}
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] will-change-transform"
        >
          <div className="h-full w-full bg-[#D4FF3F]/85 shadow-[0_0_8px_rgba(212,255,63,0.45)]" />
          <span
            ref={desktopCounterRef}
            data-testid="stage-scan-label"
            className="hidden md:block absolute top-1/2 left-[calc(100%+20px)] -translate-y-1/2 border-l border-[#D4FF3F]/50 pl-2.5 font-mono text-[10px] leading-[16px] tracking-[0.06em] uppercase whitespace-nowrap tabular-nums text-[#ECE8E1]"
          >
            SCAN 000%
          </span>
        </div>

        {/* Mobile readout positioned cleanly below the flat frame */}
        <div className="mt-4 flex justify-center md:hidden">
          <span
            ref={mobileCounterRef}
            className="font-mono text-[10px] leading-[16px] tracking-[0.06em] uppercase whitespace-nowrap tabular-nums text-[#ECE8E1]/90"
          >
            SCAN 000%
          </span>
        </div>

        {children}
      </div>
    </div>
  );
}
