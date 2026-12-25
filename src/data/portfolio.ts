export interface ProjectItem {
  id: string;
  index: string;
  stationNumber: string;
  title: string;
  shortTitle: string;
  info: string;
  role: string;
  stack: string[];
  liveUrl: string | null;
  liveLabel: string | null;
  highlights: string[];
  status: string;
  year: string;
  sculptureId: 'velvex' | 'syntech' | 'estate' | 'drone' | 'minigpt';
}

export interface CredentialItem {
  issuer: string;
  title: string;
  detail: string;
}

export const IDENTITY = {
  name: 'Al-Sharif Saleh Al-Fadel',
  hudBrand: 'AL-SHARIF SALEH AL-FADEL.',
  hudMeta: '// portfolio © 2026',
  positioning:
    'Computer Engineering student at the Arab Academy for Science, Technology and Maritime Transport (AASTMT) and Co-Founder of SynTech. Engineering bold 3D web experiences, hardened full-stack systems, and AI-powered products.',
  portraitPath: '/images/hero-portrait.jpg',
  portraitAlt: 'Al-Sharif Saleh Al-Fadel in a tailored dark pinstripe suit',
  email: 'alshareefsalehalfadel@gmail.com',
  phone: '0991818383',
  phoneDisplay: '+963 0991 818 383',
  links: {
    linkedin: 'https://www.linkedin.com/in/al-shareaf-saleh-al-fadel-a3125a38b',
    instagram: 'https://www.instagram.com/saleh_m_al_fadel',
    syntech: 'https://www.instagram.com/syntech.sy',
  },
} as const;

export const PROJECTS: ProjectItem[] = [
  {
    id: 'velvex',
    index: '01',
    stationNumber: '01',
    title: 'VELVEX',
    shortTitle: 'VELVEX',
    info: 'Darkroom-editorial 3D custom streetwear storefront & hardened 5-module admin platform on Cloudflare Workers + D1 SQL, featuring a 38,000-triangle interactive Three.js hoodie studio and 267 studio photos.',
    role: 'Design · Development · 3D Motion · Security',
    stack: ['Cloudflare Workers', 'D1 SQL', 'Three.js', 'Next.js', 'TypeScript', 'GLSL'],
    liveUrl: 'https://velvex-web.alshareefsalehalfadel.workers.dev',
    liveLabel: 'VISIT LIVE SITE',
    highlights: [
      '38,000-triangle interactive Three.js hoodie studio with real-time material and print customization.',
      '267 curated studio photographs organized under strict zero-alteration asset pipelines.',
      'Hardened 5-module admin console covering inventory, orders, pricing, content, and security controls.',
      'Edge-deployed storefront backed by Cloudflare Workers and relational D1 SQL persistence.',
    ],
    status: 'LIVE // EDGE DEPLOYED',
    year: '2026',
    sculptureId: 'velvex',
  },
  {
    id: 'syntech',
    index: '02',
    stationNumber: '02',
    title: 'SYNTECH',
    shortTitle: 'SYNTECH',
    info: 'Co-Founder of SynTech, a technology company building high-craft 3D web platforms, full-stack products, and AI workflows.',
    role: 'Co-Founder · Engineering · Brand Systems',
    stack: ['3D WebGL', 'Full-Stack Architecture', 'AI Workflows', 'Brand Systems'],
    liveUrl: 'https://www.instagram.com/syntech.sy',
    liveLabel: 'OPEN @SYNTECH.SY',
    highlights: [
      'Technical direction and engineering leadership for founders, startups, and ambitious brands.',
      'Production 3D WebGL web platforms engineered for crisp aesthetics and high frame rates.',
      'End-to-end full-stack product delivery paired with custom automated AI workflows.',
      'Cohesive monochrome-first visual and brand engineering systems.',
    ],
    status: 'ACTIVE // COMPANY',
    year: '2026',
    sculptureId: 'syntech',
  },
  {
    id: 'estate-board',
    index: '03',
    stationNumber: '03',
    title: 'ESTATE BOARD',
    shortTitle: 'ESTATE BOARD',
    info: 'Native C# (.NET 8) + SQLite Windows desktop platform for real-estate portfolio management with interactive building floor maps, multi-currency ledgers (SYP, USD, EUR, TRY), and bilingual English/Arabic RTL support.',
    role: 'Architecture · Desktop UI · SQLite',
    stack: ['C#', '.NET 8', 'SQLite', 'Interactive Floor Maps', 'RTL / Bilingual'],
    liveUrl: null,
    liveLabel: null,
    highlights: [
      'Interactive unit-by-unit building floor maps for instant occupancy, status, and contract inspection.',
      'Transactional multi-currency accounting engine supporting SYP, USD, EUR, and TRY ledgers.',
      'Full bilingual English (LTR) and Arabic (RTL) interface switching without layout distortion.',
      'Local-first Windows desktop architecture powered by C# (.NET 8) and embedded SQLite.',
    ],
    status: 'DESKTOP // .NET 8',
    year: '2026',
    sculptureId: 'estate',
  },
  {
    id: 'autonomous-firefighting-drone',
    index: '04',
    stationNumber: '04',
    title: 'AUTONOMOUS FIREFIGHTING DRONE',
    shortTitle: 'FIRE DRONE',
    info: 'AASTMT Computer Engineering graduation project: autonomous loitering drone engineered for terminal target-locking and direct-impact wildfire suppression.',
    role: 'Embedded Systems · Computer Vision · Hardware',
    stack: ['Embedded C/C++', 'Computer Vision', 'Flight Control', 'Autonomous Guidance'],
    liveUrl: 'https://github.com/alshareefsalehalfadel-dev/fire-drone',
    liveLabel: 'VIEW GITHUB REPO',
    highlights: [
      'Autonomous loitering mission profile designed for rapid wildfire hotspot detection.',
      'Real-time onboard computer vision pipeline performing terminal target-locking.',
      'Closed-loop flight control and embedded guidance targeting direct-impact suppression.',
      'Custom hardware integration engineered as the AASTMT Computer Engineering graduation project.',
    ],
    status: 'GRADUATION PROJECT // AASTMT',
    year: '2026',
    sculptureId: 'drone',
  },
  {
    id: 'mini-gpt',
    index: '05',
    stationNumber: '05',
    title: 'MINI-GPT',
    shortTitle: 'MINI-GPT',
    info: 'Custom autoregressive transformer built and trained from first principles in PyTorch on CUDA with convergence loss telemetry.',
    role: 'Deep Learning · PyTorch · CUDA',
    stack: ['PyTorch', 'CUDA', 'Transformer Architecture', 'Autoregressive LM'],
    liveUrl: 'https://github.com/alshareefsalehalfadel-dev/mini-gpt',
    liveLabel: 'VIEW GITHUB REPO',
    highlights: [
      'Implemented multi-head causal self-attention, layer normalization, and positional embeddings from scratch.',
      'GPU-accelerated CUDA training pipeline with batched tokenization and gradient optimization.',
      'Live convergence loss telemetry tracking training vs. validation stability across epochs.',
      'Autoregressive sequence generation and temperature-controlled token sampling.',
    ],
    status: 'RESEARCH // PYTORCH CUDA',
    year: '2026',
    sculptureId: 'minigpt',
  },
];

export const ABOUT = {
  intro:
    'Computer Engineering student at the Arab Academy for Science, Technology and Maritime Transport (AASTMT). I build systems where visual engineering, hardened backend architecture, and applied AI intersect — from custom WebGL shaders and edge-deployed storefronts to native desktop software, autonomous hardware, and transformers trained from scratch.',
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
    'As Co-Founder of SynTech, I partner directly with founders, startups, and ambitious brands that refuse generic templates. Whether you need a flagship 3D web experience, a hardened full-stack product, or production AI workflows, we ship high-contrast systems built to hold up under real load.',
} as const;

export const STATIONS = [
  { id: 'station-00', number: '00', label: 'HERO' },
  { id: 'station-01', number: '01', label: 'VELVEX' },
  { id: 'station-02', number: '02', label: 'SYNTECH' },
  { id: 'station-03', number: '03', label: 'ESTATE BOARD' },
  { id: 'station-04', number: '04', label: 'FIRE DRONE' },
  { id: 'station-05', number: '05', label: 'MINI-GPT' },
  { id: 'station-06', number: '06', label: 'ABOUT' },
  { id: 'station-07', number: '07', label: 'CONTACT' },
] as const;
