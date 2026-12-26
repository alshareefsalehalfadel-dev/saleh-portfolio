import Lenis from 'lenis';
import { IDENTITY, PROJECTS } from '../data/portfolio';
import { mountHeroBustStage, mountVelvexHoodieStage } from '../webgl/stages';

declare global {
  interface Window {
    __SALEH_PORTFOLIO__?: {
      webglActive: boolean;
      backend: 'webgl2' | 'webgl1' | 'static';
      initError: string | null;
      activeStation: string;
      ready: boolean;
      heroFrames: number;
      velvexFrames: number;
      heroModelLoaded: boolean;
      velvexModelLoaded: boolean;
    };
  }
}

const state = {
  webglActive: false,
  backend: 'static' as 'webgl2' | 'webgl1' | 'static',
  initError: null as string | null,
  activeStation: '00',
  ready: true,
  heroFrames: 0,
  velvexFrames: 0,
  heroModelLoaded: false,
  velvexModelLoaded: false,
};
window.__SALEH_PORTFOLIO__ = state;

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const forceStatic = new URLSearchParams(window.location.search).get('static') === '1';

const heroCanvas = document.getElementById('hero-webgl-canvas') as HTMLCanvasElement | null;
const velvexCanvas = document.getElementById('velvex-webgl-canvas') as HTMLCanvasElement | null;
const heroStatus = document.getElementById('hero-stage-status');
const velvexStatus = document.getElementById('velvex-stage-status');

if (forceStatic) {
  document.body.classList.add('is-static-mode');
  heroStatus?.classList.add('is-hidden');
  velvexStatus?.classList.add('is-hidden');
} else {
  const heroStage = heroCanvas
    ? mountHeroBustStage(heroCanvas, prefersReducedMotion, {
        onLoaded: (ok) => {
          state.heroModelLoaded = ok;
          if (heroStatus) {
            heroStatus.textContent = ok ? '[ LIVE 3D ]' : '[ FALLBACK ]';
            if (ok) heroStatus.classList.add('is-hidden');
          }
        },
        onFrame: (count) => {
          state.heroFrames = count;
        },
        onError: (reason) => {
          state.initError = reason;
        },
      })
    : null;

  const velvexStage = velvexCanvas
    ? mountVelvexHoodieStage(velvexCanvas, prefersReducedMotion, {
        onLoaded: (ok) => {
          state.velvexModelLoaded = ok;
          if (velvexStatus) {
            velvexStatus.textContent = ok ? '[ LIVE 3D ]' : '[ FALLBACK ]';
            if (ok) velvexStatus.classList.add('is-hidden');
          }
        },
        onFrame: (count) => {
          state.velvexFrames = count;
        },
        onError: (reason) => {
          if (!state.initError) state.initError = reason;
        },
      })
    : null;

  if (heroStage || velvexStage) {
    state.webglActive = true;
    state.backend = heroStage?.backend ?? velvexStage?.backend ?? 'webgl2';
  } else {
    console.warn('[saleh-portfolio] WebGL unavailable; activating static mode:', state.initError);
    document.body.classList.add('is-static-mode');
    heroStatus?.classList.add('is-hidden');
    velvexStatus?.classList.add('is-hidden');
  }
}

// Smooth scrolling via Lenis (skipped for prefers-reduced-motion)
let lenis: Lenis | null = null;
if (!prefersReducedMotion) {
  lenis = new Lenis({
    duration: 0.95,
    smoothWheel: true,
    wheelMultiplier: 0.95,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });
  const rafLoop = (time: number) => {
    lenis?.raf(time);
    requestAnimationFrame(rafLoop);
  };
  requestAnimationFrame(rafLoop);
}

function scrollToTarget(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const offset = window.innerWidth < 1024 ? -56 : 0;
  if (lenis) {
    lenis.scrollTo(el, { duration: 0.85, offset });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }
}

document.querySelectorAll<HTMLElement>('[data-scroll-to]').forEach((el) => {
  el.addEventListener('click', (e) => {
    const id = el.dataset.scrollTo;
    if (!id) return;
    e.preventDefault();
    scrollToTarget(id);
  });
});

// Active navigation tracking via IntersectionObserver
const navButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-nav-station]'));
function setActiveNav(stationNum: string) {
  state.activeStation = stationNum;
  navButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.navStation === stationNum);
  });
}

const sectionEls = Array.from(document.querySelectorAll<HTMLElement>('[data-station-index]'));
const navObserver = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (visible.length > 0) {
      const idx = (visible[0].target as HTMLElement).dataset.stationIndex;
      if (idx) setActiveNav(idx);
    }
  },
  { rootMargin: '-18% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
);
sectionEls.forEach((sec) => navObserver.observe(sec));

// Mobile Navigation Drawer
const mobileDrawer = document.getElementById('mobile-drawer');
const menuOpenBtn = document.getElementById('menu-open-btn');
const menuCloseBtn = document.getElementById('menu-close-btn');
let lastFocusedBeforeMenu: HTMLElement | null = null;

function openMenu() {
  if (!mobileDrawer) return;
  lastFocusedBeforeMenu = document.activeElement as HTMLElement | null;
  mobileDrawer.classList.add('is-open');
  mobileDrawer.setAttribute('aria-hidden', 'false');
  menuOpenBtn?.setAttribute('aria-expanded', 'true');
  document.body.classList.add('is-locked');
  lenis?.stop();
  menuCloseBtn?.focus();
}

function closeMenu() {
  if (!mobileDrawer) return;
  mobileDrawer.classList.remove('is-open');
  mobileDrawer.setAttribute('aria-hidden', 'true');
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
    if (targetId) window.setTimeout(() => scrollToTarget(targetId), 70);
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

  if (modalMeta) modalMeta.textContent = `[${project.index}] // ${project.status}`;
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
      a.className = 'btn btn--ember-outline';
      a.textContent = project.liveLabel ?? 'OPEN LINK ↗';
      modalActions.appendChild(a);
    }

    const discussBtn = document.createElement('button');
    discussBtn.type = 'button';
    discussBtn.className = project.liveUrl ? 'btn btn--ghost' : 'btn btn--ember-outline';
    discussBtn.textContent = '> DISCUSS BUILD';
    discussBtn.addEventListener('click', () => {
      closeProjectModal();
      scrollToTarget('station-07');
    });
    modalActions.appendChild(discussBtn);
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

// Escape closes open drawer/modal
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (mobileDrawer?.classList.contains('is-open')) {
    closeMenu();
  } else if (modalBackdrop?.classList.contains('is-open')) {
    closeProjectModal();
  } else if (privacyBackdrop?.classList.contains('is-open')) {
    closePrivacyModal();
  }
});

// One-Click Copy Buttons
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

// Client-side Contact Form (validation + honeypot + mailto handoff)
const contactForm = document.getElementById('contact-form') as HTMLFormElement | null;
const formStatus = document.getElementById('form-status');

contactForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!contactForm || !formStatus) return;

  const data = new FormData(contactForm);
  if (String(data.get('website') ?? '').trim().length > 0) return;

  const name = String(data.get('name') ?? '').trim();
  const email = String(data.get('email') ?? '').trim();
  const message = String(data.get('message') ?? '').trim();

  if (!name || !email || !message) {
    formStatus.textContent = '> PLEASE FILL NAME, EMAIL, AND PROJECT BRIEF.';
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    formStatus.textContent = '> ENTER A VALID EMAIL ADDRESS.';
    return;
  }

  const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
  const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\nProject Brief:\n${message}`);
  formStatus.textContent = '> BRIEF READY — OPENING EMAIL CLIENT. REACHING OUT WITHIN 24HRS.';
  window.location.href = `mailto:${IDENTITY.email}?subject=${subject}&body=${body}`;
});
