import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type WebGLBackend = 'webgl2' | 'webgl1' | 'static';

export interface StageHandle {
  backend: Exclude<WebGLBackend, 'static'>;
  dispose: () => void;
}

export interface StageCallbacks {
  onLoaded?: (ok: boolean) => void;
  onFrame?: (count: number) => void;
  onError?: (reason: string) => void;
}

const HERO_MODEL_URL = '/models/saleh-hero.glb';
const VELVEX_MODEL_URL = '/models/velvex-hoodie.glb';
const STAGE_BG = 0x0b0b0c;

function createResilientRenderer(canvas: HTMLCanvasElement): {
  renderer: THREE.WebGLRenderer | null;
  error: string | null;
} {
  let lastError: unknown = null;

  try {
    return {
      renderer: new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      }),
      error: null,
    };
  } catch (err) {
    lastError = err;
    console.warn('[saleh-portfolio] Primary WebGL init failed, retrying without antialias:', err);
  }

  try {
    return {
      renderer: new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      }),
      error: null,
    };
  } catch (err) {
    lastError = err;
    console.warn('[saleh-portfolio] Non-MSAA WebGL init failed, trying explicit context:', err);
  }

  try {
    const context =
      canvas.getContext('webgl2', {
        antialias: false,
        alpha: false,
        failIfMajorPerformanceCaveat: false,
      }) ||
      canvas.getContext('webgl', {
        antialias: false,
        alpha: false,
        failIfMajorPerformanceCaveat: false,
      });

    if (!context) {
      const reason = lastError instanceof Error ? lastError.message : 'WebGL context returned null';
      console.error('[saleh-portfolio] WebGL genuinely unavailable:', reason);
      return { renderer: null, error: reason };
    }

    return {
      renderer: new THREE.WebGLRenderer({
        canvas,
        context,
        antialias: false,
        alpha: false,
        failIfMajorPerformanceCaveat: false,
      }),
      error: null,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error('[saleh-portfolio] Final WebGL fallback failed:', err);
    return { renderer: null, error: reason };
  }
}

function normalizeAndCenter(root: THREE.Object3D, targetHeight: number): THREE.Group {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);

  const wrapper = new THREE.Group();
  wrapper.add(root);
  wrapper.scale.setScalar(targetHeight / Math.max(size.y, 0.001));
  return wrapper;
}

function observeCanvasSize(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera
): ResizeObserver {
  const update = () => {
    const parent = canvas.parentElement;
    const w = Math.max(1, parent?.clientWidth ?? canvas.clientWidth ?? 320);
    const h = Math.max(1, parent?.clientHeight ?? canvas.clientHeight ?? 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  };
  update();
  const ro = new ResizeObserver(update);
  if (canvas.parentElement) ro.observe(canvas.parentElement);
  return ro;
}

export function mountHeroBustStage(
  canvas: HTMLCanvasElement,
  reducedMotion: boolean,
  callbacks: StageCallbacks
): StageHandle | null {
  const { renderer, error } = createResilientRenderer(canvas);
  if (!renderer) {
    callbacks.onError?.(error ?? 'WebGL unavailable');
    return null;
  }

  const backend: Exclude<WebGLBackend, 'static'> = renderer.capabilities.isWebGL2
    ? 'webgl2'
    : 'webgl1';

  let contextLost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
  };
  const onRestored = () => {
    contextLost = false;
  };
  canvas.addEventListener('webglcontextlost', onLost, false);
  canvas.addEventListener('webglcontextrestored', onRestored, false);

  renderer.setClearColor(STAGE_BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(STAGE_BG);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
  camera.position.set(0, 0.08, 4.35);
  camera.lookAt(0, 0.02, 0);

  // Studio Lighting: Crisp White Key + Dramatic #ff4d00 Ember Orange Secondary Rim
  scene.add(new THREE.AmbientLight(0xffffff, 0.16));

  const frontFill = new THREE.DirectionalLight(0xffffff, 1.15);
  frontFill.position.set(0, 0.8, 5.5);
  scene.add(frontFill);

  const keyLight = new THREE.DirectionalLight(0xffffff, 5.2);
  keyLight.position.set(4.2, 5.5, 5.0);
  scene.add(keyLight);

  const primaryRim = new THREE.DirectionalLight(0xffffff, 7.6);
  primaryRim.position.set(-6.0, 4.2, -4.5);
  scene.add(primaryRim);

  // Ember Orange (#ff4d00) dramatic sculptural secondary rim light
  const emberRim = new THREE.DirectionalLight(0xff4d00, 7.2);
  emberRim.position.set(5.8, 2.0, -4.4);
  scene.add(emberRim);

  const emberFill = new THREE.PointLight(0xff4d00, 36, 18);
  emberFill.position.set(3.6, -1.0, -3.2);
  scene.add(emberFill);

  const topSpec = new THREE.SpotLight(0xffffff, 68, 28, Math.PI / 4, 0.45);
  topSpec.position.set(0, 8.5, 1.8);
  scene.add(topSpec);

  const heroPivot = new THREE.Group();
  scene.add(heroPivot);

  const ro = observeCanvasSize(canvas, renderer, camera);

  let disposed = false;
  let visible = true;
  let rafId = 0;
  let frames = 0;

  const targetPtr = new THREE.Vector2(0, 0);
  const currentPtr = new THREE.Vector2(0, 0);

  const onPointerMove = (e: PointerEvent) => {
    targetPtr.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    targetPtr.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    },
    { threshold: 0.02 }
  );
  io.observe(canvas);

  const loader = new GLTFLoader();
  loader.load(
    HERO_MODEL_URL,
    (gltf) => {
      if (disposed) return;
      const root = gltf.scene;
      root.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.castShadow = false;
        child.receiveShadow = false;
        if (child.name.toLowerCase().includes('lens')) {
          child.material = new THREE.MeshStandardMaterial({
            color: 0x050507,
            roughness: 0.08,
            metalness: 0.28,
            transparent: true,
            opacity: 0.38,
            side: THREE.DoubleSide,
          });
        } else if (child.name.toLowerCase().includes('glasses')) {
          child.material = new THREE.MeshStandardMaterial({
            color: 0x070709,
            roughness: 0.24,
            metalness: 0.85,
          });
        } else {
          child.material = new THREE.MeshStandardMaterial({
            color: 0x121214,
            roughness: 0.72,
            metalness: 0.15,
            side: THREE.FrontSide,
          });
        }
      });

      heroPivot.add(normalizeAndCenter(root, 2.92));
      callbacks.onLoaded?.(true);
    },
    undefined,
    (err) => {
      console.error('[saleh-portfolio] Failed to load saleh-hero.glb:', err);
      callbacks.onLoaded?.(false);
    }
  );

  const animate = (now: number) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (contextLost || !visible) return;

    const time = now * 0.001;
    currentPtr.lerp(targetPtr, reducedMotion ? 0.25 : 0.08);

    const maxYaw = Math.PI / 6.8; // ~±26°
    const maxPitch = 0.19; // ~±11°
    const sway = reducedMotion ? 0 : Math.sin(time * 0.45) * 0.08;
    heroPivot.rotation.y = THREE.MathUtils.clamp(currentPtr.x * maxYaw + sway, -0.52, 0.52);
    heroPivot.rotation.x = THREE.MathUtils.clamp(-currentPtr.y * maxPitch, -maxPitch, maxPitch);

    renderer.render(scene, camera);
    frames++;
    callbacks.onFrame?.(frames);
  };
  rafId = requestAnimationFrame(animate);

  return {
    backend,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      renderer.dispose();
    },
  };
}

export function mountVelvexHoodieStage(
  canvas: HTMLCanvasElement,
  reducedMotion: boolean,
  callbacks: StageCallbacks
): StageHandle | null {
  const { renderer, error } = createResilientRenderer(canvas);
  if (!renderer) {
    callbacks.onError?.(error ?? 'WebGL unavailable');
    return null;
  }

  const backend: Exclude<WebGLBackend, 'static'> = renderer.capabilities.isWebGL2
    ? 'webgl2'
    : 'webgl1';

  let contextLost = false;
  const onLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
  };
  const onRestored = () => {
    contextLost = false;
  };
  canvas.addEventListener('webglcontextlost', onLost, false);
  canvas.addEventListener('webglcontextrestored', onRestored, false);

  renderer.setClearColor(STAGE_BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(STAGE_BG);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
  camera.position.set(0, 0.04, 4.75);
  camera.lookAt(0, 0, 0);

  // Studio Hoodie Lighting: White Key + White Back-Left Rim + Subtle #ff4d00 Ember Rim
  scene.add(new THREE.AmbientLight(0xffffff, 0.16));

  const frontFill = new THREE.DirectionalLight(0xffffff, 1.25);
  frontFill.position.set(0, 1.2, 6.0);
  scene.add(frontFill);

  const keyLight = new THREE.DirectionalLight(0xffffff, 5.0);
  keyLight.position.set(4.5, 6.2, 5.2);
  scene.add(keyLight);

  const primaryRim = new THREE.DirectionalLight(0xffffff, 7.2);
  primaryRim.position.set(-6.5, 4.5, -5.0);
  scene.add(primaryRim);

  const emberRim = new THREE.DirectionalLight(0xff4d00, 5.0);
  emberRim.position.set(5.5, 1.6, -4.8);
  scene.add(emberRim);

  const hoodiePivot = new THREE.Group();
  scene.add(hoodiePivot);

  const ro = observeCanvasSize(canvas, renderer, camera);

  let disposed = false;
  let visible = false;
  let rafId = 0;
  let frames = 0;

  let dragging = false;
  let lastX = 0;
  let dragYaw = 0;
  let hoverX = 0;

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (dragging) {
      dragYaw += (e.clientX - lastX) * 0.011;
      lastX = e.clientX;
    } else {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0) {
        hoverX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      }
    }
  };
  const onPointerUp = (e: PointerEvent) => {
    dragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    },
    { threshold: 0.02 }
  );
  io.observe(canvas);

  const loader = new GLTFLoader();
  loader.load(
    VELVEX_MODEL_URL,
    (gltf) => {
      if (disposed) return;
      const root = gltf.scene;
      const obsidianFabric = new THREE.MeshStandardMaterial({
        color: 0x1d1d20,
        roughness: 0.5,
        metalness: 0.18,
        side: THREE.DoubleSide,
      });

      root.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const meshName = child.name.toLowerCase();
        const rawMats = Array.isArray(child.material) ? child.material : [child.material];
        const matNames = rawMats.map((m) => (m?.name ?? '').toLowerCase()).join(' ');
        if (
          meshName.includes('print') ||
          meshName.includes('decal') ||
          matNames.includes('print') ||
          matNames.includes('decal')
        ) {
          child.visible = false;
          return;
        }
        if (child.geometry.getAttribute('color')) {
          child.geometry.deleteAttribute('color');
        }
        child.material = obsidianFabric;
      });

      hoodiePivot.add(normalizeAndCenter(root, 2.85));
      // Render 1 initial frame immediately so thumbnail is ready before scroll
      renderer.render(scene, camera);
      callbacks.onLoaded?.(true);
    },
    undefined,
    (err) => {
      console.error('[saleh-portfolio] Failed to load velvex-hoodie.glb:', err);
      callbacks.onLoaded?.(false);
    }
  );

  let smoothYaw = 0;
  const animate = (now: number) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    if (contextLost || !visible) return;

    const time = now * 0.001;
    const idleYaw = reducedMotion ? 0 : Math.sin(time * 0.42) * 0.34;
    const targetYaw = dragYaw + idleYaw + hoverX * 0.18;
    smoothYaw += (targetYaw - smoothYaw) * 0.09;
    hoodiePivot.rotation.y = smoothYaw;
    hoodiePivot.position.y = reducedMotion ? 0 : Math.sin(time * 0.85) * 0.04;

    renderer.render(scene, camera);
    frames++;
    callbacks.onFrame?.(frames);
  };
  rafId = requestAnimationFrame(animate);

  return {
    backend,
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      renderer.dispose();
    },
  };
}
