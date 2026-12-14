"use client";

import "lenis/dist/lenis.css";
import { MotionConfig, useAnimationFrame } from "framer-motion";
import { ReactLenis, useLenis } from "lenis/react";
import { useEffect, useState, type ReactNode } from "react";

interface SmoothScrollProps {
  children: ReactNode;
}

/**
 * Steps Lenis inside Framer Motion's exact animation loop so scroll updates
 * and GPU transforms commit in the same frame with zero rubber-banding.
 */
function LenisFrameDriver() {
  const lenis = useLenis();

  useAnimationFrame((time) => {
    lenis?.raf(time);
  });

  return null;
}

/**
 * Root Lenis smooth-inertia scroll provider synchronized with Framer Motion.
 */
export function SmoothScroll({ children }: SmoothScrollProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setPrefersReducedMotion(mq.matches);

    syncPreference();
    mq.addEventListener("change", syncPreference);
    return () => mq.removeEventListener("change", syncPreference);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {prefersReducedMotion ? (
        children
      ) : (
        <ReactLenis
          root
          options={{
            lerp: 0.08,
            smoothWheel: true,
            wheelMultiplier: 0.95,
            autoRaf: false,
            anchors: true,
          }}
        >
          <LenisFrameDriver />
          {children}
        </ReactLenis>
      )}
    </MotionConfig>
  );
}
