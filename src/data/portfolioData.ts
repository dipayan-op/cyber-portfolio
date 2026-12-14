export interface NavItem {
  href: string;
  label: string;
  num: string;
}

export interface TaglineSegment {
  text: string;
  accent?: boolean;
}

export interface AboutWord {
  text: string;
  accent?: boolean;
}

export interface AboutPhase {
  id: string;
  num: string;
  title: string;
  description: string;
  skills: string;
}

export interface StatItem {
  value: string;
  sup?: string;
  label: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  year: string;
  summary: string;
  tags: string[];
  previewImage: string;
  previewVideo?: string;
  href: string;
}

export interface ProductItem {
  name: string;
  domain: string;
  tld?: string;
  href: string;
}

export interface ProcessStep {
  num: string;
  title: string;
  description: string;
  tag: string;
}

export interface ExperienceItem {
  year: string;
  role: string;
  company: string;
  summary: string;
}

export interface QuoteItem {
  quote: string;
  author: string;
  role: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

/**
 * Single source of truth for Dipayan Ghosh's cybersecurity portfolio.
 * Edit only this file to update copy, links, media paths, projects, or timezone.
 */
export const portfolioData = {
  siteMeta: {
    pageTitle: "Dipayan Ghosh — Cyber Security Specialist",
    pageDescription:
      "Cybersecurity portfolio showcasing OSINT, penetration testing, vulnerability assessment, and digital intelligence expertise.",
    brand: "DIPAYAN GHOSH",
    timezone: "Asia/Kolkata",
    timezoneLabel: "KOLKATA, IN",
    timezoneCode: "IST",
    portraitSrc: "/images/profile.png",
    portraitAlt: "Dipayan Ghosh portrait",
    portraitHudTop: "01 / RECON",
    portraitHudSub: "SEC // OSINT",
    email: "dipayanghosh.one@gmail.com",
    ctaLabel: "Initiate\nContact",
    ctaHref: "mailto:dipayanghosh.one@gmail.com",
    footerCredit: "Dipayan Ghosh — Cyber Security & OSINT",
  },

  navItems: [
    { href: "#work", label: "Work", num: "01" },
    { href: "#products", label: "Capabilities", num: "02" },
    { href: "#process", label: "Process", num: "03" },
    { href: "#contact", label: "Contact", num: "04" },
  ] as NavItem[],

  hero: {
    srHeading: "Dipayan Ghosh — Cyber Security Specialist",
    dotLines: ["DIPAYAN", "GHOSH"] as string[],
    taglineLines: [
      [
        { text: "Breaching the " },
        { text: "noise,", accent: true },
      ] as TaglineSegment[],
      [{ text: "revealing the data" }] as TaglineSegment[],
    ],
    bioColumnOne:
      "Cybersecurity specialist focused on offensive security, OSINT reconnaissance, penetration testing, and vulnerability analysis.",
    locationTitle: "Based in Kolkata, India.",
    locationSubtitle: "IST (UTC+5:30) • Available for collaborations.",
  },

  about: {
    kickerNum: "01",
    kickerLabel: "About",
    hudLabels: ["01 / Recon", "02 / Assess", "03 / Defend"] as const,
    statementWords: [
      { text: "Cybersecurity" },
      { text: "specialist" },
      { text: "focused" },
      { text: "on" },
      { text: "offensive", accent: true },
      { text: "security," },
      { text: "reconnaissance," },
      { text: "vulnerability" },
      { text: "assessment," },
      { text: "and" },
      { text: "digital" },
      { text: "intelligence." },
      { text: "I" },
      { text: "analyze" },
      { text: "attack" },
      { text: "surfaces," },
      { text: "identify" },
      { text: "weaknesses," },
      { text: "and" },
      { text: "build" },
      { text: "security" },
      { text: "awareness" },
      { text: "through" },
      { text: "OSINT", accent: true },
      { text: "and" },
      { text: "penetration", accent: true },
      { text: "testing." },
    ] as AboutWord[],
    phases: [
      {
        id: "ph-0",
        num: "01",
        title: "Reconnaissance",
        description:
          "Mapping attack surfaces through open-source intelligence, Nmap port discovery, and service enumeration. Uncovering exposed endpoints, open services, and digital footprints before adversaries can exploit them.",
        skills: "OSINT, Nmap, Attack Surface Mapping, Intelligence",
      },
      {
        id: "ph-1",
        num: "02",
        title: "Assessment",
        description:
          "Structured vulnerability scanning and penetration testing across web and network targets. Validated on Metasploitable environments with reproducible audit trails covering target enumeration, weakness validation, and controlled exploitation.",
        skills: "Pentesting, Metasploitable, Vulnerability Scanning",
      },
      {
        id: "ph-2",
        num: "03",
        title: "Defense",
        description:
          "Hardening Linux operations, TCP/IP routing, and packet-level visibility backed by Cisco Networking Academy and IBM cybersecurity foundations. Translating offensive findings into resilient defensive controls and security awareness.",
        skills: "Linux Operations, TCP/IP Networking, Digital Defense",
      },
    ] as AboutPhase[],
    stats: [
      { value: "03", label: "Verified Cisco & IBM credentials" },
      { value: "02", sup: "+", label: "Public GitHub security engagements" },
      { value: "06", label: "Core security disciplines" },
      { value: "IST", label: "Kolkata, India (UTC+5:30)" },
    ] as StatItem[],
  },

  work: {
    kickerNum: "02",
    kickerLabel: "Selected work",
    headingLines: ["Security labs", "& engagements"] as string[],
    projects: [
      {
        id: "01",
        title: "Attack Surface Analysis",
        category: "Nmap / Reconnaissance",
        subtitle: "Port Discovery, Service Enumeration & Surface Mapping",
        year: "2026",
        summary:
          "Reconnaissance and vulnerability analysis engagement using Nmap for port discovery, service enumeration, and attack surface mapping.",
        tags: ["Nmap", "Recon", "Surface Mapping"],
        previewImage: "/github-bg.jpg",
        href: "https://github.com/dipayan-op/nmap-attack-surface-analysis",
      },
      {
        id: "02",
        title: "Vulnerability Assessment",
        category: "Metasploitable / Pentest",
        subtitle: "Target Audit, Vulnerability Scan & Controlled Exploitation",
        year: "2026",
        summary:
          "Penetration testing workflow and vulnerability assessment performed on Metasploitable target environments with documented findings.",
        tags: ["Pentest", "Exploitation", "Metasploitable"],
        previewImage: "/github-bg.jpg",
        href: "https://github.com/dipayan-op/metasploitable-attack-surface-analysis",
      },
      {
        id: "03",
        title: "OSINT Intelligence",
        category: "Digital Reconnaissance",
        subtitle: "Open-Source Footprinting & Exposure Correlation",
        year: "2026",
        summary:
          "Digital reconnaissance and intelligence gathering workflows designed to trace public footprints and surface perimeter risks.",
        tags: ["OSINT", "Intelligence", "Recon"],
        previewImage: "/github-bg.jpg",
        href: "https://github.com/dipayan-op",
      },
      {
        id: "04",
        title: "Network & Linux Defense",
        category: "Infrastructure / Security",
        subtitle: "Packet Analysis, TCP/IP Routing & Hardened Workflows",
        year: "2026",
        summary:
          "Advanced Linux operations, protocol inspection, and continuous security monitoring grounded in Cisco & IBM fundamentals.",
        tags: ["Linux", "TCP/IP", "Defense"],
        previewImage: "/github-bg.jpg",
        href: "https://github.com/dipayan-op",
      },
    ] as ProjectItem[],
  },

  products: {
    kickerNum: "03",
    kickerLabel: "Capabilities",
    items: [
      { name: "Linux", domain: "systems", tld: ".ops", href: "https://github.com/dipayan-op" },
      { name: "OSINT", domain: "digital", tld: ".intel", href: "https://github.com/dipayan-op" },
      { name: "Networking", domain: "tcp", tld: "/ip", href: "https://github.com/dipayan-op" },
      {
        name: "Pentesting",
        domain: "offensive",
        tld: ".sec",
        href: "https://github.com/dipayan-op/metasploitable-attack-surface-analysis",
      },
      {
        name: "Recon",
        domain: "nmap",
        tld: ".scan",
        href: "https://github.com/dipayan-op/nmap-attack-surface-analysis",
      },
      { name: "Defense", domain: "monitor", tld: ".cia", href: "https://github.com/dipayan-op" },
    ] as ProductItem[],
    note: "Six core disciplines across offensive reconnaissance, vulnerability scanning, Linux security operations, and digital defense.",
  },

  process: {
    kickerNum: "04",
    kickerLabel: "Methodology",
    steps: [
      {
        num: "01",
        title: "Reconnaissance",
        description:
          "Digital footprinting, Nmap port discovery, and service enumeration to map the complete external and internal attack surface.",
        tag: "OSINT • Nmap • Enumeration",
      },
      {
        num: "02",
        title: "Assessment",
        description:
          "Systematic vulnerability scanning and controlled penetration testing on target environments to validate real exploitability.",
        tag: "Pentesting • Audit • Validation",
      },
      {
        num: "03",
        title: "Mitigation",
        description:
          "Hardening Linux workflows, TCP/IP traffic paths, and security awareness to uphold confidentiality, integrity, and availability.",
        tag: "Linux • TCP/IP • CIA Triad",
      },
    ] as ProcessStep[],
    manifesto: {
      lines: [
        [{ text: "Securing the " }, { text: "surface,", accent: true }],
        [{ text: "verifying every node." }],
      ] as TaglineSegment[][],
      note: "Combining offensive security thinking, reproducible GitHub research, and Cisco/IBM networking foundations to surface weaknesses before threats do.",
    },
  },

  experience: {
    kickerNum: "05",
    kickerLabel: "Credentials & Journey",
    items: [
      {
        year: "2026",
        role: "Ethical Hacker",
        company: "Cisco Networking Academy",
        summary:
          "Certified in offensive security methodologies, reconnaissance, and ethical penetration testing workflows.",
      },
      {
        year: "2026",
        role: "Cybersecurity Basics",
        company: "IBM",
        summary:
          "Verified foundational training in threat detection, digital defense, and CIA security principles.",
      },
      {
        year: "2026",
        role: "Networking Basics",
        company: "Cisco Networking Academy",
        summary:
          "Validated protocols, routing, packet analysis, and TCP/IP infrastructure fundamentals.",
      },
      {
        year: "LABS",
        role: "Attack Surface & Vulnerability Research",
        company: "GitHub Security Engagements",
        summary:
          "Published Nmap attack surface mapping and Metasploitable penetration testing workflows.",
      },
      {
        year: "NOW",
        role: "Cyber Security Specialist",
        company: "Kolkata, IN • OSINT & Pentesting",
        summary:
          "Available for cybersecurity collaborations, penetration testing, OSINT research, and vulnerability analysis.",
      },
    ] as ExperienceItem[],
  },

  quotes: {
    kickerNum: "06",
    kickerLabel: "Mission",
    items: [
      {
        quote:
          "Securing the web, stopping frauds, and protecting privacy—maintaining confidentiality, ensuring integrity, and guaranteeing availability.",
        author: "Dipayan Ghosh",
        role: "./MISSION.SH — Cyber Security Specialist",
      },
      {
        quote:
          "I analyze attack surfaces, identify weaknesses, and build security awareness through structured OSINT and penetration testing workflows.",
        author: "Kolkata, IN",
        role: "Offensive Security & Digital Intelligence",
      },
    ] as QuoteItem[],
  },

  brands: [
    "CISCO",
    "IBM",
    "NMAP",
    "OSINT",
    "LINUX",
    "METASPLOITABLE",
    "TCP/IP",
    "PENTESTING",
    "RECON",
    "VULNERABILITY",
    "DEFENSE",
  ] as string[],

  contact: {
    kickerNum: "07",
    kickerLabel: "Contact",
    headlineLines: [
      [{ text: "Let’s secure" }] as TaglineSegment[],
      [
        { text: "your " },
        { text: "surface", accent: true },
      ] as TaglineSegment[],
    ],
    leadCopy:
      "Available for cybersecurity collaborations, penetration testing, OSINT research, and vulnerability analysis.",
    socials: [
      { label: "GitHub", href: "https://github.com/dipayan-op" },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/dipayan-ghosh-cys0709/" },
    ] as SocialLink[],
  },
} as const;
