import * as THREE from 'three';
import {
  PORTRAIT_FRAGMENT_SHADER,
  PORTRAIT_VERTEX_SHADER,
} from './shaders/portraitShader';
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
  onError?: (reason: string) => void;
}

function createPlaceholderTexture(): THREE.DataTexture {
  const data = new Uint8Array([0, 0, 0, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createResilientRenderer(canvas: HTMLCanvasElement): {
  renderer: THREE.WebGLRenderer | null;
  error: string | null;
} {
  let lastError: unknown = null;

  // Attempt 1: default powerPreference + explicit failIfMajorPerformanceCaveat: false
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

  // Attempt 2: disable antialias for constrained/integrated GPUs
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

  // Attempt 3: explicit WebGL2 -> WebGL1 context acquisition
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

function buildPortraitBrackets(width: number, height: number): THREE.LineSegments {
  const hw = width * 0.56;
  const hh = height * 0.54;
  const c = 0.36;
  const z = 0.08;

  const pts = [
    // Top-left L
    new THREE.Vector3(-hw, hh, z), new THREE.Vector3(-hw + c, hh, z),
    new THREE.Vector3(-hw, hh, z), new THREE.Vector3(-hw, hh - c, z),
    // Top-right L
    new THREE.Vector3(hw, hh, z), new THREE.Vector3(hw - c, hh, z),
    new THREE.Vector3(hw, hh, z), new THREE.Vector3(hw, hh - c, z),
    // Bottom-left L
    new THREE.Vector3(-hw, -hh, z), new THREE.Vector3(-hw + c, -hh, z),
    new THREE.Vector3(-hw, -hh, z), new THREE.Vector3(-hw, -hh + c, z),
    // Bottom-right L
    new THREE.Vector3(hw, -hh, z), new THREE.Vector3(hw - c, -hh, z),
    new THREE.Vector3(hw, -hh, z), new THREE.Vector3(hw, -hh + c, z),

    // Back depth frame corners
    new THREE.Vector3(-hw, hh, -0.35), new THREE.Vector3(-hw, hh, z),
    new THREE.Vector3(hw, hh, -0.35), new THREE.Vector3(hw, hh, z),
    new THREE.Vector3(-hw, -hh, -0.35), new THREE.Vector3(-hw, -hh, z),
    new THREE.Vector3(hw, -hh, -0.35), new THREE.Vector3(hw, -hh, z),

    // Subtle horizontal crosshair ticks on left/right center
    new THREE.Vector3(-hw - 0.18, 0, z), new THREE.Vector3(-hw + 0.14, 0, z),
    new THREE.Vector3(hw - 0.14, 0, z), new THREE.Vector3(hw + 0.18, 0, z),
  ];

  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
  });
  return new THREE.LineSegments(geo, mat);
}

export function initPortfolioScene(
  canvas: HTMLCanvasElement,
  portraitUrl: string,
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
    renderer.toneMappingExposure = 1.32;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.03);

    const camera = new THREE.PerspectiveCamera(
      44,
      Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight),
      0.1,
      120
    );
    camera.position.set(0, 0.72, 7.2);

    // High-contrast 4-point Rim + Specular Lighting Rig so every 3D mesh pops off #000000
    const ambient = new THREE.AmbientLight(0xffffff, 0.14);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 4.8);
    keyLight.position.set(6, 8, 7);
    scene.add(keyLight);

    const primaryRim = new THREE.DirectionalLight(0xffffff, 6.2);
    primaryRim.position.set(-7, 5, -6);
    scene.add(primaryRim);

    const edgeRim = new THREE.PointLight(0xffffff, 55, 32);
    edgeRim.position.set(6, -2.5, -5);
    scene.add(edgeRim);

    const topSpec = new THREE.SpotLight(0xffffff, 72, 34, Math.PI / 4, 0.45);
    topSpec.position.set(0, 10, 3);
    scene.add(topSpec);

    // Perspective Wireframe Floor Grid (crisp LineSegments for universal GPU/SwiftShader visibility)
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

    // Station 00 Hero Portrait Centerpiece (exact 3:4 ratio matching 810x1080 hero-portrait.jpg)
    const heroGroup = new THREE.Group();
    const portraitWidth = 3.24;
    const portraitHeight = 4.32;
    const portraitGeo = new THREE.PlaneGeometry(portraitWidth, portraitHeight, 96, 128);
    const placeholderTex = createPlaceholderTexture();

    const portraitUniforms = {
      uTexture: { value: placeholderTex as THREE.Texture },
      uTime: { value: 0 },
      uRelief: { value: reducedMotion ? 0.08 : 0.32 },
      uGlitch: { value: 0 },
      uOpacity: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(810, 1080) },
    };

    const portraitMat = new THREE.ShaderMaterial({
      vertexShader: PORTRAIT_VERTEX_SHADER,
      fragmentShader: PORTRAIT_FRAGMENT_SHADER,
      uniforms: portraitUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const portraitMesh = new THREE.Mesh(portraitGeo, portraitMat);
    heroGroup.add(portraitMesh);

    const brackets = buildPortraitBrackets(portraitWidth, portraitHeight);
    heroGroup.add(brackets);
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

    // Bespoke sculptures for Stations 01–07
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
        if (stationIdx === 0) return { x: 0, y: 0.96, scale: 0.5 };
        if (stationIdx >= 6) return { x: 0, y: 0.45, scale: 0.68 };
        return { x: 0, y: 1.62, scale: 0.34 };
      }
      if (stationIdx === 0) return { x: 1.98, y: 0.14, scale: 1.0 };
      if (stationIdx === 1) return { x: 2.25, y: 0.1, scale: 0.86 };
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

    // Load the single hero portrait texture with WebGL1 + WebGL2 safe NPOT flags
    callbacks.onLoadProgress(25);
    const loader = new THREE.TextureLoader();
    let readyFired = false;

    const markReady = () => {
      if (readyFired || disposed) return;
      readyFired = true;
      callbacks.onLoadProgress(100);
      if (!reducedMotion) {
        glitchStrength = 0.72;
      }
      callbacks.onReady();
    };

    loader.load(
      portraitUrl,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;

        portraitUniforms.uTexture.value = tex;
        placeholderTex.dispose();

        if (tex.image && tex.image.width && tex.image.height) {
          portraitUniforms.uResolution.value.set(tex.image.width, tex.image.height);
          const aspect = tex.image.width / tex.image.height;
          portraitMesh.scale.set((portraitHeight * aspect) / portraitWidth, 1, 1);
        }
        portraitUniforms.uOpacity.value = 1;
        markReady();
      },
      (evt) => {
        if (evt.total > 0) {
          callbacks.onLoadProgress(Math.min(95, 25 + Math.round((evt.loaded / evt.total) * 70)));
        }
      },
      (loadErr) => {
        console.error('[saleh-portfolio] Failed to load hero portrait texture:', loadErr);
        markReady();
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
      glitchStrength = Math.max(0, glitchStrength - dt * 2.6);

      const cell = 64 / 40;
      floorGroup.position.z = ((scrollProgress * 22.0) % cell) - cell * 0.5;

      const camX = currentPointer.x * (reducedMotion ? 0.05 : 0.34);
      const camY = 0.68 + currentPointer.y * (reducedMotion ? 0.04 : 0.2);
      camera.position.x += (camX - camera.position.x) * 0.08;
      camera.position.y += (camY - camera.position.y) * 0.08;
      camera.lookAt(0, -0.22, 0);

      for (let i = 0; i < 8; i++) {
        const target = i === activeStation ? 1 : 0;
        weights[i] += (target - weights[i]) * Math.min(1, dt * 7.5);
      }

      const heroW = weights[0];
      const heroOff = getTargetOffset(0);
      heroGroup.visible = heroW > 0.015;
      if (heroGroup.visible) {
        portraitUniforms.uTime.value = time;
        portraitUniforms.uGlitch.value = reducedMotion ? 0 : glitchStrength;
        portraitUniforms.uOpacity.value = heroW;
        portraitUniforms.uPointer.value.copy(currentPointer);

        heroGroup.position.x += (heroOff.x - heroGroup.position.x) * 0.1;
        heroGroup.position.y += (heroOff.y - heroGroup.position.y) * 0.1;
        heroGroup.scale.setScalar(heroOff.scale * (0.92 + 0.08 * heroW));
        heroGroup.rotation.y = currentPointer.x * (reducedMotion ? 0.03 : 0.2);
        heroGroup.rotation.x = -currentPointer.y * (reducedMotion ? 0.02 : 0.1);
      }

      for (let i = 1; i < 8; i++) {
        const bundle = sculptureList[i];
        if (!bundle) continue;
        const w = weights[i];
        bundle.group.visible = w > 0.015;
        if (bundle.group.visible) {
          const off = getTargetOffset(i);
          const bob = reducedMotion
            ? 0
            : i === 1
              ? Math.sin(time * 0.9) * 0.08
              : i === 4
                ? Math.sin(time * 1.4) * 0.12
                : 0;
          bundle.group.position.x += (off.x - bundle.group.position.x) * 0.1;
          bundle.group.position.y += (off.y + bob - bundle.group.position.y) * 0.1;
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
            glitchStrength = 0.65;
          }
        }
      },
      setScrollProgress: (progress: number) => {
        scrollProgress = Math.max(0, Math.min(1, progress));
      },
      triggerGlitch: (strength = 0.55) => {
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
