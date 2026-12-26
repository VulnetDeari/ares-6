import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

function createConcreteTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8b95a3';
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random concrete speckle
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 3600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.2;
    const shade = Math.floor(96 + rand() * 72);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 9})`;
    ctx.fillRect(x, y, w, w);
  }

  // Subtle cracks & weathered streaks
  ctx.strokeStyle = 'rgba(28, 34, 44, 0.55)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 6; c++) {
    ctx.beginPath();
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rand() - 0.5) * 44;
      cy += (rand() - 0.5) * 44;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGridTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0e131b';
  ctx.fillRect(0, 0, size, size);

  // Minor grid
  ctx.strokeStyle = 'rgba(56, 82, 112, 0.22)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = Math.round(i * step) + 0.5;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major border grid
  ctx.strokeStyle = 'rgba(0, 216, 245, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  // Corner crosshairs
  ctx.fillStyle = 'rgba(245, 183, 0, 0.45)';
  ctx.fillRect(0, 0, 8, 2);
  ctx.fillRect(0, 0, 2, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDustTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(210, 232, 255, 0.85)');
  g.addColorStop(0.45, 'rgba(150, 185, 220, 0.32)');
  g.addColorStop(1, 'rgba(150, 185, 220, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildIBeam(length, height, width, mat) {
  const g = new THREE.Group();
  const web = new THREE.Mesh(new THREE.BoxGeometry(width * 0.24, height * 0.78, length), mat);
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.14, length), mat);
  top.position.y = height * 0.43;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.14, length), mat);
  bot.position.y = -height * 0.43;
  web.castShadow = web.receiveShadow = true;
  top.castShadow = top.receiveShadow = true;
  bot.castShadow = bot.receiveShadow = true;
  g.add(web, top, bot);
  return g;
}

export function createSceneSystem(canvas, store) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a0f);
  scene.fog = new THREE.FogExp2(0x070a0f, 0.036);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 80);
  const defaultCamPos = new THREE.Vector3(3.95, 2.65, 4.35);
  const defaultCamTarget = new THREE.Vector3(0.0, 0.62, -0.05);
  camera.position.copy(defaultCamPos);

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(defaultCamTarget);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 1.5;
  controls.maxDistance = 16;
  controls.screenSpacePanning = true;
  controls.update();

  // LIGHTING — high-contrast robotics lab + disaster tunnel accent
  const hemiLight = new THREE.HemisphereLight(0xa3c9ee, 0x1e2532, 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xf2f7ff, 2.55);
  keyLight.position.set(5.5, 9.5, 6.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x45c8ff, 1.5);
  rimLight.position.set(-6.0, 4.8, -5.5);
  scene.add(rimLight);

  const tunnelAccentLight = new THREE.PointLight(0xff9636, 5.5, 13, 1.4);
  tunnelAccentLight.position.set(-2.0, 2.05, -2.85);
  scene.add(tunnelAccentLight);

  const alertLight = new THREE.PointLight(0xff2a2a, 0, 8, 1.5);
  alertLight.position.set(0, 1.9, 0.2);
  scene.add(alertLight);

  // GROUND & TECHNICAL GRID
  const floorTex = createFloorGridTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.86,
    metalness: 0.14,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'groundPlane';
  scene.add(floor);

  const gridHelper = new THREE.GridHelper(24, 24, 0x264663, 0x152030);
  gridHelper.position.y = 0.004;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.45;
  scene.add(gridHelper);

  // Calibration range rings on lab floor
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00d8f5,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
  });
  for (const r of [1.8, 3.6, 5.8]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.015, r + 0.015, 72), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.006;
    scene.add(ring);
  }

  // DISASTER TEST ENVIRONMENT
  const envGroup = new THREE.Group();
  envGroup.name = 'disasterEnvironment';
  scene.add(envGroup);

  const concreteTex = createConcreteTexture();
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0x7a8594,
    roughness: 0.90,
    metalness: 0.08,
  });
  const concreteDarkMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0x5c6675,
    roughness: 0.92,
    metalness: 0.08,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x7c503e,
    roughness: 0.56,
    metalness: 0.68,
  });
  const rebarMat = new THREE.MeshStandardMaterial({
    color: 0x996045,
    roughness: 0.52,
    metalness: 0.74,
  });

  // 1. Collapsed Tunnel Opening / Reinforced Concrete Wall Section (back-left)
  const solidObstacles = [];
  const _obbCorner = new THREE.Vector3();
  const _obbZAxis = new THREE.Vector3();
  // Derive tight 2D OBB + exact vertical [minY, maxY] directly from the rendered 3D mesh(es)
  function addMeshObb(obj, name) {
    obj.updateWorldMatrix(true, true);
    _obbZAxis.set(0, 0, 1).transformDirection(obj.matrixWorld);
    const yaw = Math.hypot(_obbZAxis.x, _obbZAxis.z) > 1e-4 ? Math.atan2(_obbZAxis.x, _obbZAxis.z) : 0;
    const cosR = Math.cos(yaw);
    const sinR = Math.sin(yaw);
    let minLx = Infinity, maxLx = -Infinity;
    let minLz = Infinity, maxLz = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    obj.traverse((m) => {
      if (!m.isMesh || !m.geometry) return;
      if (m.geometry.type === 'RingGeometry' || m.geometry.type === 'PlaneGeometry') return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox;
      for (const cx of [bb.min.x, bb.max.x]) {
        for (const cy of [bb.min.y, bb.max.y]) {
          for (const cz of [bb.min.z, bb.max.z]) {
            _obbCorner.set(cx, cy, cz).applyMatrix4(m.matrixWorld);
            const lx = _obbCorner.x * cosR - _obbCorner.z * sinR;
            const lz = _obbCorner.x * sinR + _obbCorner.z * cosR;
            if (lx < minLx) minLx = lx;
            if (lx > maxLx) maxLx = lx;
            if (lz < minLz) minLz = lz;
            if (lz > maxLz) maxLz = lz;
            if (_obbCorner.y < minY) minY = _obbCorner.y;
            if (_obbCorner.y > maxY) maxY = _obbCorner.y;
          }
        }
      }
    });
    if (!Number.isFinite(minLx)) return;
    const midLx = (minLx + maxLx) * 0.5;
    const midLz = (minLz + maxLz) * 0.5;
    solidObstacles.push({
      cx: midLx * cosR + midLz * sinR,
      cz: -midLx * sinR + midLz * cosR,
      hx: (maxLx - minLx) * 0.5 + 0.02,
      hz: (maxLz - minLz) * 0.5 + 0.02,
      cosR,
      sinR,
      minY,
      maxY,
      name,
    });
  }

  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'collapsedTunnel';
  tunnelGroup.position.set(-2.3, 0, -3.9);
  tunnelGroup.rotation.y = 0.34;
  envGroup.add(tunnelGroup);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 2.2), concreteDarkMat);
  leftWall.position.set(-1.65, 1.175, 0);
  leftWall.castShadow = leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 2.2), concreteDarkMat);
  rightWall.position.set(1.62, 1.05, 0.08);
  rightWall.rotation.z = -0.06;
  rightWall.castShadow = rightWall.receiveShadow = true;

  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.52, 2.35), concreteMat);
  roofSlab.position.set(0.05, 2.28, -0.05);
  roofSlab.rotation.z = -0.075;
  roofSlab.castShadow = roofSlab.receiveShadow = true;

  const backDarkness = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 2.2),
    new THREE.MeshBasicMaterial({ color: 0x04060a })
  );
  backDarkness.position.set(0, 1.08, -1.02);

  // Broken hanging slab & rebar rods protruding from tunnel edge
  const brokenEdge = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.36, 0.85), concreteMat);
  brokenEdge.position.set(0.55, 1.92, 1.05);
  brokenEdge.rotation.set(0.28, 0.14, -0.22);
  brokenEdge.castShadow = brokenEdge.receiveShadow = true;

  tunnelGroup.add(leftWall, rightWall, roofSlab, backDarkness, brokenEdge);
  addMeshObb(leftWall, 'tunnelLeftWall');
  addMeshObb(rightWall, 'tunnelRightWall');
  addMeshObb(brokenEdge, 'tunnelBrokenEdge');
  // Back closure wall behind tunnel darkness plane
  {
    const c = Math.cos(tunnelGroup.rotation.y);
    const s = Math.sin(tunnelGroup.rotation.y);
    solidObstacles.push({
      cx: tunnelGroup.position.x - 0.85 * s,
      cz: tunnelGroup.position.z - 0.85 * c,
      hx: 1.3,
      hz: 0.35,
      cosR: c,
      sinR: s,
      minY: 0,
      maxY: 2.25,
      name: 'tunnelBackWall',
    });
  }

  for (let i = 0; i < 7; i++) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.85, 6), rebarMat);
    rod.position.set(-1.1 + i * 0.36, 2.02 - i * 0.03, 1.2);
    rod.rotation.set(Math.PI / 2 + 0.15 * ((i % 3) - 1), 0, 0.2 * ((i % 2) - 0.5));
    tunnelGroup.add(rod);
  }

  // Emergency amber beacon inside tunnel
  const tunnelLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffa030,
      emissive: 0xff6a00,
      emissiveIntensity: 2.2,
    })
  );
  tunnelLamp.position.set(-0.98, 1.88, 0.55);
  tunnelGroup.add(tunnelLamp);

  // 2. Metal I-Beams scattered across disaster zone
  const beam1 = buildIBeam(3.6, 0.24, 0.18, beamMat);
  beam1.position.set(-2.55, 0.82, -1.9);
  beam1.rotation.set(0.42, 0.52, -0.18);
  envGroup.add(beam1);
  addMeshObb(beam1, 'beam1');

  const beam2 = buildIBeam(2.9, 0.2, 0.15, beamMat);
  beam2.position.set(2.35, 0.12, 1.25);
  beam2.rotation.set(0.02, -0.62, 0.04);
  envGroup.add(beam2);
  addMeshObb(beam2, 'beam2');

  const beam3 = buildIBeam(2.8, 0.22, 0.16, beamMat);
  beam3.position.set(1.55, 0.68, -2.45);
  beam3.rotation.set(-0.32, 0.42, 0.34);
  envGroup.add(beam3);
  addMeshObb(beam3, 'beam3');

  // 3. Broken Concrete Debris Blocks
  const staticDebrisSpecs = [
    { pos: [-2.4, 0.28, 1.8], size: [0.95, 0.56, 0.78], rot: [0.06, 0.42, -0.05] },
    { pos: [-2.1, 0.16, 2.25], size: [0.55, 0.32, 0.48], rot: [0.02, -0.3, 0.08] },
    { pos: [2.6, 0.32, 1.4], size: [1.05, 0.64, 0.82], rot: [-0.04, -0.45, 0.06] },
    { pos: [-2.9, 0.36, -1.9], size: [1.15, 0.72, 0.92], rot: [0.08, 0.25, 0.03] },
    { pos: [1.05, 0.36, -2.15], size: [0.92, 0.72, 0.82], rot: [0.05, 0.55, -0.08] },
    { pos: [2.15, 0.46, -2.65], size: [1.10, 0.92, 0.95], rot: [-0.05, -0.25, 0.1] },
    { pos: [1.55, 0.84, -2.45], size: [1.45, 0.26, 1.05], rot: [0.16, 0.2, -0.22] }, // Shelter roof over survivor target
  ];

  for (let i = 0; i < staticDebrisSpecs.length; i++) {
    const d = staticDebrisSpecs[i];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...d.size), concreteMat);
    mesh.position.set(...d.pos);
    mesh.rotation.set(...d.rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    envGroup.add(mesh);
    addMeshObb(mesh, `debrisBlock_${i}`);
  }

  // Climbable concrete obstacle slab (wide enough for ARES-6 full hexapod track ±1.36 m)
  const climbSlab = new THREE.Group();
  climbSlab.name = 'climbObstacleSlab';
  const slabDeck = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.20, 1.24), concreteDarkMat);
  slabDeck.position.set(0.0, 0.10, 2.65);
  slabDeck.castShadow = true;
  slabDeck.receiveShadow = true;
  climbSlab.add(slabDeck);

  const rampGeo = new THREE.BoxGeometry(3.1, 0.12, 0.34);
  for (const [rz, rx] of [[1.91, -0.34], [3.39, 0.34]]) {
    const ramp = new THREE.Mesh(rampGeo, concreteDarkMat);
    ramp.position.set(0.0, 0.048, rz);
    ramp.rotation.x = rx;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    climbSlab.add(ramp);
  }
  envGroup.add(climbSlab);

  // Grabbable debris chunk (in front of robot arm!)
  const grabbableGroup = new THREE.Group();
  grabbableGroup.name = 'grabbableDebris';
  const grabbableInitialPos = new THREE.Vector3(0.42, 0.13, 1.56);
  grabbableGroup.position.copy(grabbableInitialPos);

  const grabChunkMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0x8792a1,
    roughness: 0.84,
    metalness: 0.12,
  });
  const chunkCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), grabChunkMat);
  chunkCore.scale.set(1.25, 0.88, 1.05);
  chunkCore.castShadow = true;
  chunkCore.receiveShadow = true;
  grabbableGroup.add(chunkCore);

  // Exposed rebar handle on grabbable chunk so claw grip looks industrial
  const chunkBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8), rebarMat);
  chunkBar.rotation.z = Math.PI / 2;
  chunkBar.position.set(0.04, 0.07, 0);
  grabbableGroup.add(chunkBar);

  // Subtle yellow edge band to mark interactive test debris
  const debrisHighlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.29, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf5b700,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    })
  );
  debrisHighlightRing.rotation.x = -Math.PI / 2;
  debrisHighlightRing.position.set(grabbableInitialPos.x, 0.012, grabbableInitialPos.z);
  envGroup.add(debrisHighlightRing);
  envGroup.add(grabbableGroup);

  // 4. Abstract Human Heat-Signature Target (hidden under rubble shelter, non-graphic)
  const targetPos = new THREE.Vector3(1.55, 0.34, -2.25);
  const survivorTarget = new THREE.Group();
  survivorTarget.name = 'survivorTarget';
  survivorTarget.position.copy(targetPos);
  envGroup.add(survivorTarget);

  const thermalCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff6b2b,
    emissive: 0xff4500,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    transparent: true,
    opacity: 0.65,
  });
  const thermalCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 8, 16), thermalCoreMat);
  thermalCore.rotation.z = Math.PI / 2.3;
  survivorTarget.add(thermalCore);

  // Glowing thermal aura visible through rubble when Thermal Scan is enabled
  const thermalAuraMat = new THREE.MeshBasicMaterial({
    color: 0xff5500,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  });
  const thermalAura = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 20), thermalAuraMat);
  survivorTarget.add(thermalAura);

  const thermalHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd000,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  });
  const thermalHalo = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.62, 32), thermalHaloMat);
  thermalHalo.rotation.x = -Math.PI / 2;
  thermalHalo.position.y = -0.26;
  survivorTarget.add(thermalHalo);

  const thermalPointLight = new THREE.PointLight(0xff4400, 0, 4.5, 1.5);
  survivorTarget.add(thermalPointLight);

  // Target Marker Beacon (shown when "Mark Target" is clicked)
  const targetBeacon = new THREE.Group();
  targetBeacon.name = 'targetBeacon';
  targetBeacon.position.set(targetPos.x, 0, targetPos.z);
  targetBeacon.visible = false;
  envGroup.add(targetBeacon);

  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.09, 3.6, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beaconBeam.position.y = 1.8;
  targetBeacon.add(beaconBeam);

  const beaconDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: 0xf5b700, wireframe: false })
  );
  beaconDiamond.position.y = 1.65;
  targetBeacon.add(beaconDiamond);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.68, 32),
    new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.025;
  targetBeacon.add(beaconRing);

  // 5. Mission Environment Zone Highlight Ring
  const zoneHighlightMat = new THREE.MeshBasicMaterial({
    color: 0x00d8f5,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const zoneHighlight = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.32, 48), zoneHighlightMat);
  zoneHighlight.rotation.x = -Math.PI / 2;
  zoneHighlight.position.y = 0.018;
  scene.add(zoneHighlight);

  // 6. Atmospheric Floating Dust Particles
  const dustCount = 240;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSpeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 14;
    dustPositions[i * 3 + 1] = 0.15 + Math.random() * 4.2;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    dustSpeeds[i] = 0.06 + Math.random() * 0.14;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: createDustTexture(),
    size: 0.085,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xb8d4ee,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.name = 'dustParticles';
  scene.add(dustPoints);

  function resetCamera() {
    camera.position.copy(defaultCamPos);
    controls.target.copy(defaultCamTarget);
    controls.update();
  }

  function resetDebris() {
    if (grabbableGroup.parent !== envGroup) {
      envGroup.add(grabbableGroup);
    }
    grabbableGroup.position.copy(grabbableInitialPos);
    grabbableGroup.rotation.set(0, 0, 0);
    store.state.environment.debrisBlocks[0].x = grabbableInitialPos.x;
    store.state.environment.debrisBlocks[0].z = grabbableInitialPos.z;
  }

  function getTerrainHeightAt(x, z) {
    // Smooth ramped concrete climbSlab at (0, 2.65), width 3.10 m, deck z in [2.03..3.27], ramps [1.75..3.55]
    if (Math.abs(x) <= 1.56 && z > 1.75 && z < 3.55) {
      const edgeZ = Math.min(z - 1.75, 3.55 - z);
      const t = Math.min(1, edgeZ / 0.28);
      return 0.20 * t;
    }
    return 0;
  }

  function resolveHorizontalCollision(nextX, nextZ, radius = 0.92, clampPerimeter = true, testY = null) {
    let x = nextX;
    let z = nextZ;
    let blocked = false;
    let hitNormalX = 0;
    let hitNormalZ = 0;

    // 2 passes resolve corner wedges cleanly
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < solidObstacles.length; i++) {
        const ob = solidObstacles[i];
        if (testY !== null) {
          if (testY < ob.minY - 0.12 || testY > ob.maxY + 0.12) continue;
        } else if (ob.minY > 1.35) {
          continue;
        }
        const dx = x - ob.cx;
        const dz = z - ob.cz;
        // Transform into obstacle-local XZ (inverse of rotation.y)
        const lx = dx * ob.cosR - dz * ob.sinR;
        const lz = dx * ob.sinR + dz * ob.cosR;

        const clx = Math.max(-ob.hx, Math.min(ob.hx, lx));
        const clz = Math.max(-ob.hz, Math.min(ob.hz, lz));
        let sepX = lx - clx;
        let sepZ = lz - clz;
        const distSq = sepX * sepX + sepZ * sepZ;

        if (distSq < radius * radius) {
          blocked = true;
          let pushLx = 0;
          let pushLz = 0;
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const pen = radius - dist;
            pushLx = (sepX / dist) * pen;
            pushLz = (sepZ / dist) * pen;
          } else {
            // Center inside box: push out along shallowest axis
            const ox = ob.hx - Math.abs(lx);
            const oz = ob.hz - Math.abs(lz);
            if (ox < oz) {
              pushLx = (lx >= 0 ? 1 : -1) * (ox + radius);
            } else {
              pushLz = (lz >= 0 ? 1 : -1) * (oz + radius);
            }
          }
          // Rotate push back to world XZ
          const wx = pushLx * ob.cosR + pushLz * ob.sinR;
          const wz = -pushLx * ob.sinR + pushLz * ob.cosR;
          x += wx;
          z += wz;
          const wLen = Math.hypot(wx, wz) || 1;
          hitNormalX += wx / wLen;
          hitNormalZ += wz / wLen;
        }
      }

      // Arena perimeter bound (r <= 4.2 m)
      if (clampPerimeter) {
        const r = Math.hypot(x, z);
        if (r > 4.2) {
          blocked = true;
          const scale = 4.2 / r;
          hitNormalX += -x / r;
          hitNormalZ += -z / r;
          x *= scale;
          z *= scale;
        }
      }
    }

    const nLen = Math.hypot(hitNormalX, hitNormalZ);
    if (nLen > 1e-4) {
      hitNormalX /= nLen;
      hitNormalZ /= nLen;
    }
    return { x, z, blocked, hitNormalX, hitNormalZ };
  }

  function pushGrabbableDebris(robotX, robotZ, minClearance, holdingDebris) {
    if (holdingDebris || grabbableGroup.parent !== envGroup) return;
    const dx = grabbableGroup.position.x - robotX;
    const dz = grabbableGroup.position.z - robotZ;
    const dist = Math.hypot(dx, dz);
    if (dist < minClearance && dist > 1e-4) {
      const targetX = robotX + (dx / dist) * minClearance;
      const targetZ = robotZ + (dz / dist) * minClearance;
      const resolved = resolveHorizontalCollision(targetX, targetZ, 0.24, true, 0.13);
      const ty = getTerrainHeightAt(resolved.x, resolved.z);
      grabbableGroup.position.set(resolved.x, 0.13 + ty, resolved.z);
      store.state.environment.debrisBlocks[0].x = resolved.x;
      store.state.environment.debrisBlocks[0].z = resolved.z;
    }
  }

  function resize(width, height) {
    if (width <= 0 || height <= 0) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function update(dt, elapsed, state) {
    controls.update();

    // Gentle dust drift (in-place buffer update, zero allocations)
    const posAttr = dustGeo.attributes.position;
    const arr = posAttr.array;
    for (let i = 0; i < dustCount; i++) {
      const idx = i * 3;
      arr[idx] += Math.sin(elapsed * 0.4 + i) * 0.0008;
      arr[idx + 1] += dustSpeeds[i] * dt * 0.25;
      if (arr[idx + 1] > 4.4) arr[idx + 1] = 0.15;
    }
    posAttr.needsUpdate = true;

    // Thermal target visibility & glow
    const thermalOn = state.sensors.thermal && !state.shutdown;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
    if (thermalOn) {
      thermalCoreMat.emissiveIntensity = 1.9 + pulse * 1.1;
      thermalCoreMat.opacity = 0.96;
      thermalAuraMat.opacity = 0.42 + pulse * 0.25;
      thermalAura.scale.setScalar(0.95 + pulse * 0.22);
      thermalHaloMat.opacity = 0.55 + pulse * 0.3;
      thermalHalo.scale.setScalar(0.9 + pulse * 0.35);
      thermalPointLight.intensity = 2.6 + pulse * 1.4;
    } else {
      thermalCoreMat.emissiveIntensity = 0.22;
      thermalCoreMat.opacity = 0.32;
      thermalAuraMat.opacity = 0;
      thermalHaloMat.opacity = 0;
      thermalPointLight.intensity = 0;
    }

    // Target Beacon animation
    targetBeacon.visible = state.sensors.targetMarked && !state.shutdown;
    if (targetBeacon.visible) {
      beaconDiamond.rotation.y = elapsed * 2.2;
      beaconDiamond.position.y = 1.55 + Math.sin(elapsed * 3.2) * 0.12;
      beaconRing.scale.setScalar(0.92 + pulse * 0.18);
    }

    // Debris highlight ring follows grabbable block on floor
    debrisHighlightRing.position.x = store.state.environment.debrisBlocks[0].x;
    debrisHighlightRing.position.z = store.state.environment.debrisBlocks[0].z;
    debrisHighlightRing.visible = !state.arm.holdingDebris;

    // Mission highlight ring & alert lighting
    const zone = state.mission.highlightZone;
    if (zone === 'none' || state.shutdown) {
      zoneHighlightMat.opacity = 0;
      alertLight.intensity = 0;
    } else if (zone === 'tunnel') {
      zoneHighlight.position.set(-2.1, 0.018, -2.55);
      zoneHighlightMat.color.setHex(0xffa030);
      zoneHighlightMat.opacity = 0.42 + pulse * 0.25;
      alertLight.intensity = 0;
    } else if (zone === 'warehouse') {
      zoneHighlight.position.set(0, 0.018, 2.55);
      zoneHighlightMat.color.setHex(0xf5b700);
      zoneHighlightMat.opacity = 0.38 + pulse * 0.22;
      alertLight.intensity = 0;
    } else if (zone === 'survivor') {
      zoneHighlight.position.set(targetPos.x, 0.018, targetPos.z);
      zoneHighlightMat.color.setHex(0xff5500);
      zoneHighlightMat.opacity = 0.5 + pulse * 0.3;
      alertLight.intensity = 0;
    } else if (zone === 'debris') {
      zoneHighlight.position.set(store.state.environment.debrisBlocks[0].x, 0.018, store.state.environment.debrisBlocks[0].z);
      zoneHighlightMat.color.setHex(0x00d8f5);
      zoneHighlightMat.opacity = 0.48 + pulse * 0.25;
      alertLight.intensity = 0;
    } else if (zone === 'failure') {
      zoneHighlight.position.set(state.world.x, 0.018, state.world.z);
      zoneHighlightMat.color.setHex(0xef4444);
      const blink = Math.sin(elapsed * 9.5) > 0 ? 0.68 : 0.14;
      zoneHighlightMat.opacity = blink;
      alertLight.position.set(state.world.x, 1.9, state.world.z);
      alertLight.intensity = blink * 4.2;
    }

    if (state.mission.faultActive && zone !== 'failure') {
      const blink = Math.sin(elapsed * 9.5) > 0 ? 1 : 0;
      alertLight.position.set(state.world.x, 1.9, state.world.z);
      alertLight.intensity = blink * 3.5;
    }

    tunnelAccentLight.intensity = state.shutdown ? 2.2 : 5.2 + Math.sin(elapsed * 2.1) * 0.6;
  }

  return {
    renderer,
    scene,
    camera,
    controls,
    envGroup,
    grabbableDebris: grabbableGroup,
    grabbableInitialPos,
    survivorTarget,
    targetPos,
    resetCamera,
    resetDebris,
    getTerrainHeightAt,
    resolveHorizontalCollision,
    pushGrabbableDebris,
    resize,
    update,
  };
}
