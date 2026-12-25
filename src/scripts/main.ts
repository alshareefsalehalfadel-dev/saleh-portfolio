import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { IDENTITY, PROJECTS } from '../data/portfolio';
import { initPortfolioScene, type SceneController } from '../webgl/scene';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __SALEH_PORTFOLIO__?: {
      webglActive: boolean;
      backend: 'webgl2' | 'webgl1' | 'static';
      initError: string | null;
      activeStation: number;
      ready: boolean;
      framesRendered: number;
      heroModelLoaded: boolean;
      velvexModelLoaded: boolean;
    };
  }
}

const state: {
  webglActive: boolean;
  backend: 'webgl2' | 'webgl1' | 'static';
  initError: string | null;
  activeStation: number;
  ready: boolean;
  framesRendered: number;
  heroModelLoaded: boolean;
  velvexModelLoaded: boolean;
} = {
  webglActive: false,
  backend: 'static',
  initError: null,
  activeStation: 0,
  ready: false,
  framesRendered: 0,
  heroModelLoaded: false,
  velvexModelLoaded: false,
};
window.__SALEH_PORTFOLIO__ = state;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const forceStatic = new URLSearchParams(window.location.search).get('static') === '1';

const preloader = document.getElementById('preloader');
const preloaderPct = document.getElementById('preloader-pct');
const preloaderFill = document.getElementById('preloader-fill');
const hudCounter = document.getElementById('hud-counter');
const hudScrollPct = document.getElementById('hud-scroll-pct');
const hudScrollBar = document.getElementById('hud-scroll-bar');
const glitchFlash = document.getElementById('crt-glitch-flash');
const jumpButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-jump-station]'));

let currentPct = 0;
function setPreloaderProgress(pct: number) {
  currentPct = Math.max(currentPct, Math.min(100, Math.round(pct)));
  if (preloaderPct) {
    preloaderPct.textContent = `${String(currentPct).padStart(2, '0')}%`;
  }
  if (preloaderFill) {
    preloaderFill.style.transform = `scaleX(${currentPct / 100})`;
  }
}

let preloaderDismissed = false;
function dismissPreloader() {
  if (preloaderDismissed) return;
  preloaderDismissed = true;
  setPreloaderProgress(100);
  state.ready = true;
  if (preloader) {
    preloader.classList.add('is-hidden');
    window.setTimeout(() => {
      preloader.style.display = 'none';
    }, 320);
  }
}

// Hard safety cap so preloader never stalls on slow connections or headless environments
const preloaderCapTimer = window.setTimeout(dismissPreloader, 3500);

let glitchTimer = 0;
function pulseGlitchUI() {
  if (prefersReducedMotion || !glitchFlash) return;
  glitchFlash.setAttribute('data-glitch', 'active');
  document.body.classList.add('is-glitching');
  window.clearTimeout(glitchTimer);
  glitchTimer = window.setTimeout(() => {
    glitchFlash.setAttribute('data-glitch', 'idle');
    document.body.classList.remove('is-glitching');
  }, 190);
}

let sceneController: SceneController | null = null;

function setActiveStation(idx: number) {
  const clamped = Math.max(0, Math.min(7, idx));
  if (clamped === state.activeStation && hudCounter?.textContent?.includes(`[0${clamped}`)) {
    return;
  }
  const changed = clamped !== state.activeStation;
  state.activeStation = clamped;

  if (hudCounter) {
    hudCounter.textContent = `STATION [0${clamped} / 07]`;
  }

  jumpButtons.forEach((btn) => {
    const target = Number(btn.dataset.jumpStation);
    btn.classList.toggle('is-active', target === clamped);
  });

  if (sceneController) {
    sceneController.setActiveStation(clamped);
  }

  if (changed && state.ready) {
    pulseGlitchUI();
  }
}

// Initialize WebGL or clean static fallback (static mode ONLY if ?static=1 or WebGL context is genuinely null)
const canvas = document.getElementById('webgl-canvas') as HTMLCanvasElement | null;
if (forceStatic) {
  document.body.classList.add('is-static-mode');
  state.webglActive = false;
  state.backend = 'static';
  state.initError = null;
  setPreloaderProgress(100);
  window.clearTimeout(preloaderCapTimer);
  window.setTimeout(dismissPreloader, 260);
} else if (!canvas) {
  console.error('[saleh-portfolio] Missing #webgl-canvas element; falling back to static mode.');
  document.body.classList.add('is-static-mode');
  state.webglActive = false;
  state.backend = 'static';
  state.initError = 'Missing #webgl-canvas element';
  setPreloaderProgress(100);
  window.clearTimeout(preloaderCapTimer);
  dismissPreloader();
} else {
  setPreloaderProgress(12);
  let lastInitError: string | null = null;
  sceneController = initPortfolioScene(canvas, IDENTITY.portraitPath, prefersReducedMotion, {
    onLoadProgress: setPreloaderProgress,
    onReady: () => {
      window.clearTimeout(preloaderCapTimer);
      window.setTimeout(dismissPreloader, 180);
    },
    onFrame: (count) => {
      state.framesRendered = count;
    },
    onModelStatus: (model, loaded) => {
      if (model === 'hero') state.heroModelLoaded = loaded;
      if (model === 'velvex') state.velvexModelLoaded = loaded;
    },
    onError: (reason) => {
      lastInitError = reason;
    },
  });

  if (sceneController) {
    state.webglActive = true;
    state.backend = sceneController.backend;
    state.initError = null;
    // Allow subtle glitch pulse when hovering hero text area
    const heroPanel = document.querySelector('.hero__content');
    heroPanel?.addEventListener('pointerenter', () => {
      sceneController?.triggerGlitch(0.32);
    });
  } else {
    console.warn('[saleh-portfolio] Entering static fallback mode:', lastInitError ?? 'WebGL unavailable');
    document.body.classList.add('is-static-mode');
    state.webglActive = false;
    state.backend = 'static';
    state.initError = lastInitError ?? 'WebGL unavailable';
    window.clearTimeout(preloaderCapTimer);
    dismissPreloader();
  }
}

// Smooth scrolling via Lenis (disabled when user prefers reduced motion)
let lenis: Lenis | null = null;
if (!prefersReducedMotion) {
  lenis = new Lenis({
    duration: 1.05,
    smoothWheel: true,
    wheelMultiplier: 0.95,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);
}

function scrollToTarget(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, { duration: 0.9 });
  } else {
    el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }
}

// Hook anchor & jump buttons
document.querySelectorAll<HTMLElement>('[data-scroll-to]').forEach((el) => {
  el.addEventListener('click', (e) => {
    const targetId = el.dataset.scrollTo;
    if (!targetId) return;
    e.preventDefault();
    scrollToTarget(targetId);
  });
});

// Station scroll progress & active station tracking
const stationElements = Array.from(document.querySelectorAll<HTMLElement>('.station'));
stationElements.forEach((section) => {
  const idx = Number(section.dataset.stationIndex ?? 0);
  ScrollTrigger.create({
    trigger: section,
    start: 'top 52%',
    end: 'bottom 48%',
    onEnter: () => setActiveStation(idx),
    onEnterBack: () => setActiveStation(idx),
  });
});

function updateGlobalScrollTelemetry() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  const pct = Math.round(progress * 100);
  if (hudScrollPct) {
    hudScrollPct.textContent = `${String(pct).padStart(2, '0')}%`;
  }
  if (hudScrollBar) {
    hudScrollBar.style.transform = `scaleX(${progress})`;
  }
  sceneController?.setScrollProgress(progress);
}

window.addEventListener('scroll', updateGlobalScrollTelemetry, { passive: true });
updateGlobalScrollTelemetry();

// Fullscreen Navigation Menu
const navMenu = document.getElementById('nav-menu');
const menuOpenBtn = document.getElementById('menu-open-btn');
const menuCloseBtn = document.getElementById('menu-close-btn');

let lastFocusedBeforeMenu: HTMLElement | null = null;

function openMenu() {
  if (!navMenu) return;
  lastFocusedBeforeMenu = document.activeElement as HTMLElement | null;
  navMenu.classList.add('is-open');
  navMenu.setAttribute('aria-hidden', 'false');
  menuOpenBtn?.setAttribute('aria-expanded', 'true');
  document.body.classList.add('is-locked');
  lenis?.stop();
  menuCloseBtn?.focus();
}

function closeMenu() {
  if (!navMenu) return;
  navMenu.classList.remove('is-open');
  navMenu.setAttribute('aria-hidden', 'true');
  menuOpenBtn?.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('is-locked');
  lenis?.start();
  lastFocusedBeforeMenu?.focus();
}

menuOpenBtn?.addEventListener('click', openMenu);
menuCloseBtn?.addEventListener('click', closeMenu);

document.querySelectorAll<HTMLButtonElement>('[data-menu-scroll]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetId = btn.dataset.menuScroll;
    closeMenu();
    if (targetId) {
      window.setTimeout(() => scrollToTarget(targetId), 80);
    }
  });
});

// Project Dossier Modal (strict safe DOM creation — zero innerHTML)
const modalBackdrop = document.getElementById('project-modal-backdrop');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalMeta = document.getElementById('modal-meta');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const modalRole = document.getElementById('modal-role');
const modalStack = document.getElementById('modal-stack');
const modalHighlights = document.getElementById('modal-highlights');
const modalActions = document.getElementById('modal-actions');

let lastFocusedBeforeModal: HTMLElement | null = null;

function openProjectModal(projectId: string) {
  const project = PROJECTS.find((p) => p.id === projectId);
  if (!project || !modalBackdrop) return;

  lastFocusedBeforeModal = document.activeElement as HTMLElement | null;

  if (modalMeta) modalMeta.textContent = `PROJECT ${project.index} / 05 // ${project.status}`;
  if (modalTitle) modalTitle.textContent = project.title;
  if (modalDesc) modalDesc.textContent = project.info;
  if (modalRole) modalRole.textContent = project.role;

  if (modalStack) {
    modalStack.replaceChildren();
    project.stack.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'stack-tag';
      li.textContent = item;
      modalStack.appendChild(li);
    });
  }

  if (modalHighlights) {
    modalHighlights.replaceChildren();
    project.highlights.forEach((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      modalHighlights.appendChild(li);
    });
  }

  if (modalActions) {
    modalActions.replaceChildren();
    if (project.liveUrl) {
      const a = document.createElement('a');
      a.href = project.liveUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'btn btn--primary';
      a.textContent = `${project.liveLabel ?? 'OPEN LIVE'} ↗`;
      modalActions.appendChild(a);
    }

    const contactBtn = document.createElement('button');
    contactBtn.type = 'button';
    contactBtn.className = project.liveUrl ? 'btn btn--secondary' : 'btn btn--primary';
    contactBtn.textContent = '> DISCUSS THIS BUILD';
    contactBtn.addEventListener('click', () => {
      closeProjectModal();
      scrollToTarget('station-07');
    });
    modalActions.appendChild(contactBtn);
  }

  modalBackdrop.classList.add('is-open');
  modalBackdrop.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-locked');
  lenis?.stop();
  modalCloseBtn?.focus();
}

function closeProjectModal() {
  if (!modalBackdrop) return;
  modalBackdrop.classList.remove('is-open');
  modalBackdrop.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-locked');
  lenis?.start();
  lastFocusedBeforeModal?.focus();
}

document.querySelectorAll<HTMLButtonElement>('[data-open-project]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.openProject;
    if (id) openProjectModal(id);
  });
});

modalCloseBtn?.addEventListener('click', closeProjectModal);
modalBackdrop?.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeProjectModal();
});

// Privacy & Legal Notice Modal
const privacyBackdrop = document.getElementById('privacy-modal-backdrop');
const privacyOpenBtn = document.getElementById('privacy-open-btn');
const privacyCloseBtn = document.getElementById('privacy-close-btn');
const privacyAckBtn = document.getElementById('privacy-ack-btn');

let lastFocusedBeforePrivacy: HTMLElement | null = null;

function openPrivacyModal() {
  if (!privacyBackdrop) return;
  lastFocusedBeforePrivacy = document.activeElement as HTMLElement | null;
  privacyBackdrop.classList.add('is-open');
  privacyBackdrop.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-locked');
  lenis?.stop();
  privacyCloseBtn?.focus();
}

function closePrivacyModal() {
  if (!privacyBackdrop) return;
  privacyBackdrop.classList.remove('is-open');
  privacyBackdrop.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-locked');
  lenis?.start();
  lastFocusedBeforePrivacy?.focus();
}

privacyOpenBtn?.addEventListener('click', openPrivacyModal);
privacyCloseBtn?.addEventListener('click', closePrivacyModal);
privacyAckBtn?.addEventListener('click', closePrivacyModal);
privacyBackdrop?.addEventListener('click', (e) => {
  if (e.target === privacyBackdrop) closePrivacyModal();
});

// Keyboard Escape handler (closes menu or modals)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (navMenu?.classList.contains('is-open')) {
      closeMenu();
    } else if (modalBackdrop?.classList.contains('is-open')) {
      closeProjectModal();
    } else if (privacyBackdrop?.classList.contains('is-open')) {
      closePrivacyModal();
    }
  }
});

// Station 06 Expandable Credentials Breakdown
const credentialsToggle = document.getElementById('credentials-toggle-btn');
const credentialsDrawer = document.getElementById('credentials-drawer');

credentialsToggle?.addEventListener('click', () => {
  if (!credentialsDrawer) return;
  const isOpen = credentialsDrawer.classList.toggle('is-open');
  credentialsDrawer.setAttribute('aria-hidden', String(!isOpen));
  credentialsToggle.setAttribute('aria-expanded', String(isOpen));
  credentialsToggle.textContent = isOpen ? '> HIDE CREDENTIALS' : '> LEARN MORE';
});

// Station 07 One-Click Copy Buttons
document.querySelectorAll<HTMLButtonElement>('[data-copy-value]').forEach((btn) => {
  const defaultLabel = btn.dataset.copyLabel ?? 'COPY';
  let resetTimer = 0;

  btn.addEventListener('click', async () => {
    const value = btn.dataset.copyValue ?? '';
    let copied = false;
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      document.body.removeChild(ta);
    }

    btn.textContent = copied ? '[ COPIED ✓ ]' : '[ COPY FAILED ]';
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      btn.textContent = `[ ${defaultLabel} ]`;
    }, 1800);
  });
});

// Station 07 Minimal Hairline Contact Form (validation + honeypot + mailto handoff)
const contactForm = document.getElementById('contact-form') as HTMLFormElement | null;
const formStatus = document.getElementById('form-status');

contactForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!contactForm || !formStatus) return;

  const data = new FormData(contactForm);
  const honeypot = String(data.get('website') ?? '').trim();
  if (honeypot.length > 0) {
    return;
  }

  const name = String(data.get('name') ?? '').trim();
  const email = String(data.get('email') ?? '').trim();
  const message = String(data.get('message') ?? '').trim();

  if (!name || !email || !message) {
    formStatus.textContent = '> PLEASE FILL NAME, EMAIL, AND PROJECT BRIEF.';
    return;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    formStatus.textContent = '> ENTER A VALID EMAIL ADDRESS.';
    return;
  }

  const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
  const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\nProject Brief:\n${message}`);
  const mailtoHref = `mailto:${IDENTITY.email}?subject=${subject}&body=${body}`;

  formStatus.textContent = '> BRIEF READY — OPENING EMAIL CLIENT. REACHING OUT WITHIN 24HRS.';
  window.location.href = mailtoHref;
});
