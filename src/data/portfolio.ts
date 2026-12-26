export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  stationNumber: string;
  title: string;
  shortTitle: string;
  info: string;
  role: string;
  stack: string[];
  metrics: ProjectMetric[];
  liveUrl: string | null;
  liveLabel: string | null;
  labUrl?: string | null;
  labLabel?: string | null;
  highlights: string[];
  status: string;
  year: string;
}

export interface CredentialItem {
  issuer: string;
  title: string;
  detail: string;
}

export const IDENTITY = {
  name: 'Al-Sharif Saleh Al-Fadel',
  wordmarkLine1: 'SALEH',
  wordmarkLine2: 'AL\u2011FADEL.',
  hudBrand: 'AL-SHARIF SALEH AL-FADEL',
  hudMeta: '// portfolio © 2026',
  positioning:
    'Computer Engineering student at AASTMT and Co-Founder of SynTech. Building real-time 3D web platforms, hardened full-stack systems, and applied AI workflows.',
  portraitPath: '/images/hero-portrait.jpg',
  portraitAlt: 'Al-Sharif Saleh Al-Fadel in a tailored dark pinstripe suit',
  email: 'alshareefsalehalfadel@gmail.com',
  phone: '+963 991 818 383',
  links: {
    github: 'https://github.com/alshareefsalehalfadel-dev',
    linkedin: 'https://www.linkedin.com/in/al-shareaf-saleh-al-fadel-a3125a38b',
    instagram: 'https://www.instagram.com/saleh_m_al_fadel',
    syntech: 'https://www.instagram.com/syntech.sy',
  },
} as const;

export const TICKER_ITEMS = [
  'COMPUTER ENGINEERING // AASTMT',
  'CO-FOUNDER @SYNTECH.SY',
  'AI SYSTEMS & FULL-STACK',
  'AVAILABLE FOR SELECT BUILDS',
] as const;

export const PROJECTS: ProjectItem[] = [
  {
    id: 'velvex',
    index: '01',
    stationNumber: '01',
    title: 'VELVEX',
    shortTitle: 'VELVEX',
    info: 'Darkroom-editorial 3D custom streetwear storefront and hardened 5-module admin platform running on Cloudflare Workers + D1 SQL with an interactive Three.js hoodie configurator.',
    role: 'Design · Full-Stack · 3D · Security',
    stack: ['Cloudflare Workers', 'D1 SQL', 'Three.js', 'Next.js', 'TypeScript', 'GLSL'],
    metrics: [
      { label: '3D MESH', value: '38,000 TRIS' },
      { label: 'ASSET BANK', value: '267 PHOTOS' },
      { label: 'ADMIN SUITE', value: '5 MODULES' },
      { label: 'RUNTIME', value: 'CF WORKERS + D1' },
    ],
    liveUrl: 'https://velvex-web.alshareefsalehalfadel.workers.dev',
    liveLabel: 'LIVE SITE ↗',
    highlights: [
      '38,000-triangle interactive Three.js hoodie studio with real-time material and print customization.',
      '267 curated studio photographs organized under strict zero-alteration asset pipelines.',
      'Hardened 5-module admin console covering inventory, orders, pricing, content, and security controls.',
      'Edge-deployed storefront backed by Cloudflare Workers and relational D1 SQL persistence.',
    ],
    status: 'LIVE // EDGE DEPLOYED',
    year: '2026',
  },
  {
    id: 'syntech',
    index: '02',
    stationNumber: '02',
    title: 'SYNTECH',
    shortTitle: 'SYNTECH',
    info: 'Co-Founder of SynTech, a technology company shipping high-craft 3D web platforms, hardened full-stack products, and custom AI automation workflows.',
    role: 'Co-Founder · Engineering · Brand Systems',
    stack: ['3D WebGL', 'Full-Stack', 'AI Workflows', 'Brand Systems'],
    metrics: [
      { label: 'ROLE', value: 'CO-FOUNDER' },
      { label: 'PRACTICE', value: '3D WEB + AI' },
      { label: 'DELIVERY', value: 'END-TO-END' },
      { label: 'STATUS', value: 'ACTIVE' },
    ],
    liveUrl: 'https://www.instagram.com/syntech.sy',
    liveLabel: '@SYNTECH.SY ↗',
    highlights: [
      'Technical direction and engineering leadership for founders, startups, and ambitious brands.',
      'Production 3D WebGL web platforms engineered for crisp aesthetics and high frame rates.',
      'End-to-end full-stack product delivery paired with custom automated AI workflows.',
      'Cohesive monochrome-first visual and brand engineering systems.',
    ],
    status: 'ACTIVE // COMPANY',
    year: '2026',
  },
  {
    id: 'estate-board',
    index: '03',
    stationNumber: '03',
    title: 'ESTATE BOARD',
    shortTitle: 'ESTATE BOARD',
    info: 'Native C# (.NET 8) + SQLite Windows desktop platform for real-estate portfolio management with interactive building floor maps, multi-currency ledgers, and bilingual RTL support.',
    role: 'Architecture · Desktop UI · SQLite',
    stack: ['C#', '.NET 8', 'SQLite', 'Floor Maps', 'RTL / Bilingual'],
    metrics: [
      { label: 'RUNTIME', value: 'C# / .NET 8' },
      { label: 'DATABASE', value: 'LOCAL SQLITE' },
      { label: 'LEDGERS', value: 'SYP · USD · EUR · TRY' },
      { label: 'LOCALIZATION', value: 'EN LTR / AR RTL' },
    ],
    liveUrl: 'https://github.com/alshareefsalehalfadel-dev/estate-board',
    liveLabel: 'GITHUB REPO ↗',
    highlights: [
      'Interactive unit-by-unit building floor maps for instant occupancy, status, and contract inspection.',
      'Transactional multi-currency accounting engine supporting SYP, USD, EUR, and TRY ledgers.',
      'Full bilingual English (LTR) and Arabic (RTL) interface switching without layout distortion.',
      'Local-first Windows desktop architecture powered by C# (.NET 8) and embedded SQLite.',
    ],
    status: 'DESKTOP // .NET 8',
    year: '2026',
  },
  {
    id: 'autonomous-firefighting-drone',
    index: '04',
    stationNumber: '04',
    title: 'AUTONOMOUS FIREFIGHTING DRONE',
    shortTitle: 'FIRE DRONE',
    info: 'AASTMT Computer Engineering graduation project: autonomous loitering drone engineered for terminal target-locking and direct-impact wildfire suppression.',
    role: 'Embedded · Computer Vision · Hardware',
    stack: ['Embedded C/C++', 'Computer Vision', 'Flight Control', 'Autonomous Guidance'],
    metrics: [
      { label: 'PROGRAM', value: 'AASTMT CAPSTONE' },
      { label: 'MISSION', value: 'LOITER & LOCK' },
      { label: 'PERCEPTION', value: 'ONBOARD CV' },
      { label: 'TARGET', value: 'WILDFIRE SUPPRESSION' },
    ],
    liveUrl: 'https://github.com/alshareefsalehalfadel-dev/fire-drone',
    liveLabel: 'GITHUB REPO ↗',
    labUrl: '/labs/?lab=firedrone',
    labLabel: '> LAUNCH INTERACTIVE LAB',
    highlights: [
      'Autonomous loitering mission profile designed for rapid wildfire hotspot detection.',
      'Real-time onboard computer vision pipeline performing terminal target-locking.',
      'Closed-loop flight control and embedded guidance targeting direct-impact suppression.',
      'Custom hardware integration engineered as the AASTMT Computer Engineering graduation project.',
    ],
    status: 'GRADUATION PROJECT // AASTMT',
    year: '2026',
  },
  {
    id: 'mini-gpt',
    index: '05',
    stationNumber: '05',
    title: 'MINI-GPT',
    shortTitle: 'MINI-GPT',
    info: 'Custom autoregressive transformer built and trained from first principles in PyTorch on CUDA with convergence loss telemetry and token sampling.',
    role: 'Deep Learning · PyTorch · CUDA',
    stack: ['PyTorch', 'CUDA', 'Transformers', 'Autoregressive LM'],
    metrics: [
      { label: 'ARCHITECTURE', value: 'CAUSAL TRANSFORMER' },
      { label: 'FRAMEWORK', value: 'PYTORCH' },
      { label: 'COMPUTE', value: 'NVIDIA CUDA' },
      { label: 'TELEMETRY', value: 'LOSS CONVERGENCE' },
    ],
    liveUrl: 'https://github.com/alshareefsalehalfadel-dev/mini-gpt',
    liveLabel: 'GITHUB REPO ↗',
    labUrl: '/labs/?lab=minigpt',
    labLabel: '> LAUNCH INTERACTIVE LAB',
    highlights: [
      'Implemented multi-head causal self-attention, layer normalization, and positional embeddings from scratch.',
      'GPU-accelerated CUDA training pipeline with batched tokenization and gradient optimization.',
      'Live convergence loss telemetry tracking training vs. validation stability across epochs.',
      'Autoregressive sequence generation and temperature-controlled token sampling.',
    ],
    status: 'RESEARCH // PYTORCH CUDA',
    year: '2026',
  },
];

export const ABOUT = {
  intro:
    'Computer Engineering student at the Arab Academy for Science, Technology and Maritime Transport (AASTMT). I build systems where visual engineering, hardened backend architecture, and applied AI intersect — from real-time WebGL and edge storefronts to native desktop software, autonomous hardware, and transformers trained from scratch.',
  credentials: [
    {
      issuer: 'ANTHROPIC',
      title: 'AI Certification',
      detail: 'LLM engineering, prompt architecture, evaluation rigor, and agentic workflow systems.',
    },
    {
      issuer: 'GOOGLE',
      title: 'AI Certification',
      detail: 'Applied machine learning foundations, generative AI engineering, and practical deployment.',
    },
    {
      issuer: 'CISCO',
      title: 'AI Certification',
      detail: 'AI infrastructure, network architecture, and systems security fundamentals.',
    },
    {
      issuer: 'AASTMT',
      title: 'B.Sc. Computer Engineering',
      detail: 'Core focus in embedded systems, computer vision, software architecture, and autonomous hardware.',
    },
  ] as CredentialItem[],
  whoIWorkWith:
    'As Co-Founder of SynTech (@syntech.sy), I partner directly with founders, startups, and ambitious brands that refuse generic templates — shipping flagship 3D web experiences, hardened full-stack products, and production AI workflows.',
  tiers: [
    { index: '01', name: 'FOUNDERS', scope: 'MVP → PRODUCTION LAUNCH' },
    { index: '02', name: 'STARTUPS', scope: '3D WEB + FULL-STACK' },
    { index: '03', name: 'BRANDS', scope: 'FLAGSHIP EDITORIAL SITES' },
    { index: '04', name: 'SYNTECH', scope: 'AI WORKFLOW AUTOMATION' },
  ],
} as const;

export const STATIONS = [
  { id: 'station-00', number: '00', label: 'HERO', group: 'index' },
  { id: 'station-01', number: '01', label: 'VELVEX', group: 'work' },
  { id: 'station-02', number: '02', label: 'SYNTECH', group: 'work' },
  { id: 'station-03', number: '03', label: 'ESTATE BOARD', group: 'work' },
  { id: 'station-04', number: '04', label: 'FIRE DRONE', group: 'work' },
  { id: 'station-05', number: '05', label: 'MINI-GPT', group: 'work' },
  { id: 'station-06', number: '06', label: 'ABOUT', group: 'connect' },
  { id: 'station-07', number: '07', label: 'CONTACT', group: 'connect' },
] as const;
