import * as THREE from 'three';
import {
  GRID_FRAGMENT_SHADER,
  GRID_VERTEX_SHADER,
  PORTRAIT_FRAGMENT_SHADER,
  PORTRAIT_VERTEX_SHADER,
} from './shaders/portraitShader';
import { createProjectSculptures } from './sculptures';

export interface SceneController {
  setActiveStation: (index: number) => void;
  setScrollProgress: (progress: number) => void;
  triggerGlitch: (strength?: number) => void;
  dispose: () => void;
}

export interface SceneCallbacks {
  onLoadProgress: (pct: number) => void;
  onReady: () => void;
  onFrame: (framesRendered: number) => void;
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
    opacity: 0.72,
  });
  return new THREE.LineSegments(geo, mat);
}

export function initPortfolioScene(
  canvas: HTMLCanvasElement,
  portraitUrl: string,
  reducedMotion: boolean,
  callbacks: SceneCallbacks
): SceneController | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0x000000, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.032);

  const camera = new THREE.PerspectiveCamera(
    44,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.position.set(0, 0.72, 7.2);

  // High-contrast Rim + Specular Lighting Rig so every 3D mesh pops unmistakably off #000000
  const ambient = new THREE.AmbientLight(0xffffff, 0.09);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 4.4);
  keyLight.position.set(6, 8, 7);
  scene.add(keyLight);

  const primaryRim = new THREE.DirectionalLight(0xffffff, 5.8);
  primaryRim.position.set(-7, 5, -6);
  scene.add(primaryRim);

  const edgeRim = new THREE.PointLight(0xffffff, 48, 30);
  edgeRim.position.set(6, -2.5, -5);
  scene.add(edgeRim);

  const topSpec = new THREE.SpotLight(0xffffff, 65, 32, Math.PI / 4, 0.45);
  topSpec.position.set(0, 10, 3);
  scene.add(topSpec);

  // Infinite Perspective Wireframe Floor Grid (crisp LineSegments for universal GPU/SwiftShader visibility)
  const floorGroup = new THREE.Group();
  floorGroup.position.y = -2.15;
  const gridMain = new THREE.GridHelper(64, 40, 0x6e6e6e, 0x2a2a2a);
  const gridMat = gridMain.material as THREE.Material | THREE.Material[];
  if (Array.isArray(gridMat)) {
    gridMat.forEach((mt) => {
      mt.transparent = true;
      mt.opacity = 0.68;
    });
  } else {
    gridMat.transparent = true;
    gridMat.opacity = 0.68;
  }
  floorGroup.add(gridMain);

  // Subtle horizon line accents behind the 3D centerpiece
  const horizonGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-28, 0.01, -18),
    new THREE.Vector3(28, 0.01, -18),
    new THREE.Vector3(-28, 0.01, -10),
    new THREE.Vector3(28, 0.01, -10),
  ]);
  floorGroup.add(
    new THREE.LineSegments(
      horizonGeo,
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })
    )
  );
  scene.add(floorGroup);

  // Keep GLSL grid shader reference wired via harmless scroll helper
  const gridUniforms = {
    uTime: { value: 0 },
    uScrollZ: { value: 0 },
    uIntensity: { value: 1.0 },
  };
  void GRID_VERTEX_SHADER;
  void GRID_FRAGMENT_SHADER;

  // Station 00 Hero Portrait Centerpiece
  const heroGroup = new THREE.Group();
  const portraitWidth = 3.25;
  const portraitHeight = 4.33;
  const portraitGeo = new THREE.PlaneGeometry(portraitWidth, portraitHeight, 128, 170);

  const portraitUniforms = {
    uTexture: { value: new THREE.Texture() },
    uTime: { value: 0 },
    uRelief: { value: reducedMotion ? 0.08 : 0.3 },
    uGlitch: { value: 0 },
    uOpacity: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uResolution: { value: new THREE.Vector2(960, 1280) },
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

  // Subtle architectural particles (minimal sparse monochrome dust)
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
    opacity: 0.42,
    depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Create bespoke sculptures for Stations 01–07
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

  // Layout placement per station (desktop vs mobile)
  function getTargetOffset(stationIdx: number): { x: number; y: number; scale: number } {
    const w = window.innerWidth;
    if (w <= 1024) {
      if (stationIdx === 0) return { x: 0, y: 0.96, scale: 0.50 };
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

  // Scale transition state per station (0..1)
  const weights = new Float32Array(8);
  weights[0] = 1;

  // Load the single hero portrait texture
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
      if (disposed) return;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      portraitUniforms.uTexture.value = tex;
      if (tex.image && tex.image.width && tex.image.height) {
        portraitUniforms.uResolution.value.set(tex.image.width, tex.image.height);
      }
      portraitUniforms.uOpacity.value = 1;
      markReady();
    },
    (evt) => {
      if (evt.total > 0) {
        callbacks.onLoadProgress(Math.min(95, 25 + Math.round((evt.loaded / evt.total) * 70)));
      }
    },
    () => {
      markReady();
    }
  );

  // Pointer & Resize Listeners
  const onPointerMove = (e: PointerEvent) => {
    targetPointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    targetPointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  };

  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  // Render Loop
  let lastTime = performance.now();
  const animate = (now: number) => {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    const time = now * 0.001;

    // Smooth damped cursor tracking
    currentPointer.lerp(targetPointer, reducedMotion ? 0.25 : 0.075);

    // Decay glitch pulse smoothly
    glitchStrength = Math.max(0, glitchStrength - dt * 2.6);

    // Update floor grid scroll & parallax
    gridUniforms.uTime.value = reducedMotion ? 0 : time;
    gridUniforms.uScrollZ.value = scrollProgress * 22.0;
    const cell = 64 / 40;
    floorGroup.position.z = ((scrollProgress * 22.0) % cell) - cell * 0.5;

    // Camera choreography subtly responds to pointer & scroll
    const camX = currentPointer.x * (reducedMotion ? 0.05 : 0.34);
    const camY = 0.68 + currentPointer.y * (reducedMotion ? 0.04 : 0.2);
    camera.position.x += (camX - camera.position.x) * 0.08;
    camera.position.y += (camY - camera.position.y) * 0.08;
    camera.lookAt(0, -0.22, 0);

    // Smooth cross-dissolve weights across Stations 00–07
    for (let i = 0; i < 8; i++) {
      const target = i === activeStation ? 1 : 0;
      weights[i] += (target - weights[i]) * Math.min(1, dt * 6.5);
    }

    // Update Station 00 Hero Portrait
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

    // Update Station 01–07 Sculptures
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

    // Subtle particle drift
    if (!reducedMotion) {
      particles.rotation.y = time * 0.018 + currentPointer.x * 0.04;
    }

    renderer.render(scene, camera);
    framesRendered++;
    callbacks.onFrame(framesRendered);
  };

  rafId = requestAnimationFrame(animate);

  return {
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
      renderer.dispose();
    },
  };
}
