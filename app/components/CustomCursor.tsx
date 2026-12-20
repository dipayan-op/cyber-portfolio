"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { EDITORIAL_EASE } from "./KineticText";

const CURSOR_SPRING = {
  stiffness: 420,
  damping: 32,
  mass: 0.45,
} as const;

const MAGNETIC_SPRING = {
  stiffness: 220,
  damping: 14,
  mass: 0.55,
} as const;

function subscribeFinePointer(callback: () => void) {
  const mq = window.matchMedia("(pointer: fine)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getFinePointerSnapshot() {
  return window.matchMedia("(pointer: fine)").matches;
}

function getFinePointerServerSnapshot() {
  return false;
}

/**
 * Scroll-aware custom pointer matching leandropuca.it (#cur):
 * 12px #D4FF3F dot at rest, expanding to 88px #09090A "Read" badge over
 * [data-cursor="read"] elements and updating dynamically during scroll.
 */
export function CustomCursor() {
  const prefersReducedMotion = useReducedMotion();
  const isFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot
  );
  const [moved, setMoved] = useState(false);
  const [cursorHidden, setCursorHidden] = useState(false);
  const [cursorText, setCursorText] = useState<string | null>(null);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const smoothX = useSpring(rawX, CURSOR_SPRING);
  const smoothY = useSpring(rawY, CURSOR_SPRING);

  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || !isFinePointer) return;

    const resolveTargetState = (el: EventTarget | null) => {
      if (!(el instanceof Element)) return { label: null, hide: false };
      const hit = el.closest<HTMLElement>("[data-cursor]");
      if (!hit) return { label: null, hide: false };
      if (hit.dataset.cursor === "hide") return { label: null, hide: true };
      return {
        label: hit.dataset.cursorLabel || (hit.dataset.cursor === "read" ? "Read" : null),
        hide: false,
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      lastPointer.current = { x: e.clientX, y: e.clientY };
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setMoved(true);
      const next = resolveTargetState(e.target);
      setCursorHidden(next.hide);
      setCursorText(next.label);
    };

    const handleScroll = () => {
      if (!lastPointer.current) return;
      const underPointer = document.elementFromPoint(
        lastPointer.current.x,
        lastPointer.current.y
      );
      const next = resolveTargetState(underPointer);
      setCursorHidden(next.hide);
      setCursorText(next.label);
    };

    const handleMouseLeave = () => {
      setMoved(false);
      setCursorHidden(false);
      setCursorText(null);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      document.documentElement.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [prefersReducedMotion, isFinePointer, rawX, rawY]);

  if (!isFinePointer || prefersReducedMotion) return null;

  const isBig = cursorText !== null;

  return (
    <motion.div
      aria-hidden="true"
      data-testid="custom-cursor"
      style={{
        x: smoothX,
        y: smoothY,
        translateX: "-50%",
        translateY: "-50%",
        width: 88,
        height: 88,
      }}
      animate={{
        opacity: moved && !cursorHidden ? 1 : 0,
        scale: isBig ? 1 : 12 / 88,
        backgroundColor: isBig ? "#09090A" : "#D4FF3F",
        color: isBig ? "#D4FF3F" : "#09090A",
      }}
      transition={{
        scale: { duration: 0.4, ease: EDITORIAL_EASE },
        backgroundColor: { duration: 0.3 },
        opacity: { duration: 0.2 },
      }}
      className="pointer-events-none fixed top-0 left-0 z-[1000] flex items-center justify-center rounded-full text-[13px] font-medium select-none will-change-transform"
    >
      {isBig && <span>{cursorText}</span>}
    </motion.div>
  );
}

export interface MagneticPullProps {
  children: ReactNode;
  strength?: number;
  className?: string;
}

/**
 * Magnetic hover pull wrapper replicating #mag (0.35 * offset with elastic spring snap-back).
 */
export function MagneticPull({
  children,
  strength = 0.35,
  className = "",
}: MagneticPullProps) {
  const prefersReducedMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, MAGNETIC_SPRING);
  const y = useSpring(rawY, MAGNETIC_SPRING);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    rawX.set((e.clientX - rect.left - rect.width / 2) * strength);
    rawY.set((e.clientY - rect.top - rect.height / 2) * strength);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.div
      data-testid="magnetic-pull"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ x: prefersReducedMotion ? 0 : x, y: prefersReducedMotion ? 0 : y }}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}
