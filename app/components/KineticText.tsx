"use client";

import { motion, type Variants } from "framer-motion";
import Link from "next/link";
import { Fragment, useState, type MouseEventHandler, type ReactNode } from "react";
import type { AboutWord, TaglineSegment } from "@/src/data/portfolioData";

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

export interface SplitTextLine {
  segments: readonly TaglineSegment[];
  className?: string;
}

export interface SplitTextRevealProps {
  lines: ReadonlyArray<string | readonly TaglineSegment[] | SplitTextLine>;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  mode?: "lines" | "chars";
  trigger?: "mount" | "inView";
  delay?: number;
  stagger?: number;
  duration?: number;
  ease?: readonly [number, number, number, number];
  viewportAmount?: number;
  className?: string;
}

const MOTION_ELEMENTS = {
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  h4: motion.h4,
  p: motion.p,
  span: motion.span,
  div: motion.div,
} as const;

function normalizeLine(
  line: string | readonly TaglineSegment[] | SplitTextLine
): SplitTextLine {
  if (typeof line === "string") return { segments: [{ text: line }] };
  if (Array.isArray(line)) return { segments: line };
  return line as SplitTextLine;
}

/**
 * Splits headlines and section titles into masked lines or word-grouped characters
 * and animates them upward with staggered timing and custom cubic-bezier easing.
 */
export function SplitTextReveal({
  lines,
  as = "h2",
  mode = "lines",
  trigger = "inView",
  delay = 0,
  stagger,
  duration = 1.05,
  ease = EDITORIAL_EASE,
  viewportAmount = 0.08,
  className = "",
}: SplitTextRevealProps) {
  const MotionTag = MOTION_ELEMENTS[as];
  const normalizedLines = lines.map(normalizeLine);
  const fullText = normalizedLines
    .map((line) => line.segments.map((seg) => seg.text).join(""))
    .join(" ");

  const resolvedStagger = stagger ?? (mode === "chars" ? 0.02 : 0.085);

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: delay,
        staggerChildren: resolvedStagger,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: "112%", opacity: 0 },
    visible: {
      y: "0%",
      opacity: 1,
      transition: { duration, ease },
    },
  };

  const triggerProps =
    trigger === "mount"
      ? { initial: "hidden", animate: "visible" }
      : {
          initial: "hidden",
          whileInView: "visible",
          viewport: { once: true, amount: viewportAmount },
        };

  return (
    <MotionTag variants={containerVariants} {...triggerProps} className={className}>
      <span className="sr-only">{fullText}</span>
      <span aria-hidden="true" className={as === "span" ? "inline-block" : "block"}>
        {normalizedLines.map((line, lineIdx) => {
          if (mode === "lines") {
            return (
              <span
                key={`line-${lineIdx}`}
                className={`block overflow-hidden py-[0.04em] -my-[0.04em] ${line.className ?? ""}`}
              >
                <motion.span variants={itemVariants} className="block will-change-transform">
                  {line.segments.map((seg, segIdx) => (
                    <span
                      key={`seg-${segIdx}`}
                      className={seg.accent ? "text-[#D4FF3F]" : undefined}
                    >
                      {seg.text}
                    </span>
                  ))}
                </motion.span>
              </span>
            );
          }

          return (
            <span
              key={`line-${lineIdx}`}
              className={`block overflow-hidden py-[0.04em] -my-[0.04em] ${line.className ?? ""}`}
            >
              {line.segments.map((seg, segIdx) => {
                const tokens = seg.text.split(/(\s+)/);
                return (
                  <span
                    key={`seg-${segIdx}`}
                    className={seg.accent ? "text-[#D4FF3F]" : undefined}
                  >
                    {tokens.map((token, tokenIdx) => {
                      if (!token) return null;
                      if (/^\s+$/.test(token)) {
                        return <Fragment key={`ws-${tokenIdx}`}>{token}</Fragment>;
                      }
                      return (
                        <span key={`word-${tokenIdx}`} className="inline-block whitespace-nowrap">
                          {Array.from(token).map((char, charIdx) => (
                            <motion.span
                              key={`ch-${charIdx}`}
                              variants={itemVariants}
                              className="inline-block will-change-transform"
                            >
                              {char}
                            </motion.span>
                          ))}
                        </span>
                      );
                    })}
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
    </MotionTag>
  );
}

export interface RollingLinkProps {
  label: string;
  suffix?: ReactNode;
  href?: string;
  external?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement | HTMLButtonElement>;
  type?: "button" | "submit" | "reset";
  className?: string;
  hoverClassName?: string;
  duration?: number;
  ease?: readonly [number, number, number, number];
  multiline?: boolean;
  ariaLabel?: string;
}

/**
 * Dual-layer rolling label where a duplicate label rolls smoothly upward on hover or focus.
 */
export function RollingLink({
  label,
  suffix,
  href,
  external = false,
  onClick,
  type = "button",
  className = "",
  hoverClassName = "text-[#D4FF3F]",
  duration = 0.5,
  ease = EDITORIAL_EASE,
  multiline = false,
  ariaLabel,
}: RollingLinkProps) {
  const [isActive, setIsActive] = useState(false);

  const transition = { duration, ease };
  const activeState = isActive ? "hovered" : "rest";
  const wrapClass = multiline ? "whitespace-pre-line text-center" : "whitespace-nowrap";

  const rollTrack = (
    <span className="relative inline-flex overflow-hidden leading-[inherit]">
      <motion.span
        variants={{
          rest: { y: "0%" },
          hovered: { y: "-100%" },
        }}
        initial="rest"
        animate={activeState}
        transition={transition}
        className={`inline-flex items-center justify-center gap-1.5 ${wrapClass} will-change-transform`}
      >
        <span>{label}</span>
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </motion.span>

      <motion.span
        aria-hidden="true"
        variants={{
          rest: { y: "0%" },
          hovered: { y: "-100%" },
        }}
        initial="rest"
        animate={activeState}
        transition={transition}
        className={`absolute inset-x-0 top-full inline-flex items-center justify-center gap-1.5 ${wrapClass} will-change-transform ${hoverClassName}`}
      >
        <span>{label}</span>
        {suffix && <span>{suffix}</span>}
      </motion.span>
    </span>
  );

  const handlers = {
    onMouseEnter: () => setIsActive(true),
    onMouseLeave: () => setIsActive(false),
    onFocus: () => setIsActive(true),
    onBlur: () => setIsActive(false),
  };

  if (!href) {
    return (
      <button
        type={type}
        onClick={onClick}
        aria-label={ariaLabel}
        {...handlers}
        className={`inline-flex cursor-pointer items-center ${className}`}
      >
        {rollTrack}
      </button>
    );
  }

  if (external || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={onClick}
        aria-label={ariaLabel}
        {...handlers}
        className={`inline-flex items-center ${className}`}
      >
        {rollTrack}
      </a>
    );
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={ariaLabel}
      {...handlers}
      className={`inline-flex items-center ${className}`}
    >
      {rollTrack}
    </Link>
  );
}

export interface HairlineRuleProps {
  className?: string;
  delay?: number;
  trigger?: "mount" | "inView";
}

/**
 * Scroll-triggered 1px hairline border draw-in (scaleX 0 -> 1 from left origin).
 */
export function HairlineRule({
  className = "",
  delay = 0,
  trigger = "inView",
}: HairlineRuleProps) {
  const triggerProps =
    trigger === "mount"
      ? { initial: { scaleX: 0 }, animate: { scaleX: 1 } }
      : {
          initial: { scaleX: 0 },
          whileInView: { scaleX: 1 },
          viewport: { once: true, amount: 0.1 },
        };

  return (
    <motion.div
      aria-hidden="true"
      {...triggerProps}
      transition={{ duration: 0.95, delay, ease: EDITORIAL_EASE }}
      style={{ transformOrigin: "left center" }}
      className={`h-px w-full bg-[var(--hairline)] will-change-transform ${className}`}
    />
  );
}

export interface WordRevealProps {
  words: readonly AboutWord[];
  className?: string;
}

/**
 * Word-by-word editorial statement reveal (#626268 -> #ECEAE4 / #D4FF3F).
 */
export function WordReveal({ words, className = "" }: WordRevealProps) {
  return (
    <motion.p
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      className={className}
    >
      {words.map((word, idx) => (
        <motion.span
          key={`${word.text}-${idx}`}
          variants={{
            hidden: { color: "#626268" },
            visible: {
              color: word.accent ? "#D4FF3F" : "#ECEAE4",
              transition: {
                duration: 0.32,
                delay: Math.min(idx * 0.025, 0.55),
                ease: EDITORIAL_EASE,
              },
            },
          }}
          className="mr-[0.28em] inline-block"
        >
          {word.text}
        </motion.span>
      ))}
    </motion.p>
  );
}
