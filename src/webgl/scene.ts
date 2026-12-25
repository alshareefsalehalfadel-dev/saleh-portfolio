import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createProjectSculptures } from './sculptures';

export type WebGLBackend = 'webgl2' | 'webgl1' | 'static';

export interface SceneController {
  backend: Exclude<WebGLBackend, 'static'>;
  setActiveStation: (index: number) => void;
  setScrollProgress: (progress: number) => void;
  triggerGlitch: (strength?: number) => void;
  dispose: () => void;
}

export interface SceneCallbacks {
  onLoadProgress: (pct: number) => void;
  onReady: () => void;
  onFrame: (framesRendered: number) => void;
  onModelStatus?: (model: 'hero' | 'velvex', loaded: boolean) => void;
  onError?: (reason: string) => void;
}

const HERO_MODEL_URL = '/models/saleh-hero.glb';
const VELVEX_MODEL_URL = '/models/velvex-hoodie.glb';
const MAX_HERO_ORBIT_Y = Math.PI / 6; // ±30°
const MAX_HERO_ORBIT_X = 0.22;

function createResilientRenderer(canvas: HTMLCanvasElement): {
  renderer: THREE.WebGLRenderer | null;
  error: string | null;
} {
  let lastError: unknown = null;

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
    return { renderer, error: null };
  } catch (err) {
    lastError = err;
    console.warn('[saleh-portfolio] Primary WebGLRenderer init failed, retrying without antialias:', err);
  }

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
    return { renderer, error: null };
  } catch (err) {
    lastError = err;
    console.warn('[saleh-portfolio] Non-MSAA WebGLRenderer init failed, trying explicit context lookup:', err);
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
      console.error('[saleh-portfolio] WebGL genuinely unavailable on this browser/GPU:', reason);
      return { renderer: null, error: reason };
    }

    const renderer = new THREE.WebGLRenderer({
      canvas,
      context,
      antialias: false,
      alpha: false,
      failIfMajorPerformanceCaveat: false,
    });
    return { renderer, error: null };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error('[saleh-portfolio] Final WebGL fallback attempt failed:', err);
    return { renderer: null, error: reason };
  }
}

function normalizeAndCenter(root: THREE.Object3D, targetHeight: number): THREE.Object3D {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  root.position.sub(center);

  const wrapper = new THREE.Group();
  wrapper.add(root);

  const maxH = Math.max(size.y, 0.001);
  wrapper.scale.setScalar(targetHeight / maxH);
  return wrapper;
}

export function initPortfolioScene(
  canvas: HTMLCanvasElement,
  _portraitFallbackUrl: string,
  reducedMotion: boolean,
  callbacks: SceneCallbacks
): SceneController | null {
  const { renderer, error } = createResilientRenderer(canvas);
  if (!renderer) {
    callbacks.onError?.(error ?? 'WebGL unavailable');
    return null;
  }

  const backend: Exclude<WebGLBackend, 'static'> = renderer.capabilities.isWebGL2
    ? 'webgl2'
    : 'webgl1';

  let contextLost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    console.warn('[saleh-portfolio] WebGL context lost — awaiting restore.');
  };
  const onContextRestored = () => {
    contextLost = false;
    console.info('[saleh-portfolio] WebGL context restored.');
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);
  canvas.addEventListener('webglcontextrestored', onContextRestored, false);

  try {
    renderer.setClearColor(0x000000, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.38;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.028);

    const camera = new THREE.PerspectiveCamera(
      44,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      120
    );
    camera.position.set(0, 0.72, 7.2);

    // High-contrast monochrome studio lighting rig tailored for matte obsidian bust + Velvex hoodie
    const ambient = new THREE.AmbientLight(0xffffff, 0.14);
    scene.add(ambient);

    const frontFill = new THREE.DirectionalLight(0xffffff, 1.05);
    frontFill.position.set(0, 1.2, 6.8);
    scene.add(frontFill);

    const keyLight = new THREE.DirectionalLight(0xffffff, 5.2);
    keyLight.position.set(4.8, 6.4, 5.8);
    scene.add(keyLight);

    const primaryRim = new THREE.DirectionalLight(0xffffff, 8.2);
    primaryRim.position.set(-6.8, 4.8, -5.0);
    scene.add(primaryRim);

    const secondaryRim = new THREE.DirectionalLight(0xffffff, 5.8);
    secondaryRim.position.set(6.2, 3.6, -5.2);
    scene.add(secondaryRim);

    const edgeRim = new THREE.PointLight(0xffffff, 60, 34);
    edgeRim.position.set(5.8, -2.2, -4.2);
    scene.add(edgeRim);

    const topSpec = new THREE.SpotLight(0xffffff, 82, 36, Math.PI / 4, 0.42);
    topSpec.position.set(0, 9.5, 2.5);
    scene.add(topSpec);

    // Perspective Wireframe Floor Grid
    const floorGroup = new THREE.Group();
    floorGroup.position.y = -2.15;
    const gridMain = new THREE.GridHelper(64, 40, 0x8a8a8a, 0x3a3a3a);
    const gridMat = gridMain.material as THREE.Material | THREE.Material[];
    if (Array.isArray(gridMat)) {
      gridMat.forEach((mt) => {
        mt.transparent = true;
        mt.opacity = 0.76;
      });
    } else {
      gridMat.transparent = true;
      gridMat.opacity = 0.76;
    }
    floorGroup.add(gridMain);

    const horizonGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-28, 0.01, -18),
      new THREE.Vector3(28, 0.01, -18),
      new THREE.Vector3(-28, 0.01, -10),
      new THREE.Vector3(28, 0.01, -10),
    ]);
    floorGroup.add(
      new THREE.LineSegments(
        horizonGeo,
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })
      )
    );
    scene.add(floorGroup);

    // Station 00 Hero 3D Portrait GLB Container
    const heroGroup = new THREE.Group();
    heroGroup.name = 'station-00-hero-group';
    scene.add(heroGroup);

    // Minimal sparse monochrome dust particles
    const particleCount = 160;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 24;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.04,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Sculptures for Stations 01–07 (01 hosts real velvex-hoodie.glb)
    const sculptures = createProjectSculptures();
    const sculptureList = [
      null, // Station 00 = heroGroup
      sculptures.velvex,
      sculptures.syntech,
      sculptures.estate,
      sculptures.drone,
      sculptures.minigpt,
      sculptures.about,
      sculptures.contact,
    ];

    sculptureList.forEach((s) => {
      if (s) {
        s.group.visible = false;
        s.group.scale.setScalar(0.001);
        scene.add(s.group);
      }
    });

    function getTargetOffset(stationIdx: number): { x: number; y: number; scale: number } {
      const w = window.innerWidth;
      if (w <= 1024) {
        if (stationIdx === 0) return { x: 0, y: 1.08, scale: 0.58 };
        if (stationIdx >= 6) return { x: 0, y: 0.45, scale: 0.68 };
        if (stationIdx === 1) return { x: 0, y: 1.65, scale: 0.44 };
        return { x: 0, y: 1.62, scale: 0.34 };
      }
      if (stationIdx === 0) return { x: 1.94, y: 0.08, scale: 1.0 };
      if (stationIdx === 1) return { x: 2.22, y: 0.12, scale: 1.0 };
      if (stationIdx === 2) return { x: -2.08, y: 0.1, scale: 0.78 };
      if (stationIdx === 3) return { x: 2.2, y: 0.08, scale: 0.86 };
      if (stationIdx === 4) return { x: -2.12, y: 0.22, scale: 0.78 };
      if (stationIdx === 5) return { x: 2.2, y: 0.12, scale: 0.84 };
      if (stationIdx === 6) return { x: 0.0, y: 0.2, scale: 1.38 };
      return { x: 0.0, y: 0.25, scale: 1.28 };
    }

    let activeStation = 0;
    let scrollProgress = 0;
    let glitchStrength = 0;
    let framesRendered = 0;
    let disposed = false;
    let rafId = 0;

    const targetPointer = new THREE.Vector2(0, 0);
    const currentPointer = new THREE.Vector2(0, 0);

    const heroTargetPos = getTargetOffset(0);
    heroGroup.position.set(heroTargetPos.x, heroTargetPos.y, 0);
    heroGroup.scale.setScalar(heroTargetPos.scale);

    const weights = new Float32Array(8);
    weights[0] = 1;

    // Load both uncompressed GLB assets via GLTFLoader (no Draco decoder needed)
    const gltfLoader = new GLTFLoader();
    let heroLoadedPct = 0;
    let velvexLoadedPct = 0;
    let readyFired = false;

    const reportCombinedProgress = () => {
      callbacks.onLoadProgress(Math.round(heroLoadedPct * 0.65 + velvexLoadedPct * 0.35));
    };

    const markReady = () => {
      if (readyFired || disposed) return;
      readyFired = true;
      callbacks.onLoadProgress(100);
      if (!reducedMotion) {
        glitchStrength = 0.45;
      }
      callbacks.onReady();
    };

    // 1. Load Station [00] Sculpted Chest-Up Obsidian Bust GLB
    gltfLoader.load(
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

        const normalizedHero = normalizeAndCenter(root, 3.65);
        heroGroup.add(normalizedHero);
        heroLoadedPct = 100;
        reportCombinedProgress();
        callbacks.onModelStatus?.('hero', true);
        markReady();
      },
      (evt) => {
        if (evt.total > 0) {
          heroLoadedPct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
          reportCombinedProgress();
        }
      },
      (loadErr) => {
        console.error('[saleh-portfolio] Failed to load saleh-hero.glb:', loadErr);
        callbacks.onModelStatus?.('hero', false);
        heroLoadedPct = 100;
        markReady();
      }
    );

    // 2. Load Station [01] Real Velvex 3D Hoodie GLB (38k-tri garment)
    const velvexAnchor = sculptures.velvex.group.getObjectByName('velvex-model-anchor');
    gltfLoader.load(
      VELVEX_MODEL_URL,
      (gltf) => {
        if (disposed || !velvexAnchor) return;
        const root = gltf.scene;

        const obsidianFabric = new THREE.MeshStandardMaterial({
          color: 0x1e1e1e,
          roughness: 0.48,
          metalness: 0.22,
          side: THREE.DoubleSide,
        });

        root.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          const meshName = child.name.toLowerCase();
          const rawMats = Array.isArray(child.material) ? child.material : [child.material];
          const matNames = rawMats.map((m) => (m?.name ?? '').toLowerCase()).join(' ');
          const isPrint =
            meshName.includes('print') ||
            meshName.includes('decal') ||
            matNames.includes('print') ||
            matNames.includes('decal');

          if (isPrint) {
            child.visible = false;
            return;
          }

          if (child.geometry.getAttribute('color')) {
            child.geometry.deleteAttribute('color');
          }
          child.material = obsidianFabric;
        });

        const normalizedHoodie = normalizeAndCenter(root, 3.25);
        velvexAnchor.add(normalizedHoodie);
        velvexLoadedPct = 100;
        reportCombinedProgress();
        callbacks.onModelStatus?.('velvex', true);
      },
      (evt) => {
        if (evt.total > 0) {
          velvexLoadedPct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
          reportCombinedProgress();
        }
      },
      (loadErr) => {
        console.error('[saleh-portfolio] Failed to load velvex-hoodie.glb:', loadErr);
        callbacks.onModelStatus?.('velvex', false);
      }
    );

    const onPointerMove = (e: PointerEvent) => {
      targetPointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      targetPointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    };

    const onResize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let lastTime = performance.now();
    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      if (contextLost) return;

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      const time = now * 0.001;

      currentPointer.lerp(targetPointer, reducedMotion ? 0.25 : 0.075);
      glitchStrength = Math.max(0, glitchStrength - dt * 2.4);

      const cell = 64 / 40;
      floorGroup.position.z = ((scrollProgress * 22.0) % cell) - cell * 0.5;

      const camX = currentPointer.x * (reducedMotion ? 0.05 : 0.3);
      const camY = 0.68 + currentPointer.y * (reducedMotion ? 0.04 : 0.18);
      camera.position.x += (camX - camera.position.x) * 0.08;
      camera.position.y += (camY - camera.position.y) * 0.08;
      camera.lookAt(0, -0.18, 0);

      for (let i = 0; i < 8; i++) {
        const target = i === activeStation ? 1 : 0;
        weights[i] += (target - weights[i]) * Math.min(1, dt * 7.5);
      }

      const heroW = weights[0];
      const heroOff = getTargetOffset(0);
      heroGroup.visible = heroW > 0.015;
      if (heroGroup.visible) {
        heroGroup.position.x += (heroOff.x - heroGroup.position.x) * 0.1;
        heroGroup.position.y += (heroOff.y - heroGroup.position.y) * 0.1;
        heroGroup.scale.setScalar(heroOff.scale * (0.92 + 0.08 * heroW));

        // Smooth ±30° cursor orbit + gentle scroll-linked yaw handoff into Station [01]
        const scrollTwist = Math.min(1, scrollProgress * 6.5) * 0.48;
        const targetRotY = THREE.MathUtils.clamp(
          currentPointer.x * MAX_HERO_ORBIT_Y + scrollTwist + (reducedMotion ? 0 : Math.sin(time * 0.42) * 0.08),
          -MAX_HERO_ORBIT_Y - 0.35,
          MAX_HERO_ORBIT_Y + 0.55
        );
        const targetRotX = THREE.MathUtils.clamp(
          -currentPointer.y * MAX_HERO_ORBIT_X,
          -MAX_HERO_ORBIT_X,
          MAX_HERO_ORBIT_X
        );
        heroGroup.rotation.y += (targetRotY - heroGroup.rotation.y) * 0.1;
        heroGroup.rotation.x += (targetRotX - heroGroup.rotation.x) * 0.1;
      }

      for (let i = 1; i < 8; i++) {
        const bundle = sculptureList[i];
        if (!bundle) continue;
        const w = weights[i];
        bundle.group.visible = w > 0.015;
        if (bundle.group.visible) {
          const off = getTargetOffset(i);
          bundle.group.position.x += (off.x - bundle.group.position.x) * 0.1;
          bundle.group.position.y += (off.y - bundle.group.position.y) * 0.1;
          bundle.group.scale.setScalar(off.scale * (0.7 + 0.3 * w));
          bundle.update(reducedMotion ? 0.4 : time, reducedMotion ? 0 : dt, currentPointer);
        }
      }

      if (!reducedMotion) {
        particles.rotation.y = time * 0.018 + currentPointer.x * 0.04;
      }

      renderer.render(scene, camera);
      framesRendered++;
      callbacks.onFrame(framesRendered);
    };

    rafId = requestAnimationFrame(animate);

    return {
      backend,
      setActiveStation: (index: number) => {
        const clamped = Math.max(0, Math.min(7, index));
        if (clamped !== activeStation) {
          activeStation = clamped;
          if (!reducedMotion) {
            glitchStrength = 0.55;
          }
        }
      },
      setScrollProgress: (progress: number) => {
        scrollProgress = Math.max(0, Math.min(1, progress));
      },
      triggerGlitch: (strength = 0.45) => {
        if (!reducedMotion) {
          glitchStrength = Math.max(glitchStrength, strength);
        }
      },
      dispose: () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.dispose();
      },
    };
  } catch (setupErr) {
    const reason = setupErr instanceof Error ? setupErr.message : String(setupErr);
    console.error('[saleh-portfolio] Scene setup failed:', setupErr);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    renderer.dispose();
    callbacks.onError?.(reason);
    return null;
  }
}
