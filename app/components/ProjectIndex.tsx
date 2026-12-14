"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { ProjectItem } from "@/src/data/portfolioData";
import { HairlineRule, SplitTextReveal } from "./KineticText";

export interface ProjectIndexProps {
  kickerNum: string;
  kickerLabel: string;
  headingLines: readonly string[];
  projects: readonly ProjectItem[];
}

/**
 * Full-width Selected Work index with outlined numerals, #D4FF3F bottom-up
 * flood hover, scroll-drawn 1px hairline dividers, floating preview media cards,
 * and CustomCursor "Read" trigger.
 */
export function ProjectIndex({
  kickerNum,
  kickerLabel,
  headingLines,
  projects,
}: ProjectIndexProps) {
  const [activeIndex, setActiveIndex] = useState(projects[0]?.id ?? "01");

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

      <div>
        {projects.map((project, idx) => {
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
