import * as THREE from 'three';

export interface SculptureBundle {
  group: THREE.Group;
  update: (time: number, dt: number, pointer: THREE.Vector2) => void;
}

function createMaterials() {
  const obsidian = new THREE.MeshStandardMaterial({
    color: 0x0c0c0c,
    metalness: 0.94,
    roughness: 0.18,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xf0f0f0,
    metalness: 0.96,
    roughness: 0.1,
  });

  const satinWhite = new THREE.MeshStandardMaterial({
    color: 0xd9d9d9,
    metalness: 0.35,
    roughness: 0.32,
  });

  const wireBright = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.86,
  });

  const wireSubtle = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
  });

  return { obsidian, chrome, satinWhite, wireBright, wireSubtle };
}

function addEdges(
  mesh: THREE.Mesh,
  material: THREE.LineBasicMaterial,
  thresholdAngle = 12
): THREE.LineSegments {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(edges, material);
  mesh.add(line);
  return line;
}

function buildVelvexSculpture(m: ReturnType<typeof createMaterials>): SculptureBundle {
  const group = new THREE.Group();

  // Faceted garment / hoodie torso silhouette via LatheGeometry
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -1.65),
    new THREE.Vector2(0.82, -1.6),
    new THREE.Vector2(0.92, -1.1),
    new THREE.Vector2(0.86, -0.3),
    new THREE.Vector2(1.08, 0.45),
    new THREE.Vector2(1.16, 0.85),
    new THREE.Vector2(0.76, 1.08),
    new THREE.Vector2(0.42, 1.16),
    new THREE.Vector2(0.56, 1.56),
    new THREE.Vector2(0.26, 1.72),
    new THREE.Vector2(0.01, 1.62),
  ];

  const torsoGeo = new THREE.LatheGeometry(pts, 20);
  // Subtle drape/fold modulation
  const pos = torsoGeo.attributes.position as THREE.BufferAttribute;
  // Flatten torso for crisp front silhouette
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const fold = Math.sin(Math.atan2(z, x) * 6.0 + y * 1.4) * 0.035;
    pos.setX(i, x * 1.16 + fold * 0.35);
    pos.setZ(i, z * 0.46 + fold);
  }
  torsoGeo.computeVertexNormals();

  const torsoMesh = new THREE.Mesh(torsoGeo, m.obsidian);
  group.add(torsoMesh);

  const wireCage = new THREE.LineSegments(new THREE.WireframeGeometry(torsoGeo), m.wireSubtle);
  wireCage.scale.setScalar(1.03);
  group.add(wireCage);

  // Cleanly attached sleeves hanging down from shoulder seams
  const sleeveGeo = new THREE.CylinderGeometry(0.25, 0.31, 1.55, 10, 3);
  const leftSleeve = new THREE.Mesh(sleeveGeo, m.obsidian);
  leftSleeve.position.set(-1.32, 0.06, -0.04);
  leftSleeve.rotation.z = -0.22;
  addEdges(leftSleeve, m.wireBright, 20);
  group.add(leftSleeve);

  const rightSleeve = new THREE.Mesh(sleeveGeo, m.obsidian);
  rightSleeve.position.set(1.32, 0.06, -0.04);
  rightSleeve.rotation.z = 0.22;
  addEdges(rightSleeve, m.wireBright, 20);
  group.add(rightSleeve);

  // Dual orbiting measurement rings
  const ring1Geo = new THREE.TorusGeometry(2.15, 0.018, 8, 96);
  const ring1 = new THREE.Mesh(ring1Geo, m.chrome);
  ring1.rotation.x = Math.PI * 0.42;
  group.add(ring1);

  const ring2Geo = new THREE.TorusGeometry(2.55, 0.012, 8, 96);
  const ring2 = new THREE.Mesh(ring2Geo, m.satinWhite);
  ring2.rotation.x = -Math.PI * 0.34;
  ring2.rotation.y = 0.4;
  group.add(ring2);

  // Chest badge frame
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.08), m.chrome);
  badge.position.set(0, 0.32, 0.56);
  group.add(badge);

  return {
    group,
    update: (time, _dt, pointer) => {
      // Gentle front-facing oscillation so the hoodie silhouette stays iconic
      group.rotation.y = Math.sin(time * 0.45) * 0.38 + pointer.x * 0.35;
      group.rotation.x = pointer.y * 0.14;
      ring1.rotation.z = time * 0.38;
      ring2.rotation.z = -time * 0.24;
      group.position.y = Math.sin(time * 0.9) * 0.08;
    },
  };
}

function buildSyntechSculpture(m: ReturnType<typeof createMaterials>): SculptureBundle {
  const group = new THREE.Group();

  // Outer machined wireframe containment cube
  const cubeGeo = new THREE.BoxGeometry(3.0, 3.0, 3.0);
  const cubeWire = new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo), m.wireBright);
  group.add(cubeWire);

  // Corner chrome node brackets
  const cornerGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const offsets = [-1.5, 1.5];
  for (const x of offsets) {
    for (const y of offsets) {
      for (const z of offsets) {
        const node = new THREE.Mesh(cornerGeo, m.chrome);
        node.position.set(x, y, z);
        group.add(node);
      }
    }
  }

  // Outer rotating icosahedron wireframe shell
  const icoOuterGeo = new THREE.IcosahedronGeometry(1.52, 0);
  const icoOuter = new THREE.LineSegments(new THREE.WireframeGeometry(icoOuterGeo), m.wireBright);
  group.add(icoOuter);

  // Inner obsidian octahedron core
  const octGeo = new THREE.OctahedronGeometry(0.95, 0);
  const octCore = new THREE.Mesh(octGeo, m.obsidian);
  addEdges(octCore, m.wireBright, 5);
  group.add(octCore);

  // Center gleaming chrome sphere
  const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 2), m.chrome);
  group.add(sphere);

  // Orthogonal axis crosshairs
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-2.1, 0, 0),
    new THREE.Vector3(2.1, 0, 0),
    new THREE.Vector3(0, -2.1, 0),
    new THREE.Vector3(0, 2.1, 0),
    new THREE.Vector3(0, 0, -2.1),
    new THREE.Vector3(0, 0, 2.1),
  ]);
  group.add(new THREE.LineSegments(axisGeo, m.wireSubtle));

  return {
    group,
    update: (time, _dt, pointer) => {
      group.rotation.y = time * 0.2 + pointer.x * 0.4;
      group.rotation.x = 0.25 + pointer.y * 0.2;
      icoOuter.rotation.y = -time * 0.45;
      icoOuter.rotation.x = time * 0.22;
      octCore.rotation.y = time * 0.6;
      octCore.rotation.z = time * 0.35;
      sphere.scale.setScalar(1 + Math.sin(time * 2.2) * 0.05);
    },
  };
}

function buildEstateSculpture(m: ReturnType<typeof createMaterials>): SculptureBundle {
  const group = new THREE.Group();

  // 6 stacked architectural floor slabs
  const floorCount = 6;
  const floorSpacing = 0.48;
  const startY = -((floorCount - 1) * floorSpacing) / 2;

  for (let i = 0; i < floorCount; i++) {
    const w = 2.65 - (i === 5 ? 0.45 : 0);
    const d = 1.95 - (i === 5 ? 0.35 : 0);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), m.obsidian);
    slab.position.y = startY + i * floorSpacing;
    addEdges(slab, m.wireBright, 10);

    // Interior room partition lines on each floor
    const divPts = [
      new THREE.Vector3(-w * 0.18, 0.055, -d * 0.48),
      new THREE.Vector3(-w * 0.18, 0.055, d * 0.48),
      new THREE.Vector3(w * 0.22, 0.055, -d * 0.48),
      new THREE.Vector3(w * 0.22, 0.055, d * 0.48),
      new THREE.Vector3(-w * 0.48, 0.055, 0),
      new THREE.Vector3(w * 0.48, 0.055, 0),
    ];
    slab.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(divPts), m.wireSubtle));

    // Highlighted occupied units as crisp chrome blocks
    const blockCount = 2 + (i % 2);
    for (let b = 0; b < blockCount; b++) {
      const unit = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.22, 0.42),
        b % 2 === 0 ? m.chrome : m.satinWhite
      );
      unit.position.set(
        -w * 0.32 + b * 0.65,
        0.16,
        (i % 2 === 0 ? -1 : 1) * 0.38
      );
      slab.add(unit);
    }

    group.add(slab);
  }

  // 4 vertical structural steel piers
  const pierGeo = new THREE.BoxGeometry(0.06, floorCount * floorSpacing + 0.4, 0.06);
  const pierCoords: [number, number][] = [
    [-1.25, -0.9],
    [1.25, -0.9],
    [-1.25, 0.9],
    [1.25, 0.9],
  ];
  for (const [px, pz] of pierCoords) {
    const pier = new THREE.Mesh(pierGeo, m.chrome);
    pier.position.set(px, 0, pz);
    group.add(pier);
  }

  // Scanning elevation plane (pure wireframe frame — zero grey box fill)
  const scanGeo = new THREE.PlaneGeometry(3.05, 2.35);
  const scanEdge = new THREE.LineSegments(new THREE.EdgesGeometry(scanGeo), m.wireBright);
  scanEdge.rotation.x = Math.PI / 2;
  group.add(scanEdge);

  const scanCross = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.52, 0, 0),
      new THREE.Vector3(1.52, 0, 0),
      new THREE.Vector3(0, -1.17, 0),
      new THREE.Vector3(0, 1.17, 0),
    ]),
    m.wireSubtle
  );
  scanEdge.add(scanCross);

  group.rotation.x = 0.28;

  return {
    group,
    update: (time, _dt, pointer) => {
      group.rotation.y = time * 0.18 + pointer.x * 0.32;
      group.rotation.x = 0.26 + pointer.y * 0.14;
      scanEdge.position.y = Math.sin(time * 0.95) * ((floorCount * floorSpacing) / 2);
    },
  };
}

function buildDroneSculpture(m: ReturnType<typeof createMaterials>): SculptureBundle {
  const group = new THREE.Group();
  const rotors: THREE.Group[] = [];

  // Central angular loitering chassis
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 1.5), m.obsidian);
  addEdges(body, m.wireBright, 10);
  group.add(body);

  // Top avionics spine
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 1.05), m.chrome);
  spine.position.y = 0.26;
  group.add(spine);

  // Nose optical / thermal gimbal pod
  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), m.obsidian);
  gimbal.position.set(0, -0.22, 0.65);
  addEdges(gimbal, m.wireSubtle, 25);
  group.add(gimbal);

  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16), m.chrome);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.22, 0.85);
  group.add(lens);

  // 4 X-frame arms & shrouded rotors
  const armConfigs: [number, number, number][] = [
    [-1.25, 0.12, -1.1],
    [1.25, 0.12, -1.1],
    [-1.25, 0.12, 1.1],
    [1.25, 0.12, 1.1],
  ];

  for (const [ax, ay, az] of armConfigs) {
    // Structural arm strut
    const len = Math.hypot(ax, az);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, len), m.obsidian);
    arm.position.set(ax * 0.5, ay * 0.5, az * 0.5);
    arm.rotation.y = Math.atan2(ax, az);
    addEdges(arm, m.wireBright, 15);
    group.add(arm);

    // Rotor shroud ring
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 8, 32), m.chrome);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(ax, ay + 0.05, az);
    group.add(shroud);

    // Spinning rotor blades
    const rotor = new THREE.Group();
    rotor.position.set(ax, ay + 0.08, az);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.025, 0.1), m.satinWhite);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 1.04), m.satinWhite);
    rotor.add(blade1, blade2);
    group.add(rotor);
    rotors.push(rotor);
  }

  // Concentric wireframe target-lock reticle below drone
  const reticleGroup = new THREE.Group();
  reticleGroup.position.y = -1.45;
  reticleGroup.rotation.x = Math.PI / 2;

  const rOuter = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.RingGeometry(1.45, 1.5, 32)),
    m.wireBright
  );
  const rInner = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.RingGeometry(0.65, 0.7, 24)),
    m.wireSubtle
  );
  const crossPts = [
    new THREE.Vector3(-1.85, 0, 0),
    new THREE.Vector3(-0.9, 0, 0),
    new THREE.Vector3(0.9, 0, 0),
    new THREE.Vector3(1.85, 0, 0),
    new THREE.Vector3(0, -1.85, 0),
    new THREE.Vector3(0, -0.9, 0),
    new THREE.Vector3(0, 0.9, 0),
    new THREE.Vector3(0, 1.85, 0),
  ];
  const cross = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crossPts), m.wireBright);
  reticleGroup.add(rOuter, rInner, cross);
  group.add(reticleGroup);

  // Vertical target-lock laser sight lines
  const sightGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -0.25, 0.65),
    new THREE.Vector3(0, -1.45, 0),
  ]);
  group.add(new THREE.LineSegments(sightGeo, m.wireSubtle));

  return {
    group,
    update: (time, dt, pointer) => {
      group.rotation.y = time * 0.28 + pointer.x * 0.35;
      group.rotation.x = 0.22 + Math.sin(time * 1.1) * 0.05 + pointer.y * 0.14;
      group.position.y = 0.18 + Math.sin(time * 1.4) * 0.12;
      rotors.forEach((r, idx) => {
        r.rotation.y += (idx % 2 === 0 ? 1 : -1) * dt * 18.0;
      });
      reticleGroup.rotation.z = -time * 0.5;
    },
  };
}

function buildMiniGptSculpture(m: ReturnType<typeof createMaterials>): SculptureBundle {
  const group = new THREE.Group();

  // Stacked transformer attention tensor layers
  const layerCount = 5;
  const layerSpacing = 0.55;
  const baseY = -((layerCount - 1) * layerSpacing) / 2;
  const nodePositions: THREE.Vector3[][] = [];

  for (let l = 0; l < layerCount; l++) {
    const y = baseY + l * layerSpacing;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.6), m.obsidian);
    slab.position.y = y;
    addEdges(slab, m.wireBright, 10);
    group.add(slab);

    const layerNodes: THREE.Vector3[] = [];
    for (let i = 0; i < 4; i++) {
      const nx = -0.82 + i * 0.55;
      const nz = (i % 2 === 0 ? -1 : 1) * 0.36;
      const node = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), m.chrome);
      node.position.set(nx, y + 0.08, nz);
      group.add(node);
      layerNodes.push(new THREE.Vector3(nx, y + 0.08, nz));
    }
    nodePositions.push(layerNodes);
  }

  // Causal attention connection rays between adjacent layers
  const rayPoints: THREE.Vector3[] = [];
  for (let l = 0; l < layerCount - 1; l++) {
    for (let i = 0; i < nodePositions[l].length; i++) {
      for (let j = 0; j <= i; j++) {
        rayPoints.push(nodePositions[l][i], nodePositions[l + 1][j]);
      }
    }
  }
  const rayLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rayPoints), m.wireSubtle);
  group.add(rayLines);

  // 3D convergence loss curve floating beside tensor stack (solid chrome tube)
  const curvePts: THREE.Vector3[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = -1.6 + t * 3.2;
    const y = -1.1 + Math.exp(-t * 3.4) * 2.15 + Math.sin(t * 28.0) * 0.04 * (1 - t);
    curvePts.push(new THREE.Vector3(x, y, 1.32));
  }
  const curvePath = new THREE.CatmullRomCurve3(curvePts);
  const curveTube = new THREE.Mesh(new THREE.TubeGeometry(curvePath, 64, 0.028, 8, false), m.chrome);
  group.add(curveTube);

  // Orbiting token pulse ring
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.015, 8, 80), m.chrome);
  orbitRing.rotation.x = Math.PI * 0.48;
  group.add(orbitRing);

  return {
    group,
    update: (time, _dt, pointer) => {
      group.rotation.y = time * 0.22 + pointer.x * 0.38;
      group.rotation.x = 0.2 + pointer.y * 0.16;
      orbitRing.rotation.z = time * 0.42;
      orbitRing.position.y = Math.sin(time * 0.85) * 0.85;
    },
  };
}

function buildGyroSculpture(m: ReturnType<typeof createMaterials>): SculptureBundle {
  const group = new THREE.Group();
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.025, 10, 96), m.chrome);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.02, 10, 84), m.satinWhite);
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.018, 10, 72), m.chrome);
  r2.rotation.x = Math.PI / 3;
  r3.rotation.y = Math.PI / 3;

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), m.obsidian);
  addEdges(core, m.wireBright, 5);

  group.add(r1, r2, r3, core);

  return {
    group,
    update: (time, _dt, pointer) => {
      r1.rotation.y = time * 0.18 + pointer.x * 0.2;
      r1.rotation.x = time * 0.09;
      r2.rotation.z = -time * 0.24;
      r2.rotation.y = time * 0.12;
      r3.rotation.x = time * 0.34;
      core.rotation.y = -time * 0.5;
    },
  };
}

function buildBeaconSculpture(m: ReturnType<typeof createMaterials>): SculptureBundle {
  const group = new THREE.Group();

  // Tall minimalist wireframe monolith / horizon signal beacon
  const monolith = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.6, 0.55), m.obsidian);
  addEdges(monolith, m.wireBright, 10);
  group.add(monolith);

  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.018, 8, 96), m.chrome);
  ringBase.rotation.x = Math.PI / 2;
  ringBase.position.y = -1.6;
  group.add(ringBase);

  const ringMid = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.015, 8, 80), m.satinWhite);
  ringMid.rotation.x = Math.PI / 2;
  group.add(ringMid);

  return {
    group,
    update: (time, _dt, pointer) => {
      group.rotation.y = time * 0.16 + pointer.x * 0.25;
      ringMid.position.y = Math.sin(time * 0.85) * 1.1;
    },
  };
}

export function createProjectSculptures() {
  const mats = createMaterials();
  return {
    velvex: buildVelvexSculpture(mats),
    syntech: buildSyntechSculpture(mats),
    estate: buildEstateSculpture(mats),
    drone: buildDroneSculpture(mats),
    minigpt: buildMiniGptSculpture(mats),
    about: buildGyroSculpture(mats),
    contact: buildBeaconSculpture(mats),
  };
}
