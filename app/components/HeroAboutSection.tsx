"use client";

import { useReducedMotion, useScroll } from "framer-motion";
import Image from "next/image";
import { type ReactNode, useEffect, useRef } from "react";
import type { AboutWord, TaglineSegment, ToolItem } from "@/src/data/portfolioData";
import { FlatScanStage } from "./FlatScanStage";
import { SplitTextReveal, WordReveal } from "./KineticText";
import { PortraitWebGLStage } from "./PortraitWebGLStage";
import { ToolsClusterSection } from "./ToolsClusterSection";

export interface ToolsStageConfig {
  kickerNum: string;
  kickerLabel: string;
  title: string;
  hudTag?: string;
  subtitle: string;
  items: readonly ToolItem[];
}

export interface HeroAboutSectionProps {
  srHeading: string;
  dotLines: readonly string[];
  taglineLines: ReadonlyArray<readonly TaglineSegment[]>;
  bioColumnOne: string;
  locationTitle: string;
  locationSubtitle: string;
  portraitSrc: string;
  portraitAlt: string;
  kickerNum: string;
  kickerLabel: string;
  statementWords: readonly AboutWord[];
  hudLabels: readonly [string, string, string];
  tools: ToolsStageConfig;
  onScanEnter?: () => void;
  onScanProgress?: (progress: number) => void;
  onScanExit?: () => void;
  scanStageSlot?: ReactNode;
}

interface DotParticle {
  x: number;
  y: number;
  hx: number;
  hy: number;
  vx: number;
  vy: number;
  dl: number;
  r: number;
  s: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function seg(v: number, a: number, b: number): number {
  return clamp01((v - a) / (b - a));
}

function eo(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function io(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function applyClipReveal(el: HTMLElement | null, tin: number, tout: number, dist: number) {
  if (!el) return;
  if (tout > 0) {
    el.style.clipPath = `inset(${(eo(tout) * 100).toFixed(3)}% 0px 0% 0px)`;
    el.style.transform = `translate3d(0px, ${(-dist * io(tout)).toFixed(2)}px, 0px)`;
    return;
  }
  if (tin >= 0.999) {
    el.style.clipPath = "inset(0% 0px 0% 0px)";
    el.style.transform = "none";
    return;
  }
  el.style.clipPath = `inset(0% 0px ${((1 - eo(tin)) * 100).toFixed(3)}% 0px)`;
  el.style.transform = `translate3d(0px, ${(dist * (1 - eo(tin))).toFixed(2)}px, 0px)`;
}

/**
 * Unified #seq sticky stage:
 * - Hero portrait + interactive dot-matrix name canvas (#dots)
 * - Hero-to-About cubic morph -> Flat 2D Scan with dual-layer grayscale reveal
 * - Direct transition from grayscale portrait (scale 1 -> 0.2, opacity 1 -> 0) into Tools I Work With
 */
export function HeroAboutSection({
  srHeading,
  dotLines,
  taglineLines,
  bioColumnOne,
  locationTitle,
  locationSubtitle,
  portraitSrc,
  portraitAlt,
  kickerNum,
  kickerLabel,
  statementWords,
  hudLabels,
  tools,
  onScanEnter,
  onScanProgress,
  onScanExit,
  scanStageSlot,
}: HeroAboutSectionProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const seqRef = useRef<HTMLDivElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const heroAnchorRef = useRef<HTMLDivElement>(null);
  const aboutAnchorRef = useRef<HTMLDivElement>(null);
  const dotsCanvasRef = useRef<HTMLCanvasElement>(null);
  const fontProbeRef = useRef<HTMLSpanElement>(null);

  const heroMetaRef = useRef<HTMLDivElement>(null);
  const bioRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const scrollProgressRef = useRef(0);
  const { scrollYProgress } = useScroll({
    target: seqRef,
    offset: ["start start", "end end"],
  });

  // Interactive 2D dot-matrix Hero name canvas matching #dots on leandropuca.it
  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = dotsCanvasRef.current;
    const stage = stageBoxRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let pts: DotParticle[] = [];
    let W = 0;
    let H = 0;
    let lastW = 0;
    let rafId = 0;
    let isVisible = true;
    let t0 = performance.now();
    const pointer = { x: -9999, y: -9999 };

    const wakeDots = () => {
      if (!rafId && isVisible && !document.hidden && pts.length > 0) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const getDisplayFont = () => {
      if (!fontProbeRef.current) return '"Big Shoulders", Impact, sans-serif';
      return getComputedStyle(fontProbeRef.current).fontFamily;
    };

    const buildDots = (settled = false) => {
      const rect = stage.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const mob = W < 760;
      const gap = mob ? 5 : 8;
      const dotR = mob ? 1.5 : 2.2;
      const fontFamily = getDisplayFont();

      const offscreen = document.createElement("canvas");
      offscreen.width = W;
      offscreen.height = H;
      const octx = offscreen.getContext("2d");
      if (!octx) return;

      let fs = mob ? W * 0.42 : H * 0.44;
      octx.font = `900 ${fs}px ${fontFamily}`;
      const maxw = Math.max(1, ...dotLines.map((l) => octx.measureText(l).width));
      const fit = (mob ? (W - 40) * (H < 600 ? 0.84 : 1) : W * 0.5) / maxw;
      fs *= fit;

      octx.font = `900 ${fs}px ${fontFamily}`;
      octx.fillStyle = "#ffffff";
      octx.textBaseline = "alphabetic";

      const lh = fs * 0.9;
      const metaTop = heroMetaRef.current?.offsetTop ?? H * 0.8;
      const top = mob ? Math.max(96, metaTop - 28 - 2 * lh + fs * 0.08) : H * 0.125;
      const xStart = mob ? 20 : Math.max(20, Math.min(48, W * 0.03334));

      dotLines.forEach((line, idx) => {
        octx.fillText(line, xStart, top + lh * (idx + 1) - fs * 0.08);
      });

      const data = octx.getImageData(0, 0, W, H).data;
      const nextPts: DotParticle[] = [];

      for (let py = 0; py < H; py += gap) {
        for (let px = 0; px < W; px += gap) {
          if (data[(py * W + px) * 4 + 3] > 128) {
            nextPts.push({
              hx: px,
              hy: py,
              x: settled ? px : px + (Math.random() - 0.5) * W * 0.6,
              y: settled ? py : H + Math.random() * H * 0.5,
              vx: 0,
              vy: 0,
              dl: (px / Math.max(W, 1)) * 0.9 + Math.random() * 0.25,
              r: dotR,
              s: Math.random(),
            });
          }
        }
      }

      pts = nextPts;
      lastW = W;
      t0 = settled ? performance.now() - 10000 : performance.now();
    };

    const draw = () => {
      const q = clamp01(scrollProgressRef.current);
      const out = io(seg(q, 0, 0.04));

      ctx.clearRect(0, 0, W, H);
      if (out >= 0.999) {
        canvas.style.opacity = "0";
        rafId = 0;
        return;
      }

      canvas.style.opacity = String(1 - out);
      const elapsed = (performance.now() - t0) / 1000;
      const R = W < 760 ? 60 : 130;
      const R2 = R * R;

      ctx.fillStyle = "#ECEAE4";
      ctx.beginPath();
      let settledCount = 0;

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const ox = out * (p.s - 0.5) * W * 0.08;
        const oy = -out * (H * 0.18 + p.s * H * 0.34);

        const springK = elapsed > p.dl + 0.4 ? 0.06 : 0;
        let ax = (p.hx + ox - p.x) * springK;
        let ay = (p.hy + oy - p.y) * springK;

        if (out < 0.05) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dd = dx * dx + dy * dy;
          if (dd < R2) {
            const dist = Math.sqrt(dd) || 1;
            const force = (1 - dist / R) * 7;
            ax += (dx / dist) * force;
            ay += (dy / dist) * force;
          }
        }

        p.vx = (p.vx + ax) * 0.82;
        p.vy = (p.vy + ay) * 0.82;
        p.x += p.vx;
        p.y += p.vy;

        if (
          out === 0 &&
          elapsed > p.dl + 1.2 &&
          Math.abs(p.vx) < 0.02 &&
          Math.abs(p.vy) < 0.02 &&
          Math.abs(p.hx - p.x) < 0.05 &&
          Math.abs(p.hy - p.y) < 0.05
        ) {
          settledCount++;
        }

        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }

      ctx.fill();

      const allIdle = settledCount === pts.length && pointer.x < -1000 && out === 0;
      if (isVisible && !document.hidden && !allIdle) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      wakeDots();
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
      wakeDots();
    };

    const unsubDotsScroll = scrollYProgress.on("change", (rawQ) => {
      if (rawQ * 0.425 < 0.05) wakeDots();
    });

    let ro: ResizeObserver | undefined;
    let ioObs: IntersectionObserver | undefined;
    let cancelled = false;

    const init = async () => {
      try {
        await document.fonts.ready;
      } catch {
        // Fallback font
      }
      if (cancelled) return;

      buildDots(false);
      draw();

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      stage.addEventListener("pointerleave", onPointerLeave);

      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(() => {
          const cw = stage.clientWidth;
          const ch = stage.clientHeight;
          if (cw === lastW && ch === H) return;
          buildDots(cw === lastW);
        });
        ro.observe(stage);
      }

      if (typeof IntersectionObserver !== "undefined" && seqRef.current) {
        ioObs = new IntersectionObserver(
          (entries) => {
            const vis = entries[0]?.isIntersecting ?? true;
            if (vis && !isVisible) {
              isVisible = true;
              if (scrollProgressRef.current < 0.05) wakeDots();
            } else if (!vis) {
              isVisible = false;
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          },
          { threshold: 0.01 }
        );
        ioObs.observe(seqRef.current);
      }
    };

    init();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      unsubDotsScroll();
      window.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      ro?.disconnect();
      ioObs?.disconnect();
    };
  }, [dotLines, prefersReducedMotion, scrollYProgress]);

  // DOM text choreography synced directly with scrollYProgress (scaled 0..0.425 across 525svh)
  useEffect(() => {
    if (prefersReducedMotion) return;

    let lastLitCount = -1;

    const updateDOM = (rawQ: number) => {
      const q = clamp01(rawQ) * 0.425;
      scrollProgressRef.current = q;

      // Hero bottom meta exit (q: 0.00 -> 0.04)
      const metaOut = seg(q, 0, 0.04);
      if (heroMetaRef.current) {
        if (metaOut >= 1) {
          heroMetaRef.current.style.visibility = "hidden";
        } else {
          heroMetaRef.current.style.visibility = "visible";
          heroMetaRef.current.style.clipPath =
            metaOut > 0 ? `inset(0px 0px ${(eo(metaOut) * 100).toFixed(2)}% 0px)` : "";
          heroMetaRef.current.style.transform =
            metaOut > 0 ? `translate3d(0px, ${(-34 * io(metaOut)).toFixed(1)}px, 0px)` : "";
        }
      }

      // About Bio & word-by-word illumination (q: 0.04 -> 0.335, clears right into Tools burst)
      const bioVisible = q >= 0.035 && q <= 0.34;
      if (bioRef.current) {
        bioRef.current.style.visibility = bioVisible ? "visible" : "hidden";
        bioRef.current.style.opacity = bioVisible ? "1" : "0";
      }
      if (bioVisible) {
        const bioIn = seg(q, 0.04, 0.09);
        const bioOut = seg(q, 0.295, 0.335);
        applyClipReveal(bioRef.current, bioIn, bioOut, 34);

        const litCount = Math.round(seg(q, 0.15, 0.285) * statementWords.length);
        if (litCount !== lastLitCount) {
          lastLitCount = litCount;
          for (let i = 0; i < statementWords.length; i++) {
            const wEl = wordRefs.current[i];
            if (!wEl) continue;
            wEl.style.color =
              i < litCount ? (statementWords[i].accent ? "#D4FF3F" : "#ECEAE4") : "#626268";
          }
        }
      }
    };

    updateDOM(scrollYProgress.get());
    return scrollYProgress.on("change", updateDOM);
  }, [prefersReducedMotion, scrollYProgress, statementWords]);

  if (prefersReducedMotion) {
    return (
      <div id="seq" ref={seqRef} className="bg-[#09090A]">
        <section className="relative flex min-h-[100svh] flex-col justify-end overflow-x-clip">
          <h1 className="sr-only">{srHeading}</h1>
          <div className="pointer-events-none absolute top-[62px] left-1/2 aspect-[4/5] h-[calc(56%-20px)] -translate-x-1/2 overflow-hidden md:top-0 md:right-[2vw] md:left-auto md:h-full md:translate-x-0">
            <Image
              src={portraitSrc}
              alt={portraitAlt}
              fill
              preload
              fetchPriority="high"
              quality={95}
              sizes="(max-width: 768px) 80vw, 45vw"
              className="object-cover object-top"
            />
          </div>
          <div className="relative z-[2] pad-x pb-8 md:pb-12">
            <div className="grid grid-cols-1 items-end gap-5 md:grid-cols-[1.2fr_1fr_1fr_auto] md:gap-6">
              <SplitTextReveal
                as="p"
                mode="lines"
                trigger="mount"
                className="font-display text-[clamp(26px,2.6vw,40px)] font-extrabold leading-[0.95] tracking-[0.005em] uppercase text-[#ECEAE4]"
                lines={taglineLines}
              />
              <p className="max-w-[30ch] text-[16px] leading-[1.5] text-[#8B8B90]">{bioColumnOne}</p>
              <p className="max-w-[30ch] text-[16px] leading-[1.5] text-[#8B8B90]">
                <span className="block text-[#ECEAE4]">{locationTitle}</span>
                <span>{locationSubtitle}</span>
              </p>
            </div>
          </div>
        </section>

        <section id="about" className="pad-x pt-24 pb-16">
          <h2 className="mb-8 flex items-center gap-3 text-[15px] text-[#8B8B90]">
            <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
            <span className="font-display text-[22px] font-extrabold text-[#ECEAE4]">
              {kickerNum}
            </span>
            <span>{kickerLabel}</span>
          </h2>
          <WordReveal
            words={[...statementWords]}
            className="max-w-3xl font-sans text-[clamp(24px,2.4vw,34px)] leading-[1.15] tracking-[-0.02em]"
          />
        </section>

        <div id="tools">
          <ToolsClusterSection
            kickerNum={tools.kickerNum}
            kickerLabel={tools.kickerLabel}
            title={tools.title}
            hudTag={tools.hudTag}
            subtitle={tools.subtitle}
            tools={tools.items}
            portraitSrc={portraitSrc}
            portraitAlt={portraitAlt}
            reducedMotion
          />
        </div>
      </div>
    );
  }

  return (
    <div id="seq" ref={seqRef} className="relative h-[525svh] bg-[#09090A]">
      {/* Scroll anchor landing directly on the settled Tools I Work With cluster */}
      <div id="tools" aria-hidden="true" className="pointer-events-none absolute top-[82%] left-0 h-px w-px" />

      <div
        ref={stageBoxRef}
        className="sticky top-0 z-[10] h-[100svh] min-h-[640px] w-full overflow-hidden"
      >
        <h1 className="sr-only">{srHeading}</h1>

        {/* Probe element for Next.js Big Shoulders fontFamily */}
        <span
          ref={fontProbeRef}
          aria-hidden="true"
          className="pointer-events-none absolute opacity-0 font-display font-black"
        >
          A
        </span>

        {/* 1) Empty invisible Hero layout anchor (exact start bounds, zero duplicate images) */}
        <div
          ref={heroAnchorRef}
          data-testid="hero-portrait-anchor"
          aria-hidden="true"
          className="pointer-events-none absolute top-[62px] left-1/2 aspect-[4/5] h-[calc(56%-20px)] w-auto -translate-x-1/2 md:top-0 md:right-0 md:left-auto md:h-full md:translate-x-0"
        />

        {/* 2) Empty invisible About layout anchor (exact centered 0.65*Hv target bounds) */}
        <div
          ref={aboutAnchorRef}
          data-testid="about-portrait-anchor"
          aria-hidden="true"
          className="pointer-events-none absolute top-[38%] left-1/2 aspect-[4/5] h-[42svh] max-h-[380px] w-auto -translate-x-1/2 -translate-y-1/2 md:top-[calc(50%+1.5svh)] md:h-[65svh] md:max-h-none"
        />

        {/* 3) Single Three.js WebGL portrait stage (Hero relight, Hero-to-About morph) */}
        <PortraitWebGLStage
          src={portraitSrc}
          alt={portraitAlt}
          stageBoxRef={stageBoxRef}
          heroAnchorRef={heroAnchorRef}
          aboutAnchorRef={aboutAnchorRef}
          scrollProgressRef={scrollProgressRef}
          hudLabels={hudLabels}
          reducedMotion={prefersReducedMotion}
        />

        {/* 3b) Completely flat 2D scan stage with dual-layer grayscale reveal */}
        <FlatScanStage
          src={portraitSrc}
          alt={portraitAlt}
          stageBoxRef={stageBoxRef}
          anchorRef={aboutAnchorRef}
          scrollProgressRef={scrollProgressRef}
          onScanEnter={onScanEnter}
          onScanProgress={onScanProgress}
          onScanExit={onScanExit}
        >
          {scanStageSlot}
        </FlatScanStage>

        {/* 3c) Direct Portrait -> Magnetic Tool Icon Cluster right after Scan ends */}
        <ToolsClusterSection
          kickerNum={tools.kickerNum}
          kickerLabel={tools.kickerLabel}
          title={tools.title}
          hudTag={tools.hudTag}
          subtitle={tools.subtitle}
          tools={tools.items}
          portraitSrc={portraitSrc}
          portraitAlt={portraitAlt}
          stageBoxRef={stageBoxRef}
          portraitAnchorRef={aboutAnchorRef}
          scrollProgressRef={scrollProgressRef}
        />

        {/* 4) Interactive 2D Dot-Matrix Hero Name Canvas */}
        <canvas
          ref={dotsCanvasRef}
          data-testid="hero-dot-matrix"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] block h-full w-full"
        />

        {/* 5) Hero Bottom 4-Column Metadata */}
        <div
          ref={heroMetaRef}
          data-testid="hero-meta-bar"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] pad-x pb-[clamp(24px,4vw,48px)] will-change-transform"
        >
          <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[1.2fr_1fr_1fr_auto] md:gap-6">
            <SplitTextReveal
              as="p"
              mode="lines"
              trigger="mount"
              delay={0.28}
              stagger={0.08}
              duration={1.1}
              className="font-display text-[clamp(26px,2.6vw,40px)] font-extrabold leading-[0.95] tracking-[0.005em] uppercase text-[#ECEAE4]"
              lines={taglineLines}
            />

            <p className="max-w-[30ch] text-[15px] leading-[1.45] text-[#8B8B90] md:text-[16px] md:leading-[1.5]">
              {bioColumnOne}
            </p>

            <p className="hidden max-w-[30ch] text-[16px] leading-[1.5] text-[#8B8B90] md:block">
              <span className="block text-[#ECEAE4]">{locationTitle}</span>
              <span>{locationSubtitle}</span>
            </p>

            <div className="hidden items-center gap-3 text-[13px] text-[#8B8B90] md:flex">
              <span>Scroll</span>
              <span className="scroll-hairline" aria-hidden="true" />
            </div>
          </div>
        </div>

        {/* 6) About Bio Overlay */}
        <section
          id="about"
          aria-labelledby="ab-h"
          className="pointer-events-none absolute inset-0 z-[3] [--cw:calc((100%-2*var(--pad)-264px)/12)] [--pb:clamp(24px,4vw,48px)]"
        >
          <div
            ref={bioRef}
            data-testid="about-bio-block"
            style={{ visibility: "hidden", opacity: 0, clipPath: "inset(0% 0px 100% 0px)" }}
            className="absolute inset-x-[var(--pad)] bottom-[var(--pb)] will-change-[clip-path,transform] md:inset-x-auto md:left-[var(--pad)] md:w-[calc(var(--cw)*4+72px)]"
          >
            <h2 id="ab-h" className="mb-4 flex items-center gap-3 text-[15px] text-[#8B8B90] md:mb-8">
              <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
              <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
                {kickerNum}
              </span>
              <span>{kickerLabel}</span>
            </h2>

            <p className="font-sans text-[clamp(20px,2.4vw,34px)] font-normal leading-[1.15] tracking-[-0.02em]">
              {statementWords.map((word, idx) => (
                <span
                  key={`${word.text}-${idx}`}
                  ref={(el) => {
                    wordRefs.current[idx] = el;
                  }}
                  style={{ color: "#626268", transition: "color 0.2s ease" }}
                  className="mr-[0.26em] inline-block"
                >
                  {word.text}
                </span>
              ))}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
