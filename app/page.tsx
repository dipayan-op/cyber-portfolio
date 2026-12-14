"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useLenis } from "lenis/react";
import { Fragment, useEffect, useRef, useState } from "react";
import { portfolioData } from "@/src/data/portfolioData";
import { MagneticPull } from "./components/CustomCursor";
import { HeroAboutSection } from "./components/HeroAboutSection";
import {
  EDITORIAL_EASE,
  HairlineRule,
  RollingLink,
  SplitTextReveal,
} from "./components/KineticText";
import { ProjectIndex } from "./components/ProjectIndex";

export default function Home() {
  const { siteMeta, navItems, hero, about, work, products, process, experience, quotes, brands, contact } =
    portfolioData;

  const [istTime, setIstTime] = useState("00:00:00 IST");
  const [navState, setNavState] = useState<"top" | "band" | "hide">("top");
  const [menuOpen, setMenuOpen] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [quotesPaused, setQuotesPaused] = useState(false);
  const [quotesHovered, setQuotesHovered] = useState(false);
  const [brandsPaused, setBrandsPaused] = useState(false);
  const lastScrollY = useRef(0);
  const lenis = useLenis();

  // Live timezone clock (Asia/Kolkata IST by default from portfolioData.ts)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat("en-GB", {
        timeZone: siteMeta.timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
      setIstTime(`${formatted} ${siteMeta.timezoneCode}`);
    };

    updateClock();
    const clockTimer = setInterval(updateClock, 1000);
    return () => clearInterval(clockTimer);
  }, [siteMeta.timezone, siteMeta.timezoneCode]);

  // Fixed header show/hide scroll band behavior matching leandropuca.it
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      if (y < 40) {
        setNavState("top");
      } else if (y > lastScrollY.current + 6 && y > 140) {
        setNavState("hide");
      } else if (y < lastScrollY.current - 2) {
        setNavState("band");
      }
      lastScrollY.current = y;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body + Lenis scroll when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    if (menuOpen) {
      lenis?.stop();
    } else {
      lenis?.start();
    }
    return () => {
      document.body.style.overflow = "";
      lenis?.start();
    };
  }, [menuOpen, lenis]);

  // Auto-rotate testimonials every 7000ms matching leandropuca.it
  useEffect(() => {
    if (quotesPaused || quotesHovered || quotes.items.length < 2) return;
    const timer = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % quotes.items.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [quotesPaused, quotesHovered, quotes.items.length]);

  const scrollToTop = (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    e.preventDefault();
    if (lenis) {
      lenis.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div id="top" className="min-h-screen bg-[#09090A] text-[#ECEAE4]">
      {/* Skip to content link */}
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:bg-[#D4FF3F] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:text-[#09090A]"
      >
        Skip to content
      </a>

      {/* FIXED EDITORIAL HEADER */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 flex h-[66px] items-center justify-between gap-6 pad-x py-4 will-change-transform transition-[transform,background-color,border-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          navState === "hide" ? "-translate-y-[110px]" : "translate-y-0"
        } ${
          navState === "band"
            ? "border-b border-[var(--hairline)] bg-[#09090A]/95"
            : "bg-transparent mix-blend-difference text-white"
        }`}
      >
        <RollingLink
          href="#top"
          onClick={scrollToTop}
          label={siteMeta.brand}
          className="font-display text-[22px] font-extrabold leading-[34px] tracking-[0.03em] uppercase text-current"
        />

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden md:block">
          <ul className="flex items-center gap-8">
            {navItems.map((item) => (
              <li key={item.href}>
                <RollingLink
                  href={item.href}
                  label={item.label}
                  className="font-sans text-[15px] font-normal text-current"
                />
              </li>
            ))}
          </ul>
        </nav>

        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-drawer"
          className="inline-flex cursor-pointer items-center gap-2.5 font-display text-[20px] font-extrabold tracking-[0.03em] uppercase text-[#ECEAE4] md:hidden"
        >
          <span>{menuOpen ? "CLOSE" : "MENU"}</span>
          <span
            aria-hidden="true"
            className={`h-[9px] w-[9px] bg-[#D4FF3F] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              menuOpen ? "rotate-[225deg]" : "rotate-0"
            }`}
          />
        </button>
      </header>

      {/* FULL-SCREEN MOBILE DRAWER */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
            className="fixed inset-0 z-[48] flex flex-col justify-between bg-[#09090A] pad-x pt-24 pb-10 md:hidden"
          >
            <nav aria-label="Mobile links">
              <ul className="border-t border-[var(--hairline)]">
                {navItems.map((item) => (
                  <li key={item.href} className="border-b border-[var(--hairline)]">
                    <a
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-baseline justify-between py-4"
                    >
                      <span className="font-display text-[clamp(44px,12.4vw,64px)] font-black leading-[0.88] uppercase text-[#ECEAE4]">
                        {item.label}
                      </span>
                      <span className="font-mono text-[13px] text-[#D4FF3F]">{item.num}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="flex flex-col gap-3 border-t border-[var(--hairline)] pt-6">
              <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#8B8B90]">
                {siteMeta.timezoneLabel} {"//"}{" "}
                <span className="tabular-nums text-[#ECEAE4]">{istTime}</span>
              </div>
              <a
                href={`mailto:${siteMeta.email}`}
                className="inline-block w-fit border-b-2 border-[#D4FF3F] pb-0.5 text-[18px] text-[#ECEAE4]"
              >
                {siteMeta.email}
              </a>
              <div className="flex gap-6 pt-1 text-[14px] text-[#8B8B90]">
                {contact.socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#D4FF3F]"
                  >
                    {s.label} ↗
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main id="content">
        {/* 1 & 2. UNIFIED #SEQ STAGE: HERO PORTRAIT -> LENIS SCROLL MORPH -> SCAN -> 3-LAYER SPLIT -> ABOUT */}
        <HeroAboutSection
          srHeading={hero.srHeading}
          dotLines={hero.dotLines}
          taglineLines={hero.taglineLines}
          bioColumnOne={hero.bioColumnOne}
          locationTitle={hero.locationTitle}
          locationSubtitle={hero.locationSubtitle}
          portraitSrc={siteMeta.portraitSrc}
          portraitAlt={siteMeta.portraitAlt}
          kickerNum={about.kickerNum}
          kickerLabel={about.kickerLabel}
          statementWords={about.statementWords}
          phases={about.phases}
          hudLabels={about.hudLabels}
          stats={about.stats}
        />

        {/* 3. SELECTED WORK INDEX */}
        <ProjectIndex
          kickerNum={work.kickerNum}
          kickerLabel={work.kickerLabel}
          headingLines={work.headingLines}
          projects={work.projects}
        />

        {/* 4. PRODUCTS LIST (.plist) */}
        <section
          id="products"
          className="pad-x pt-[clamp(120px,14vw,220px)] pb-[clamp(80px,10vw,140px)]"
        >
          <HairlineRule className="mb-12" />

          <div className="mb-12 flex items-center gap-3">
            <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
            <SplitTextReveal
              as="span"
              mode="lines"
              trigger="inView"
              duration={0.85}
              className="text-[15px] text-[#8B8B90]"
              lines={[products.kickerLabel]}
            />
            <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
              {products.kickerNum}
            </span>
          </div>

          <div className="plist flex flex-wrap items-baseline gap-x-5 gap-y-2 font-display text-[clamp(56px,10.4vw,176px)] font-black leading-[0.88] tracking-[-0.005em] uppercase">
            {products.items.map((item, idx) => (
              <Fragment key={item.name}>
                <a
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="plist-item inline-flex items-start"
                >
                  <span>{item.name}</span>
                  <sup className="ml-1.5 mt-2 font-sans text-[14px] font-normal tracking-normal normal-case md:text-[16px]">
                    {item.domain}
                    {item.tld && <span className="opacity-70">{item.tld}</span>} ↗
                  </sup>
                </a>
                {idx < products.items.length - 1 && (
                  <span aria-hidden="true" className="text-[#3A3A3F]">
                    /
                  </span>
                )}
              </Fragment>
            ))}
          </div>

          <p className="mt-8 max-w-[46ch] text-[17px] leading-[1.5] text-[#8B8B90]">
            {products.note}
          </p>
        </section>

        {/* 5. PROCESS & ASYMMETRIC 8/4 MANIFESTO */}
        <section
          id="process"
          className="pad-x pt-[clamp(120px,14vw,220px)] pb-[clamp(80px,10vw,140px)]"
        >
          <HairlineRule className="mb-12" />

          <div className="mb-12 flex items-center gap-3">
            <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
            <SplitTextReveal
              as="span"
              mode="lines"
              trigger="inView"
              duration={0.85}
              className="text-[15px] text-[#8B8B90]"
              lines={[process.kickerLabel]}
            />
            <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
              {process.kickerNum}
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
            className="grid grid-cols-1 gap-5 md:grid-cols-3"
          >
            {process.steps.map((step) => (
              <div
                key={step.num}
                className="flex min-h-[420px] flex-col border border-[var(--hairline)] bg-[#141416] p-8"
              >
                <div className="font-display text-[80px] font-black leading-[0.8] text-[#D4FF3F] md:text-[96px]">
                  {step.num}
                </div>
                <h3 className="mt-auto mb-4 pt-16 font-display text-[38px] font-extrabold leading-[0.9] uppercase text-[#ECEAE4] md:text-[44px]">
                  {step.title}
                </h3>
                <p className="text-[15px] leading-[1.5] text-[#8B8B90]">{step.description}</p>
                <div className="mt-5 font-mono text-[13px] text-[#ECEAE4]">{step.tag}</div>
              </div>
            ))}
          </motion.div>

          {/* Asymmetric 8/4 Manifesto Row */}
          <div className="mt-28">
            <HairlineRule className="mb-12" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <SplitTextReveal
                as="h3"
                mode="lines"
                trigger="inView"
                stagger={0.09}
                duration={1.1}
                className="font-display text-[clamp(48px,7vw,112px)] font-black leading-[0.88] uppercase text-[#ECEAE4] lg:col-span-8"
                lines={process.manifesto.lines}
              />
              <p className="text-[16px] leading-[1.5] text-[#8B8B90] lg:col-span-4 lg:self-end">
                {process.manifesto.note}
              </p>
            </div>
          </div>
        </section>

        {/* 6. EXPERIENCE TIMELINE (3-COLUMN HAIRLINE GRID) */}
        <section
          id="experience"
          className="pad-x pt-[clamp(120px,14vw,220px)] pb-[clamp(80px,10vw,140px)]"
        >
          <HairlineRule className="mb-12" />

          <div className="mb-12 flex items-center gap-3">
            <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
            <SplitTextReveal
              as="span"
              mode="lines"
              trigger="inView"
              duration={0.85}
              className="text-[15px] text-[#8B8B90]"
              lines={[experience.kickerLabel]}
            />
            <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
              {experience.kickerNum}
            </span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
            className="grid grid-cols-1 gap-x-6 gap-y-14 md:grid-cols-3"
          >
            {experience.items.map((item, idx) => {
              const spanTwo =
                idx === experience.items.length - 1 && experience.items.length % 3 === 2;
              return (
                <div
                  key={`${item.year}-${item.role}-${item.company}`}
                  className={`border-t border-[var(--hairline)] pt-6 ${
                    spanTwo ? "md:col-span-2" : ""
                  }`}
                >
                  <div className="font-display text-[30px] font-extrabold leading-none uppercase text-[#D4FF3F]">
                    {item.year}
                  </div>
                  <h3 className="mt-3 font-sans text-[22px] font-medium leading-[1.2] text-[#ECEAE4]">
                    {item.role}
                  </h3>
                  <div className="mt-1 text-[17px] text-[#ECEAE4]/70">{item.company}</div>
                  <p className="mt-3 text-[15px] leading-[1.5] text-[#8B8B90]">{item.summary}</p>
                </div>
              );
            })}
          </motion.div>
        </section>

        {/* 7. QUOTES & DOUBLE-TRACK BRANDS MARQUEE */}
        <section
          id="words"
          className="pad-x pt-[clamp(120px,14vw,220px)] pb-[clamp(40px,6vw,80px)]"
        >
          <HairlineRule className="mb-12" />

          <div className="mb-12 flex items-center gap-3">
            <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
            <SplitTextReveal
              as="span"
              mode="lines"
              trigger="inView"
              duration={0.85}
              className="text-[15px] text-[#8B8B90]"
              lines={[quotes.kickerLabel]}
            />
            <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
              {quotes.kickerNum}
            </span>
          </div>

          <div
            onMouseEnter={() => setQuotesHovered(true)}
            onMouseLeave={() => setQuotesHovered(false)}
            className="relative min-h-[260px] md:min-h-[320px]"
          >
            <AnimatePresence mode="wait">
              <motion.figure
                key={quoteIndex}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
                className="max-w-5xl"
              >
                <blockquote className="font-sans text-[clamp(26px,3.3vw,48px)] font-normal leading-[1.12] tracking-[-0.02em] text-[#ECEAE4]">
                  “{quotes.items[quoteIndex].quote}”
                </blockquote>
                <figcaption className="mt-8 text-[15px] text-[#8B8B90]">
                  <span className="text-[#ECEAE4]">{quotes.items[quoteIndex].author}</span> —{" "}
                  {quotes.items[quoteIndex].role}
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>

          {/* Quote Controls */}
          <div className="mt-10 flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              {quotes.items.map((item, idx) => (
                <button
                  key={item.author}
                  type="button"
                  aria-label={`Show quote ${idx + 1}`}
                  onClick={() => setQuoteIndex(idx)}
                  className={`h-1 w-12 cursor-pointer transition-colors duration-300 ${
                    quoteIndex === idx ? "bg-[#D4FF3F]" : "bg-[#3A3A3F] hover:bg-[#8B8B90]"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setQuotesPaused((p) => !p)}
              aria-pressed={quotesPaused}
              className="ml-auto inline-flex h-[34px] cursor-pointer items-center gap-2 rounded-full px-4 text-[13px] text-[#8B8B90] shadow-[inset_0_0_0_1.5px_#3A3A3F] transition-[color,box-shadow] duration-300 hover:text-[#ECEAE4] hover:shadow-[inset_0_0_0_1.5px_#D4FF3F]"
            >
              <span>{quotesPaused ? "Play" : "Pause"}</span>
            </button>
          </div>
        </section>

        {/* Brands Infinite Marquee */}
        <div
          role="region"
          aria-label="Brands and products marquee"
          className={`brands-wrap relative mt-[clamp(100px,12vw,180px)] overflow-hidden py-4 ${
            brandsPaused ? "paused" : ""
          }`}
        >
          <div className="brands-track font-display text-[clamp(64px,8vw,112px)] font-black leading-none uppercase">
            {[...brands, ...brands].map((brand, idx) => (
              <span
                key={`${brand}-${idx}`}
                className={idx % 4 === 0 ? "text-[#ECEAE4]" : "brand-stroke"}
              >
                {brand}
              </span>
            ))}
          </div>

          <div className="mt-6 flex justify-end pad-x">
            <button
              type="button"
              onClick={() => setBrandsPaused((p) => !p)}
              aria-pressed={brandsPaused}
              className="inline-flex h-[34px] cursor-pointer items-center gap-2 rounded-full px-4 text-[13px] text-[#8B8B90] shadow-[inset_0_0_0_1.5px_#3A3A3F] transition-[color,box-shadow] duration-300 hover:text-[#ECEAE4] hover:shadow-[inset_0_0_0_1.5px_#D4FF3F]"
            >
              <span>{brandsPaused ? "Play Marquee" : "Pause Marquee"}</span>
            </button>
          </div>
        </div>
      </main>

      {/* 8. BOLD TYPOGRAPHIC FOOTER & MAGNETIC CTA */}
      <footer
        id="contact"
        className="pad-x pt-[clamp(120px,14vw,220px)] pb-8"
      >
        <HairlineRule className="mb-12" />

        <div className="mb-10 flex items-center gap-3">
          <span className="h-[8px] w-[8px] bg-[#D4FF3F]" aria-hidden="true" />
          <SplitTextReveal
            as="span"
            mode="lines"
            trigger="inView"
            duration={0.85}
            className="text-[15px] text-[#8B8B90]"
            lines={[contact.kickerLabel]}
          />
          <span className="font-display text-[22px] font-extrabold tracking-[0.02em] text-[#ECEAE4]">
            {contact.kickerNum}
          </span>
        </div>

        <SplitTextReveal
          as="h2"
          mode="chars"
          trigger="inView"
          stagger={0.02}
          duration={1.05}
          className="font-display text-[clamp(68px,15vw,240px)] font-black leading-[0.84] tracking-[-0.005em] uppercase text-[#ECEAE4]"
          lines={contact.headlineLines}
        />

        {/* Asymmetric 12-Col Contact Row */}
        <HairlineRule className="mt-14" />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.85, ease: EDITORIAL_EASE }}
          className="grid grid-cols-1 items-center gap-6 pt-10 lg:grid-cols-12"
        >
          <p className="text-[16px] leading-[1.5] text-[#8B8B90] lg:col-span-5">
            {contact.leadCopy}
          </p>

          <div className="lg:col-span-5">
            <RollingLink
              href={`mailto:${siteMeta.email}`}
              label={siteMeta.email}
              className="mail-underline font-sans text-[clamp(24px,2.5vw,40px)] leading-[1.5] tracking-[-0.02em] text-[#ECEAE4]"
            />
          </div>

          <div className="lg:col-span-2 lg:justify-self-end">
            <MagneticPull strength={0.35}>
              <RollingLink
                href={siteMeta.ctaHref}
                label={siteMeta.ctaLabel}
                multiline
                hoverClassName="text-[#09090A]"
                className="inline-flex h-[158px] w-[158px] items-center justify-center rounded-full bg-[#D4FF3F] px-4 text-center font-sans text-[16px] font-medium leading-[1.2] text-[#09090A]"
              />
            </MagneticPull>
          </div>
        </motion.div>

        {/* Social Links */}
        <div className="mt-10 flex flex-wrap gap-7 text-[16px] text-[#8B8B90]">
          {contact.socials.map((s) => (
            <RollingLink
              key={s.label}
              href={s.href}
              external
              label={s.label}
              suffix="↗"
              className="text-[16px] text-[#8B8B90]"
            />
          ))}
        </div>

        {/* Bottom Metadata Bar (.foot) */}
        <div className="mt-[clamp(80px,9vw,140px)]">
          <HairlineRule className="mb-8" />
          <div className="flex flex-col items-start justify-between gap-4 text-[14px] leading-[1.5] text-[#8B8B90] sm:flex-row sm:items-center">
            <span>{siteMeta.footerCredit}</span>
            <RollingLink
              href="#top"
              onClick={scrollToTop}
              label="Back to top"
              suffix="↑"
              className="text-[14px] leading-[1.5] text-[#8B8B90]"
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
