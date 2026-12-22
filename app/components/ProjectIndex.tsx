"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { ProjectItem } from "@/src/data/portfolioData";
import { EDITORIAL_EASE, HairlineRule, SplitTextReveal } from "./KineticText";

export interface ProjectIndexProps {
  kickerNum: string;
  kickerLabel: string;
  headingLines: readonly string[];
  projects: readonly ProjectItem[];
}

/**
 * Full-width Selected Work index featuring a lead smoked-glass showcase card
 * plus outlined numerals, #D4FF3F bottom-up flood hover rows, scroll-drawn
 * 1px hairline dividers, and CustomCursor "Read" trigger.
 */
export function ProjectIndex({
  kickerNum,
  kickerLabel,
  headingLines,
  projects,
}: ProjectIndexProps) {
  const [activeIndex, setActiveIndex] = useState(projects[0]?.id ?? "01");
  const featuredProjects = projects.filter((p) => p.featured);
  const listedProjects = projects.filter((p) => !p.featured);

  return (
    <section
      id="work"
      className="pad-x pt-[clamp(120px,14vw,220px)] pb-[clamp(80px,10vw,140px)]"
    >
      <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
            <SplitTextReveal
              as="span"
              mode="lines"
              trigger="inView"
              duration={0.85}
              className="text-[15px] text-[#8B8B90]"
              lines={[kickerLabel]}
            />
            <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
              {kickerNum}
            </span>
          </div>

          <SplitTextReveal
            as="h2"
            mode="chars"
            trigger="inView"
            stagger={0.018}
            duration={1.05}
            className="font-display text-[clamp(64px,11vw,184px)] font-black leading-[0.84] tracking-[-0.005em] uppercase text-[#ECEAE4]"
            lines={headingLines}
          />
        </div>

        <div className="font-display text-[28px] font-extrabold leading-[1.5] text-[#8B8B90]">
          <b className="font-extrabold text-[#D4FF3F]">{activeIndex}</b> /{" "}
          {String(projects.length).padStart(2, "0")}
        </div>
      </div>

      {/* Lead / Featured Liquid-Glass Showcase Card */}
      {featuredProjects.length > 0 && (
        <div className="mb-12 flex flex-col gap-6">
          {featuredProjects.map((project) => {
            const isExternal = project.href.startsWith("http");
            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.8, ease: EDITORIAL_EASE }}
                className="will-change-[transform,opacity]"
              >
                <a
                  href={project.href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  data-testid="featured-project-card"
                  data-cursor="read"
                  data-cursor-label="Read"
                  onMouseEnter={() => setActiveIndex(project.id)}
                  onFocus={() => setActiveIndex(project.id)}
                  className="group relative block overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[#141416]/85 backdrop-blur-md transition-[transform,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#D4FF3F]/50 focus-visible:-translate-y-0.5 focus-visible:border-[#D4FF3F]/50"
                >
                  {/* Subtle top hairline shimmer */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D4FF3F]/45 to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100"
                  />

                  <div className="grid grid-cols-1 gap-8 p-6 md:p-8 lg:grid-cols-[1.2fr_0.95fr] lg:items-center lg:gap-10">
                    {/* Left: Metadata, Title, Summary, KPI Metrics & Stack Tags */}
                    <div className="flex flex-col">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#D4FF3F]/35 bg-[#D4FF3F]/10 px-3 py-1 font-mono text-[11px] font-medium tracking-[0.08em] uppercase text-[#D4FF3F]">
                          <span className="h-[6px] w-[6px] rounded-full bg-[#D4FF3F]" aria-hidden="true" />
                          Featured · {project.id}
                        </span>
                        <span className="rounded-full border border-[var(--hairline)] bg-[#1F1F22]/85 px-3 py-1 font-mono text-[11px] tracking-[0.03em] text-[#ECEAE4]">
                          {project.category}
                        </span>
                        <span className="ml-auto font-mono text-[12px] text-[#8B8B90]">
                          {project.year}
                        </span>
                      </div>

                      <h3 className="mt-5 font-display text-[clamp(34px,4vw,58px)] font-black leading-[0.88] tracking-[-0.005em] uppercase text-[#ECEAE4] transition-colors duration-300 group-hover:text-[#D4FF3F]">
                        {project.title}
                      </h3>

                      <p className="mt-3.5 max-w-2xl text-[15px] leading-[1.55] text-[#8B8B90] md:text-[16px]">
                        {project.summary}
                      </p>

                      {project.metrics && project.metrics.length > 0 && (
                        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          {project.metrics.map((metric) => (
                            <div
                              key={metric.value}
                              className="rounded-xl border border-[#D4FF3F]/22 bg-[#09090A]/80 px-3.5 py-2.5 backdrop-blur-sm transition-colors duration-300 group-hover:border-[#D4FF3F]/40"
                            >
                              <div className="font-mono text-[13px] font-medium tracking-[0.02em] text-[#D4FF3F]">
                                {metric.value}
                              </div>
                              {metric.detail && (
                                <div className="mt-0.5 text-[12px] leading-[1.35] text-[#8B8B90]">
                                  {metric.detail}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-4">
                        <div className="flex flex-wrap gap-2">
                          {project.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-[var(--hairline)] bg-[#1F1F22] px-3 py-1 font-mono text-[12px] text-[#ECEAE4] transition-colors duration-300 group-hover:border-white/25"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-medium tracking-[0.06em] uppercase text-[#ECEAE4] transition-colors duration-300 group-hover:text-[#D4FF3F]">
                          GitHub Repo
                          <ArrowUpRight
                            aria-hidden="true"
                            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          />
                        </span>
                      </div>
                    </div>

                    {/* Right: Animated Preview GIF with Rounded Glass Border & Hover Zoom */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/15 bg-[#09090A] shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
                      <Image
                        src={project.previewImage}
                        alt={`${project.title} preview`}
                        fill
                        unoptimized={project.previewUnoptimized}
                        sizes="(max-width: 1024px) 100vw, 44vw"
                        data-testid="featured-project-media"
                        className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform group-hover:scale-[1.04]"
                      />
                    </div>
                  </div>
                </a>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Remaining Selected Work Rows */}
      <div>
        {listedProjects.map((project, idx) => {
          const isExternal = project.href.startsWith("http");
          return (
            <div key={project.id}>
              <HairlineRule delay={Math.min(idx * 0.04, 0.25)} />
              <a
                href={project.href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                data-cursor="read"
                data-cursor-label="Read"
                onMouseEnter={() => setActiveIndex(project.id)}
                onFocus={() => setActiveIndex(project.id)}
                className="project-row group block"
              >
                <div className="relative z-10 grid grid-cols-1 items-center gap-6 px-2 py-8 md:grid-cols-[120px_1.5fr_1fr_auto] md:px-4 md:py-10">
                  {/* Outlined Index */}
                  <div className="index-stroke font-display text-[64px] font-black leading-[0.75] md:text-[96px]">
                    {project.id}
                  </div>

                  {/* Title, Subtitle & Summary */}
                  <div>
                    <h3 className="row-title font-display text-[clamp(36px,4.5vw,70px)] font-black leading-[0.86] uppercase text-[#ECEAE4] transition-colors duration-300">
                      {project.title}
                    </h3>
                    <p className="row-title mt-2 font-sans text-[18px] leading-[1.25] text-[#ECEAE4]/90 transition-colors duration-300 md:text-[20px]">
                      {project.subtitle}
                    </p>
                    <p className="row-muted mt-2 max-w-xl text-[15px] leading-[1.5] text-[#8B8B90] transition-colors duration-300">
                      {project.summary}
                    </p>
                  </div>

                  {/* Category, Year & Tags */}
                  <div className="flex flex-col gap-3">
                    <div className="row-muted flex items-center gap-3 text-[15px] text-[#8B8B90] transition-colors duration-300">
                      <span>{project.category}</span>
                      <span>•</span>
                      <span className="font-mono text-[13px]">{project.year}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="row-tag rounded-full border border-[var(--hairline)] bg-[#1F1F22] px-3 py-1 text-[13px] text-[#ECEAE4] transition-colors duration-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Floating Media Preview Card on Hover */}
                  <div className="flex items-center justify-end gap-4">
                    <div className="hidden aspect-[16/10] w-48 translate-y-3 scale-95 overflow-hidden border border-[var(--hairline)] bg-[#141416] opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:scale-100 group-focus-visible:opacity-100 lg:block">
                      {project.previewVideo ? (
                        <video
                          src={project.previewVideo}
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Image
                          src={project.previewImage}
                          alt={`${project.title} preview`}
                          width={384}
                          height={240}
                          unoptimized={project.previewUnoptimized}
                          sizes="192px"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="row-title h-6 w-6 text-[#8B8B90] transition-[transform,color] duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                    />
                  </div>
                </div>
              </a>
            </div>
          );
        })}
        <HairlineRule />
      </div>
    </section>
  );
}
