"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
  Terminal,
  X,
} from "lucide-react";

const PHRASES = [
  "Securing The Web",
  "Sending Awareness",
  "Stopping Frauds",
  "Protecting Privacy",
  "Maintaining Confidentiality",
  "Ensuring Integrity",
  "Guaranteeing Availability",
  "Secured & Encrypted",
  "Identity Authentication",
  "Access Authorization",
  "Threat Detection Active",
  "Monitoring Attack Surface",
];

const NAV_ITEMS = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "contact", label: "Contact" },
] as const;

const HIGHLIGHT_METRICS = [
  { label: "STATUS", value: "Available", detail: "Open for collaborations", isLive: true },
  { label: "SPECIALTY", value: "OSINT / Pentest", detail: "Offensive security", isLive: false },
  { label: "LOCATION", value: "Kolkata, IN", detail: "IST (UTC+5:30)", isLive: false },
  { label: "CREDENTIALS", value: "3 Verified", detail: "Cisco & IBM (2026)", isLive: false },
] as const;

const SKILLS = [
  {
    num: "[01]",
    role: "SYSTEMS",
    title: "Linux",
    desc: "Advanced Linux operations and security workflows.",
  },
  {
    num: "[02]",
    role: "INTELLIGENCE",
    title: "OSINT",
    desc: "Digital reconnaissance and intelligence gathering.",
  },
  {
    num: "[03]",
    role: "INFRASTRUCTURE",
    title: "Networking",
    desc: "Protocols, routing, packet analysis and TCP/IP.",
  },
  {
    num: "[04]",
    role: "OFFENSIVE",
    title: "Pentesting",
    desc: "Web and network penetration testing methodologies.",
  },
  {
    num: "[05]",
    role: "ASSESSMENT",
    title: "Vulnerability Scanning",
    desc: "Reconnaissance and attack surface analysis.",
  },
  {
    num: "[06]",
    role: "DEFENSE",
    title: "Cybersecurity",
    desc: "Security monitoring and digital defense.",
  },
] as const;

const CERTIFICATIONS = [
  {
    id: "CERT-001",
    title: "Ethical Hacker",
    issuer: "Cisco Networking Academy",
    year: "2026",
  },
  {
    id: "CERT-002",
    title: "Cybersecurity Basics",
    issuer: "IBM",
    year: "2026",
  },
  {
    id: "CERT-003",
    title: "Networking Basics",
    issuer: "Cisco Networking Academy",
    year: "2026",
  },
] as const;

const JOURNEY_TIMELINE = [
  {
    id: "milestone-2026",
    year: "2026",
    tag: "CREDENTIALS",
    title: "Ethical Hacker & Networking Foundations",
    org: "Cisco Networking Academy & IBM",
    summary: "Completed Ethical Hacker, Networking Basics, and Cybersecurity Basics certifications.",
    details:
      "Validated core offensive security methodologies, TCP/IP packet fundamentals, and foundational threat defense concepts across Cisco Networking Academy and IBM.",
  },
  {
    id: "milestone-labs",
    year: "LABS",
    tag: "ENG-001 / ENG-002",
    title: "Attack Surface & Vulnerability Research",
    org: "GitHub Security Engagements",
    summary:
      "Published Nmap attack surface mapping and Metasploitable penetration testing workflows.",
    details:
      "Documented reproducible port discovery, service enumeration, and controlled exploitation assessments in public GitHub repositories.",
  },
  {
    id: "milestone-now",
    year: "NOW",
    tag: "ACTIVE",
    title: "Cyber Security Specialist",
    org: "Kolkata, IN • OSINT & Pentesting",
    summary:
      "Focused on offensive security, reconnaissance, vulnerability assessment, and digital intelligence.",
    details:
      "Available for cybersecurity collaborations, penetration testing, OSINT research, and vulnerability analysis.",
  },
] as const;

const PROJECTS = [
  {
    id: "ENG-001",
    badge: "Nmap Analysis",
    title: "Attack Surface Analysis",
    description:
      "Reconnaissance and vulnerability analysis project using Nmap for port discovery, service enumeration, and attack surface mapping.",
    href: "https://github.com/dipayan-op/nmap-attack-surface-analysis",
    image: "/github-bg.jpg",
    imageAlt: "Nmap Analysis",
    tags: ["Nmap", "Recon", "Security"],
    stages: ["Port Discovery", "Service Enumeration", "Surface Mapping"],
    barFillClass: "w-[88%]",
  },
  {
    id: "ENG-002",
    badge: "Metasploitable",
    title: "Vulnerability Assessment",
    description:
      "Penetration testing workflow and vulnerability assessment performed on Metasploitable environments.",
    href: "https://github.com/dipayan-op/metasploitable-attack-surface-analysis",
    image: "/github-bg.jpg",
    imageAlt: "Metasploitable",
    tags: ["Pentest", "Exploitation", "Security"],
    stages: ["Target Audit", "Vulnerability Scan", "Exploitation"],
    barFillClass: "w-[94%]",
  },
] as const;

type ProjectItem = (typeof PROJECTS)[number];
type FilterCategory = "All" | "Recon" | "Pentest" | "Security";

export default function Home() {
  const [utc, setUtc] = useState("00:00:00 IST");
  const [typedText, setTypedText] = useState(PHRASES[0]);
  const [activeSection, setActiveSection] = useState<string>("about");
  const [aboutTab, setAboutTab] = useState<"overview" | "timeline">("overview");
  const [expandedMilestone, setExpandedMilestone] = useState<string>(JOURNEY_TIMELINE[0].id);
  const [projectFilter, setProjectFilter] = useState<FilterCategory>("All");
  const [quickViewProject, setQuickViewProject] = useState<ProjectItem | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [formStatus, setFormStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  const sheenRafRef = useRef<number | null>(null);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (sheenRafRef.current !== null) {
      cancelAnimationFrame(sheenRafRef.current);
    }

    sheenRafRef.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${x}px`);
      el.style.setProperty("--my", `${y}px`);
    });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText("dipayangta8900@gmail.com");
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus("sending");

    // Simulate API call - replace with your actual endpoint
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // For now, just log and show success (replace with real submission)
    console.log("Form submitted:", formData);

    setFormStatus("success");
    setFormData({ name: "", email: "", message: "" });

    setTimeout(() => setFormStatus("idle"), 3000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  useEffect(() => {
    // IST CLOCK
    const updateClock = () => {
      const now = new Date();
      const ist = new Date(
        now.toLocaleString("en-US", {
          timeZone: "Asia/Kolkata",
        })
      );

      const h = String(ist.getHours()).padStart(2, "0");
      const m = String(ist.getMinutes()).padStart(2, "0");
      const s = String(ist.getSeconds()).padStart(2, "0");

      setUtc(`${h}:${m}:${s} IST`);
    };

    updateClock();
    const clockInterval = setInterval(updateClock, 1000);

    // TYPEWRITER (respects prefers-reduced-motion)
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let typeTimer: ReturnType<typeof setTimeout> | undefined;

    if (!prefersReducedMotion) {
      let phraseIndex = 0;
      let charIndex = 0;
      let isDeleting = false;

      const typeEffect = () => {
        const current = PHRASES[phraseIndex];

        if (!isDeleting) {
          setTypedText(current.substring(0, charIndex + 1));
          charIndex++;

          if (charIndex === current.length) {
            isDeleting = true;
            typeTimer = setTimeout(typeEffect, 1400);
            return;
          }
        } else {
          setTypedText(current.substring(0, charIndex - 1));
          charIndex--;

          if (charIndex === 0) {
            isDeleting = false;
            phraseIndex = (phraseIndex + 1) % PHRASES.length;
          }
        }

        typeTimer = setTimeout(typeEffect, isDeleting ? 45 : 90);
      };

      typeEffect();
    }

    // INTERSECTION OBSERVER: SCROLL REVEAL + ACTIVE NAV SECTION
    const revealElements = document.querySelectorAll(".reveal");
    let revealObserver: IntersectionObserver | undefined;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      revealElements.forEach((el) => el.classList.add("reveal-visible"));
    } else {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("reveal-visible");
              revealObserver?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );

      revealElements.forEach((el) => revealObserver?.observe(el));
    }

    const sectionElements = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      Boolean
    ) as HTMLElement[];

    const navObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  setActiveSection(entry.target.id);
                }
              });
            },
            { rootMargin: "-35% 0px -50% 0px" }
          )
        : undefined;

    sectionElements.forEach((sec) => navObserver?.observe(sec));

    return () => {
      clearInterval(clockInterval);
      if (typeTimer) clearTimeout(typeTimer);
      if (sheenRafRef.current !== null) cancelAnimationFrame(sheenRafRef.current);
      revealObserver?.disconnect();
      navObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!quickViewProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickViewProject(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickViewProject]);

  const filteredProjects =
    projectFilter === "All"
      ? PROJECTS
      : PROJECTS.filter((p) => (p.tags as readonly string[]).includes(projectFilter));

  return (
    <main className="relative min-h-screen bg-[#03050A] text-white overflow-x-hidden">
      {/* PITCH-BLACK CANVAS WITH DIAGONAL COBALT (#1E5BFF) & CYAN (#5CE1FF) LIGHT BEAMS */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {/* Pure CSS Diagonal Optical Beams */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_50%_at_78%_14%,rgba(30,91,255,0.22),transparent_60%),radial-gradient(ellipse_60%_45%_at_18%_75%,rgba(92,225,255,0.12),transparent_60%),linear-gradient(125deg,transparent_18%,rgba(30,91,255,0.14)_34%,rgba(92,225,255,0.08)_41%,transparent_54%),linear-gradient(125deg,transparent_58%,rgba(30,91,255,0.10)_68%,transparent_78%)]" />

        {/* Lightweight Static SVG Diagonal Light Ribbons */}
        <svg
          className="h-full w-full opacity-55"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="beam-cobalt" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E5BFF" stopOpacity="0" />
              <stop offset="45%" stopColor="#1E5BFF" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#5CE1FF" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#5CE1FF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="beam-cyan" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#5CE1FF" stopOpacity="0" />
              <stop offset="50%" stopColor="#5CE1FF" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#1E5BFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="180,0 420,0 1240,900 1000,900" fill="url(#beam-cobalt)" />
          <polygon points="740,0 860,0 1440,620 1440,760" fill="url(#beam-cyan)" />
          <line x1="180" y1="0" x2="1000" y2="900" stroke="#5CE1FF" strokeOpacity="0.18" strokeWidth="1" />
          <line x1="740" y1="0" x2="1440" y2="760" stroke="#1E5BFF" strokeOpacity="0.22" strokeWidth="1" />
        </svg>
      </div>

      {/* FLOATING SMOKED-GLASS TOP PILL NAVBAR */}
      <header className="fixed top-4 left-0 right-0 z-50 px-4">
        <nav
          aria-label="Primary navigation"
          className="liquid-glass-nav mx-auto flex h-13 max-w-5xl items-center justify-between rounded-full px-4 md:px-6"
        >
          <a
            href="#"
            className="group flex items-center gap-2 font-mono text-xs font-medium tracking-wider text-white sm:text-sm"
          >
            <span className="text-[#5CE1FF] transition-transform duration-200 group-hover:translate-x-0.5">
              &gt;_
            </span>
            <span>DIPAYAN.SEC</span>
          </a>

          <div className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-[background-color,color] duration-200 ${
                    isActive
                      ? "bg-[#2D6BFF] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
                      : "text-[#8A96B0] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          <div className="liquid-glass-pill flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] text-white">
            <span className="h-2 w-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.85)]" />
            <span className="hidden sm:inline tracking-[0.12em] text-[#22C55E]">ONLINE</span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span className="tabular-nums text-white">{utc}</span>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <section className="relative z-10 flex min-h-[92vh] items-center px-5 pt-28 pb-16 md:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-6xl">
          <div className="grid gap-10 lg:grid-cols-[360px_1fr] lg:items-center lg:gap-14">
            {/* LEFT: IDENTITY SMOKED GLASS WIDGET */}
            <div className="flex justify-center lg:justify-start">
              <div
                onPointerMove={handleCardPointerMove}
                className="liquid-glass liquid-glass-interactive liquid-glass-sheen isolate transform-gpu [backface-visibility:hidden] relative overflow-hidden rounded-[28px] p-3"
              >
                <div className="isolate transform-gpu [backface-visibility:hidden] relative overflow-hidden rounded-[22px] bg-[#040711]">
                  <Image
                    src="/profile.jpg"
                    alt="Dipayan Ghosh"
                    width={800}
                    height={1000}
                    quality={95}
                    preload
                    sizes="(max-width: 768px) 90vw, 420px"
                    className="h-[340px] w-[250px] object-cover object-top grayscale sm:h-[400px] sm:w-[290px] md:h-[440px] md:w-[320px]"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#03050A] via-[#03050A]/40 to-transparent"
                  />

                  <div className="absolute bottom-3 left-3 right-3 rounded-[18px] border border-white/15 bg-[#080C18]/88 px-4 py-3.5">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#5CE1FF]">
                      <span>Identity</span>
                      <span className="text-[#8A96B0]">ID // 0709</span>
                    </div>

                    <div className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
                      Dipayan Ghosh
                    </div>

                    <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A96B0]">
                      Cyber Security • OSINT • Pentesting
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: HERO CONTENT + TELEMETRY */}
            <div className="text-center lg:text-left">
              <div className="liquid-glass-pill mb-6 inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#5CE1FF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                <span>SYSTEM // CYBER SECURITY SPECIALIST</span>
              </div>

              <h1 className="font-display text-4xl font-extrabold uppercase leading-[0.94] text-white sm:text-5xl md:text-6xl lg:text-[4.75rem] xl:text-[5.5rem]">
                <span className="block">BREACHING</span>
                <span className="block bg-gradient-to-r from-[#5CE1FF] via-[#2D6BFF] to-[#1E5BFF] bg-clip-text text-transparent">
                  THE NOISE,
                </span>
                <span className="block">REVEALING</span>
                <span className="block bg-gradient-to-r from-[#5CE1FF] via-[#2D6BFF] to-[#1E5BFF] bg-clip-text text-transparent">
                  THE DATA.
                </span>
              </h1>

              <div className="mt-7 flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[#5CE1FF] sm:text-sm lg:justify-start">
                <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>&gt; ./MISSION.SH</span>
              </div>

              <p className="mx-auto mt-2.5 min-h-[38px] max-w-2xl font-mono text-base leading-8 text-white/90 sm:text-lg md:text-2xl md:leading-10 lg:mx-0">
                {typedText}
                <span aria-hidden="true" className="ml-0.5 inline-block animate-pulse text-[#5CE1FF]">
                  |
                </span>
              </p>

              {/* Tactile Cobalt & Smoked Glass CTAs + One-Click Copy Email */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
                <a
                  href="#contact"
                  className="liquid-glass-interactive group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#2D6BFF] px-7 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_28px_-10px_rgba(45,107,255,0.85)]"
                >
                  <span>INITIATE CONTACT</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>

                <a
                  href="#projects"
                  className="liquid-glass-pill liquid-glass-interactive group inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-white"
                >
                  <span>VIEW PROJECTS</span>
                  <ArrowUpRight className="h-4 w-4 text-[#8A96B0] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="liquid-glass-pill liquid-glass-interactive inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3.5 font-mono text-xs uppercase tracking-[0.14em] text-white"
                  aria-label="Copy email address"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                      <span className="text-[#22C55E]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#5CE1FF]" aria-hidden="true" />
                      <span>Copy Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* HERO STATUS & TELEMETRY WIDGET STRIP */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHT_METRICS.map((item) => (
              <div
                key={item.label}
                onPointerMove={handleCardPointerMove}
                className="liquid-glass liquid-glass-interactive liquid-glass-sheen rounded-[26px] px-5 py-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
                    {item.label}
                  </span>
                  {item.isLive && (
                    <span className="h-2 w-2 rounded-full bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.85)]" />
                  )}
                </div>
                <div
                  className={`mt-1.5 font-display text-lg font-bold ${
                    item.isLive ? "text-[#22C55E]" : "text-white"
                  }`}
                >
                  {item.value}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#8A96B0]">{item.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ABOUT & INTERACTIVE SEGMENTED JOURNEY */}
      <section id="about" className="relative z-10 mx-auto max-w-6xl px-6 py-20 md:px-12">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
              // ABOUT
            </div>
            <h2 className="font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
              PROFILE &amp; JOURNEY
            </h2>
          </div>

          {/* Segmented Control */}
          <div
            role="tablist"
            aria-label="About view mode"
            className="liquid-glass-nav inline-flex w-fit rounded-full p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={aboutTab === "overview"}
              onClick={() => setAboutTab("overview")}
              className={`cursor-pointer rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-[background-color,color] duration-200 ${
                aboutTab === "overview"
                  ? "bg-[#2D6BFF] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                  : "text-[#8A96B0] hover:text-white"
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={aboutTab === "timeline"}
              onClick={() => setAboutTab("timeline")}
              className={`cursor-pointer rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-[background-color,color] duration-200 ${
                aboutTab === "timeline"
                  ? "bg-[#2D6BFF] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                  : "text-[#8A96B0] hover:text-white"
              }`}
            >
              Timeline
            </button>
          </div>
        </div>

        {aboutTab === "overview" ? (
          <div
            onPointerMove={handleCardPointerMove}
            className="liquid-glass liquid-glass-sheen rounded-[28px] p-8 md:p-10"
          >
            <p className="max-w-3xl font-sans text-base leading-8 text-white/90 md:text-lg md:leading-9">
              Cybersecurity specialist focused on offensive security, reconnaissance,
              vulnerability assessment, and digital intelligence. I analyze attack
              surfaces, identify weaknesses, and build security awareness through
              OSINT and penetration testing workflows.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-6">
              {[
                "Offensive Security",
                "Reconnaissance",
                "Vulnerability Assessment",
                "Digital Intelligence",
              ].map((focus) => (
                <span
                  key={focus}
                  className="liquid-glass-pill rounded-full px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]"
                >
                  {focus}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {JOURNEY_TIMELINE.map((step) => {
              const isExpanded = expandedMilestone === step.id;
              return (
                <div
                  key={step.id}
                  onPointerMove={handleCardPointerMove}
                  className="liquid-glass liquid-glass-sheen rounded-[26px] p-6"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedMilestone(isExpanded ? "" : step.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full cursor-pointer items-start justify-between gap-4 text-left"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em]">
                        <span className="liquid-glass-pill rounded-full px-2.5 py-0.5 text-[#5CE1FF]">
                          {step.year}
                        </span>
                        <span className="text-[#8A96B0]">{step.tag}</span>
                        <span className="text-white/20">•</span>
                        <span className="inline-flex items-center gap-1 text-[#8A96B0]">
                          <MapPin className="h-3 w-3 text-[#2D6BFF]" aria-hidden="true" />
                          {step.org}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-xl font-bold text-white">
                        {step.title}
                      </h3>
                      <p className="mt-1 font-sans text-sm text-[#8A96B0]">{step.summary}</p>
                    </div>

                    <ChevronDown
                      className={`mt-1 h-5 w-5 shrink-0 text-[#8A96B0] transition-transform duration-200 ${
                        isExpanded ? "rotate-180 text-white" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isExpanded && (
                    <div className="mt-4 border-t border-white/10 pt-4 font-sans text-sm leading-7 text-white/85">
                      {step.details}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SKILLS WIDGET GRID */}
      <section id="skills" className="relative z-10 mx-auto max-w-6xl px-6 py-20 md:px-12">
        <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
          // SKILLS
        </div>
        <h2 className="mb-10 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
          CAPABILITIES
        </h2>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {SKILLS.map((skill) => (
            <div
              key={skill.num}
              onPointerMove={handleCardPointerMove}
              className="liquid-glass liquid-glass-interactive liquid-glass-sheen rounded-[26px] p-7"
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="font-mono text-base font-medium text-[#5CE1FF]">{skill.num}</span>
                <span className="liquid-glass-pill rounded-full px-3 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
                  {skill.role}
                </span>
              </div>

              <h3 className="mb-2 font-display text-xl font-bold text-white">{skill.title}</h3>
              <p className="font-sans text-sm leading-7 text-[#8A96B0]">{skill.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CERTIFICATIONS WIDGET GRID */}
      <section id="licenses" className="reveal relative z-10 mx-auto max-w-6xl px-6 py-20 md:px-12">
        <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
          // CERTIFICATIONS
        </div>
        <h2 className="mb-10 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
          LICENSES &amp; CERTIFICATIONS
        </h2>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {CERTIFICATIONS.map((cert) => (
            <div
              key={cert.id}
              onPointerMove={handleCardPointerMove}
              className="liquid-glass liquid-glass-interactive liquid-glass-sheen flex flex-col justify-between rounded-[26px] p-7"
            >
              <div>
                <div className="mb-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[#5CE1FF]">
                  <span>{cert.id}</span>
                  <ShieldCheck className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                </div>

                <h3 className="font-display text-2xl font-bold text-white">{cert.title}</h3>
                <p className="mt-2 font-sans text-sm leading-7 text-[#8A96B0]">{cert.issuer}</p>
              </div>

              <div className="mt-6 border-t border-white/10 pt-4">
                <span className="liquid-glass-pill inline-block rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
                  Issued {cert.year}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FILTERABLE PROJECT WIDGET GRID + QUICK-VIEW MODAL */}
      <section id="projects" className="relative z-10 mx-auto max-w-6xl px-6 py-20 md:px-12">
        <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
              // ENGAGEMENTS
            </div>
            <h2 className="font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
              PROJECTS
            </h2>
          </div>

          <div className="liquid-glass-nav inline-flex flex-wrap gap-1 rounded-full p-1">
            {(["All", "Recon", "Pentest", "Security"] as const).map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setProjectFilter(category)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-[background-color,color] duration-200 ${
                  projectFilter === category
                    ? "bg-[#2D6BFF] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
                    : "text-[#8A96B0] hover:text-white"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              onPointerMove={handleCardPointerMove}
              className="liquid-glass liquid-glass-interactive liquid-glass-sheen group flex flex-col overflow-hidden rounded-[28px]"
            >
              <div className="relative overflow-hidden bg-[#040711]">
                <img
                  src={project.image}
                  alt={project.imageAlt}
                  className="h-[230px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080C18] via-black/30 to-transparent"
                />
                <div className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-[#080C18]/85 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#5CE1FF]">
                  {project.badge}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-7">
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
                      {project.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuickViewProject(project)}
                      className="liquid-glass-pill cursor-pointer rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-white transition-opacity duration-200 hover:opacity-90"
                    >
                      Quick View
                    </button>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-white md:text-3xl">
                    {project.title}
                  </h3>

                  <p className="mt-3 font-sans text-sm leading-7 text-[#8A96B0]">
                    {project.description}
                  </p>

                  {/* Workflow Stage Progress Bar in #2D6BFF */}
                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A96B0]">
                      <span>{project.stages.join(" • ")}</span>
                      <span className="text-[#5CE1FF]">ACTIVE</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r from-[#2D6BFF] to-[#5CE1FF] ${project.barFillClass}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
                  <div className="flex flex-wrap gap-2">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="liquid-glass-pill rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs uppercase tracking-[0.14em] text-[#5CE1FF] transition-colors duration-200 hover:text-white"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* QUICK-VIEW GLASS MODAL */}
      {quickViewProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          onClick={() => setQuickViewProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#03050A]/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass w-full max-w-xl overflow-hidden rounded-[28px] p-6 md:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#5CE1FF]">
                  {quickViewProject.id} • {quickViewProject.badge}
                </span>
                <h3 id="quick-view-title" className="mt-1 font-display text-2xl font-bold text-white">
                  {quickViewProject.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setQuickViewProject(null)}
                aria-label="Close quick view"
                className="liquid-glass-pill cursor-pointer rounded-full p-2 text-[#8A96B0] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-white/15">
              <img
                src={quickViewProject.image}
                alt={quickViewProject.imageAlt}
                className="h-48 w-full object-cover"
              />
            </div>

            <p className="mt-5 font-sans text-sm leading-7 text-white/85 md:text-base">
              {quickViewProject.description}
            </p>

            <div className="mt-4">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8A96B0]">
                Workflow: {quickViewProject.stages.join(" → ")}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className={`h-full rounded-full bg-gradient-to-r from-[#2D6BFF] to-[#5CE1FF] ${quickViewProject.barFillClass}`}
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {quickViewProject.tags.map((tag) => (
                <span
                  key={tag}
                  className="liquid-glass-pill rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-7 flex justify-end gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() => setQuickViewProject(null)}
                className="liquid-glass-pill cursor-pointer rounded-full px-5 py-2.5 font-mono text-xs uppercase tracking-[0.14em] text-white"
              >
                Close
              </button>
              <a
                href={quickViewProject.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#2D6BFF] px-6 py-2.5 font-mono text-xs uppercase tracking-[0.14em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
              >
                <span>Open Repository</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* CONTACT */}
      <section id="contact" className="relative z-10 mx-auto max-w-6xl px-6 py-20 md:px-12">
        <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
          // INITIATE
        </div>
        <h2 className="mb-10 font-display text-4xl font-extrabold uppercase text-white md:text-5xl">
          CONTACT
        </h2>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="flex flex-col justify-between gap-6">
            <p className="font-sans text-base leading-8 text-[#8A96B0]">
              Available for cybersecurity collaborations, penetration testing,
              OSINT research, and vulnerability analysis.
            </p>

            <div className="flex flex-col gap-3.5">
              {/* Direct Email + Copy Pill */}
              <div className="liquid-glass flex items-center justify-between gap-2 rounded-[26px] p-2 pl-4">
                <a
                  href="mailto:dipayangta8900@gmail.com"
                  className="flex min-w-0 flex-1 items-center gap-3 font-mono text-xs text-white sm:text-sm"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#5CE1FF]" aria-hidden="true" />
                  <span className="truncate">[M] dipayangta8900@gmail.com</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="liquid-glass-pill liquid-glass-interactive inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white"
                  aria-label="Copy email address to clipboard"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                      <span className="text-[#22C55E]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#5CE1FF]" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <a
                href="https://github.com/dipayan-op"
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass liquid-glass-interactive flex items-center justify-between rounded-[26px] p-4 font-mono text-sm text-white"
              >
                <span className="flex items-center gap-3">
                  <svg
                    className="h-4 w-4 shrink-0 text-[#5CE1FF]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                    <path d="M9 18c-4.51 2-5-2-7-2" />
                  </svg>
                  <span>[G] github.com/dipayan-op</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8A96B0]" aria-hidden="true" />
              </a>

              <a
                href="https://www.linkedin.com/in/dipayan-ghosh-cys0709/"
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass liquid-glass-interactive flex items-center justify-between rounded-[26px] p-4 font-mono text-sm text-white"
              >
                <span className="flex items-center gap-3">
                  <svg
                    className="h-4 w-4 shrink-0 text-[#5CE1FF]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect width="4" height="12" x="2" y="9" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                  <span>[L] LinkedIn Profile</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8A96B0]" aria-hidden="true" />
              </a>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            onPointerMove={handleCardPointerMove}
            className="liquid-glass liquid-glass-sheen flex flex-col gap-4 rounded-[28px] p-6 md:p-8"
          >
            <input
              type="text"
              name="name"
              placeholder="Your name"
              value={formData.name}
              onChange={handleChange}
              className="rounded-2xl border border-white/15 bg-[#03050A]/65 px-4 py-3.5 font-mono text-sm text-white placeholder:text-[#8A96B0] outline-none transition-colors duration-200 focus:border-[#2D6BFF]"
              required
            />

            <input
              type="email"
              name="email"
              placeholder="your@email.com"
              value={formData.email}
              onChange={handleChange}
              className="rounded-2xl border border-white/15 bg-[#03050A]/65 px-4 py-3.5 font-mono text-sm text-white placeholder:text-[#8A96B0] outline-none transition-colors duration-200 focus:border-[#2D6BFF]"
              required
            />

            <textarea
              name="message"
              placeholder="Describe your mission..."
              value={formData.message}
              onChange={handleChange}
              className="min-h-[140px] rounded-2xl border border-white/15 bg-[#03050A]/65 px-4 py-3.5 font-mono text-sm text-white placeholder:text-[#8A96B0] outline-none transition-colors duration-200 focus:border-[#2D6BFF]"
              required
            />

            <button
              type="submit"
              disabled={formStatus === "sending"}
              className="liquid-glass-interactive mt-1 inline-flex w-fit cursor-pointer items-center gap-2.5 rounded-full bg-[#2D6BFF] px-8 py-3.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_10px_24px_-8px_rgba(45,107,255,0.8)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {formStatus === "sending"
                  ? "TRANSMITTING..."
                  : formStatus === "success"
                    ? "TRANSMITTED"
                    : "TRANSMIT"}
              </span>
            </button>

            {formStatus === "success" && (
              <p className="font-mono text-xs text-[#22C55E]">Message sent successfully</p>
            )}
            {formStatus === "error" && (
              <p className="font-mono text-xs text-red-400">Transmission failed. Try again.</p>
            )}
          </form>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 border-t border-white/10 px-6 py-8 text-center md:flex-row md:px-12">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
          &gt;_ DIPAYAN<span className="text-[#5CE1FF]">.SEC</span>{" "}
          <span className="text-white/80">All Rights Reserved</span>
        </p>

        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8A96B0]">
          KOLKATA, IN // <span className="text-[#22C55E]">ONLINE</span>
        </p>
      </footer>
    </main>
  );
}
