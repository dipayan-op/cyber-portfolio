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

export interface ProjectMetric {
  value: string;
  detail?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  year: string;
  summary: string;
  tags: string[];
  metrics?: ProjectMetric[];
  featured?: boolean;
  previewImage: string;
  previewUnoptimized?: boolean;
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

export interface ToolItem {
  id: string;
  name: string;
  svgPath?: string;
  iconSrc?: string;
  brandColor: string;
  secondarySvgPath?: string;
  secondaryColor?: string;
  category: string;
  description: string;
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

  tools: {
    kickerNum: "01.5",
    kickerLabel: "Arsenal",
    title: "TOOLS I WORK WITH",
    hudTag: "PARTICLE DISSOLVE // SYSTEM DISPERSION",
    subtitle: "HOVER TO REPEL • GRAVITY-BOUND OFFENSIVE, NETWORK & ENGINEERING STACK",
    items: [
      {
        id: "kali-linux",
        name: "Kali Linux",
        brandColor: "#268BEE",
        category: "OFFENSIVE OS",
        iconSrc: "/images/tools/kali-linux.png",
        description:
          "Debian-based penetration testing distribution preloaded with recon, auditing, and exploitation utilities.",
      },
      {
        id: "nmap",
        name: "Nmap",
        brandColor: "#4682B4",
        category: "RECON",
        description:
          "Network discovery and port scanning to map active hosts, open services, and OS fingerprints.",
        svgPath:
          "M12 5C6.5 5 2 9.1 1 12c1 2.9 5.5 7 11 7s10-4.1 11-7c-1-2.9-5.5-7-11-7zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-6.8a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z",
      },
      {
        id: "burp-suite",
        name: "Burp Suite",
        brandColor: "#FF6633",
        category: "WEB VAPT",
        iconSrc: "/images/tools/burp-suite.png",
        description:
          "Intercepting HTTP/S proxy used to inspect requests, fuzz parameters, and uncover web vulnerabilities.",
      },
      {
        id: "wireshark",
        name: "Wireshark",
        brandColor: "#1679A7",
        category: "NETWORK",
        description:
          "Deep packet analyzer for capturing live traffic, inspecting protocols, and troubleshooting network anomalies.",
        svgPath:
          "M2 18.5h20v2H2v-2zm3.2-1.5C6.4 9.8 11.1 4.6 18.2 3c-2.6 3.5-3 7.9-.9 14H5.2z",
      },
      {
        id: "metasploit",
        name: "Metasploit",
        brandColor: "#2596CD",
        category: "EXPLOITATION",
        description:
          "Modular security framework for validating vulnerabilities, testing payloads, and running controlled assessments.",
        svgPath:
          "M12 2L3.5 5.4v6.7c0 5.1 3.6 9.6 8.5 10.9 4.9-1.3 8.5-5.8 8.5-10.9V5.4L12 2zm4.6 13.8h-2.1v-5.3L12 13.3l-2.5-2.8v5.3H7.4V7.7h2.1L12 10.6l2.5-2.9h2.1v8.1z",
      },
      {
        id: "owasp",
        name: "OWASP",
        brandColor: "#FFFFFF",
        category: "APPSEC",
        iconSrc: "/images/tools/owasp.png",
        description:
          "Industry-standard security guidelines and top-10 risk framework used to audit and harden web applications.",
      },
      {
        id: "linux",
        name: "Linux",
        brandColor: "#FCC624",
        category: "SYSTEMS",
        iconSrc: "/images/tools/linux.png",
        description:
          "Daily-driver administration across permissions, processes, services, networking, and secure shell environments.",
      },
      {
        id: "windows",
        name: "Windows",
        brandColor: "#00ADEF",
        category: "SYSTEMS",
        description:
          "Enterprise endpoint administration across Active Directory, PowerShell, registry auditing, and system hardening.",
        svgPath:
          "M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.4H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-12.9-1.801",
      },
      {
        id: "python",
        name: "Python",
        brandColor: "#3776AB",
        secondaryColor: "#FFD43B",
        category: "SCRIPTING",
        description:
          "Automation scripts for recon workflows, log parsing, API testing, and custom security utilities.",
        svgPath:
          "M11.914 0C5.82 0 6.2 2.656 6.2 2.656l.007 2.752h5.814v.826H3.9S0 5.789 0 11.969c0 6.18 3.403 5.96 3.403 5.96h2.03v-2.867s-.109-3.42 3.35-3.42h5.766s3.24.052 3.24-3.148V3.202S18.28 0 11.914 0zM8.708 1.85a1.046 1.046 0 110 2.093 1.046 1.046 0 010-2.093z",
        secondarySvgPath:
          "M12.085 24c6.094 0 5.714-2.656 5.714-2.656l-.007-2.752h-5.814v-.826h8.122S24 18.211 24 12.031c0-6.18-3.403-5.96-3.403-5.96h-2.03v2.867s.109 3.42-3.35 3.42H9.451s-3.24-.052-3.24 3.148v5.292S5.72 24 12.085 24zm3.206-1.85a1.046 1.046 0 110-2.093 1.046 1.046 0 010 2.093z",
      },
      {
        id: "bash",
        name: "Bash",
        brandColor: "#4EAA25",
        category: "AUTOMATION",
        description:
          "Fast command-line scripting to chain Linux utilities, automate scans, and manage system tasks.",
        svgPath:
          "M3.5 3.5h17A2.5 2.5 0 0 1 23 6v12a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 1 18V6a2.5 2.5 0 0 1 2.5-2.5zm3.3 4.8L5.4 9.7l2.9 2.3-2.9 2.3 1.4 1.4 4.5-3.7-4.5-3.7zm5.2 6.4v2h6v-2h-6z",
      },
      {
        id: "git",
        name: "Git",
        brandColor: "#F05032",
        category: "VERSION CTRL",
        description:
          "Branch-based version control for tracking code changes, backups, and collaborative development workflows.",
        svgPath:
          "M23.546 10.93L13.067.452c-.604-.603-1.582-.603-2.188 0L8.708 2.627l2.76 2.76c.645-.215 1.379-.07 1.889.441.516.515.658 1.258.438 1.9l2.658 2.66c.645-.223 1.387-.078 1.9.435.721.72.721 1.884 0 2.604-.719.719-1.881.719-2.6 0-.539-.541-.674-1.337-.404-1.996L12.86 8.955v6.525c.176.086.342.203.488.348.713.721.713 1.883 0 2.6-.719.721-1.889.721-2.609 0-.719-.719-.719-1.879 0-2.598.182-.18.387-.316.605-.406V8.835c-.217-.091-.424-.222-.6-.401-.545-.545-.676-1.342-.396-2.009L7.636 3.7.45 10.881c-.6.605-.6 1.584 0 2.189l10.48 10.477c.604.604 1.582.604 2.186 0l10.43-10.43c.605-.603.605-1.582 0-2.187",
      },
      {
        id: "docker",
        name: "Docker",
        brandColor: "#2496ED",
        category: "CONTAINERS",
        description:
          "Isolated container environments for spinning up local labs, test targets, and reproducible web builds.",
        svgPath:
          "M13.983 11.078h2.119a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.119a.185.185 0 00-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 00.186-.186V3.574a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.186m0 2.716h2.118a.187.187 0 00.186-.186V6.29a.186.186 0 00-.186-.185h-2.118a.185.185 0 00-.185.185v1.887c0 .102.082.185.185.186m-2.93 0h2.12a.186.186 0 00.184-.186V6.29a.185.185 0 00-.185-.185H8.1a.185.185 0 00-.185.185v1.887c0 .102.083.185.185.186m-2.964 0h2.119a.186.186 0 00.185-.186V6.29a.185.185 0 00-.185-.185H5.136a.186.186 0 00-.186.185v1.887c0 .102.084.185.186.186m5.893 2.715h2.118a.186.186 0 00.186-.185V9.006a.186.186 0 00-.186-.186h-2.118a.185.185 0 00-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 00.185-.185V9.006a.185.185 0 00-.184-.186h-2.12a.186.186 0 00-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 00.184-.185V9.006a.185.185 0 00-.184-.186h-2.12a.185.185 0 00-.184.185v1.888c0 .102.082.185.185.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 00-.75.748 11.376 11.376 0 00.692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137.983.003 1.963-.086 2.93-.266a12.248 12.248 0 003.823-1.389c.98-.567 1.86-1.288 2.61-2.136 1.252-1.418 1.998-2.997 2.553-4.4h.221c1.372 0 2.215-.549 2.68-1.009.309-.293.55-.65.707-1.046l.098-.288Z",
      },
      {
        id: "nextjs",
        name: "Next.js",
        brandColor: "#FFFFFF",
        category: "WEB DEV",
        description:
          "Full-stack React framework for building fast, responsive interfaces and modern portfolio applications.",
        svgPath:
          "M11.572 0c-.176 0-.31.001-.358.007a19.76 19.76 0 0 1-.364.033C7.443.346 4.25 2.185 2.228 5.012a11.875 11.875 0 0 0-2.119 5.243c-.096.659-.108.854-.108 1.747s.012 1.089.108 1.748c.652 4.506 3.86 8.292 8.209 9.695.779.251 1.6.422 2.534.525.363.04 1.935.04 2.299 0 1.611-.178 2.977-.577 4.323-1.264.207-.106.247-.134.219-.158-.02-.013-.9-1.193-1.955-2.62l-1.919-2.592-2.404-3.558a338.739 338.739 0 0 0-2.422-3.556c-.009-.002-.018 1.579-.023 3.51-.007 3.38-.01 3.515-.052 3.595a.426.426 0 0 1-.206.214c-.075.037-.14.044-.495.044H7.81l-.108-.068a.438.438 0 0 1-.157-.171l-.05-.106.006-4.703.007-4.705.072-.092a.645.645 0 0 1 .174-.143c.096-.047.134-.051.54-.051.478 0 .558.018.682.154.035.038 1.337 1.999 2.895 4.361a10760.433 10760.433 0 0 0 4.735 7.17l1.9 2.879.096-.063a12.317 12.317 0 0 0 2.466-2.163 11.944 11.944 0 0 0 2.824-6.134c.096-.66.108-.854.108-1.748 0-.893-.012-1.088-.108-1.747-.652-4.506-3.859-8.292-8.208-9.695a12.597 12.597 0 0 0-2.499-.523A33.119 33.119 0 0 0 11.573 0zm4.069 7.217c.347 0 .408.005.486.047a.473.473 0 0 1 .237.277c.018.06.023 1.365.018 4.304l-.006 4.218-.744-1.14-.746-1.14v-3.066c0-1.982.01-3.097.023-3.15a.478.478 0 0 1 .233-.296c.096-.05.13-.054.5-.054z",
      },
      {
        id: "splunk",
        name: "Splunk Enterprise",
        brandColor: "#65A637",
        category: "SIEM & Detection Engineering",
        description:
          "Real-time log ingestion, Sysmon telemetry analysis, SPL threat hunting, and REST API-driven behavioral detection pipelines for Windows endpoint monitoring.",
        svgPath:
          "M5.5 3.6L19.5 12 5.5 20.4v-4.2L12.7 12 5.5 7.8V3.6z",
      },
    ] as ToolItem[],
  },

  work: {
    kickerNum: "02",
    kickerLabel: "Selected work",
    headingLines: ["Security labs", "& engagements"] as string[],
    projects: [
      {
        id: "01",
        title: "Behavioral LOTL De-obfuscator & Anomaly Scorer",
        category: "Detection Engineering · Splunk / Sysmon",
        subtitle: "Live Sysmon Event ID 1 De-obfuscation & Behavioral Scoring Middleware",
        year: "2026",
        featured: true,
        summary:
          "Behavioral detection middleware that pulls live Sysmon Event ID 1 logs via the Splunk REST API (:8089), de-obfuscates Living-off-the-Land commands (carets, backticks, quote-splitting, UTF-16LE Base64), and scores process lineage + binary masquerading against an endpoint baseline.",
        metrics: [
          { value: "100% FP Reduction", detail: "vs. broad static SIEM rules" },
          { value: "0.00% FP Rate", detail: "1,995 benign baseline events" },
          { value: "3/3 Caught", detail: "live obfuscated & masqueraded attacks" },
        ],
        tags: [
          "Python",
          "Splunk REST API",
          "Sysmon",
          "MITRE ATT&CK",
          "Detection Engineering",
        ],
        previewImage: "/projects/lotl-deobfuscator.gif",
        previewUnoptimized: true,
        href: "https://github.com/dipayan-op/lotl-deobfuscator",
      },
      {
        id: "02",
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
        id: "03",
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
