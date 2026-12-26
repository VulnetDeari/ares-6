import * as THREE from 'three';

export function createHazardStripeTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5b700';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#141922';
  const stripe = 22;
  for (let i = -size; i < size * 2; i += stripe * 2) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + stripe, 0);
    ctx.lineTo(i + stripe - size, size);
    ctx.lineTo(i - size, size);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDronePadTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181e28';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#f5b700';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, size - 28, size - 28);

  ctx.strokeStyle = 'rgba(0, 216, 245, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 78, 0, Math.PI * 2);
  ctx.stroke();

  // Landing H
  ctx.fillStyle = '#f5b700';
  ctx.fillRect(88, 74, 18, 108);
  ctx.fillRect(150, 74, 18, 108);
  ctx.fillRect(88, 119, 80, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRobotMaterials() {
  const hazardTex = createHazardStripeTexture();
  const padTex = createDronePadTexture();

  return {
    armorDark: new THREE.MeshStandardMaterial({
      color: 0x2c3543,
      roughness: 0.44,
      metalness: 0.72,
    }),
    armorMid: new THREE.MeshStandardMaterial({
      color: 0x495569,
      roughness: 0.38,
      metalness: 0.78,
    }),
    jointMetal: new THREE.MeshStandardMaterial({
      color: 0x78889e,
      roughness: 0.26,
      metalness: 0.88,
    }),
    pistonChrome: new THREE.MeshStandardMaterial({
      color: 0xd9e3ef,
      roughness: 0.14,
      metalness: 0.96,
    }),
    rubberMat: new THREE.MeshStandardMaterial({
      color: 0x13171e,
      roughness: 0.88,
      metalness: 0.08,
    }),
    rescueYellow: new THREE.MeshStandardMaterial({
      color: 0xf5b700,
      roughness: 0.36,
      metalness: 0.28,
    }),
    hazardStripe: new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.42,
      metalness: 0.24,
    }),
    cableOrange: new THREE.MeshStandardMaterial({
      color: 0xe65c19,
      roughness: 0.5,
      metalness: 0.15,
    }),
    dronePad: new THREE.MeshStandardMaterial({
      map: padTex,
      roughness: 0.55,
      metalness: 0.35,
    }),
    lensGlass: new THREE.MeshStandardMaterial({
      color: 0x0b1c2c,
      emissive: 0x00a8cc,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.95,
    }),
    thermalLens: new THREE.MeshStandardMaterial({
      color: 0x613018,
      emissive: 0xff6b2b,
      emissiveIntensity: 0.4,
      roughness: 0.16,
      metalness: 0.85,
    }),
    statusLed: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }),
    warningBeacon: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    }),
  };
}

export function createRobotChassis(scene, sceneSystem) {
  const materials = createRobotMaterials();

  const robotRoot = new THREE.Group();
  robotRoot.name = 'robotRoot';
  scene.add(robotRoot);

  const body = new THREE.Group();
  body.name = 'body';
  robotRoot.add(body);

  // Lower armored hull pan
  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 1.38), materials.armorDark);
  lowerHull.position.y = -0.04;
  lowerHull.castShadow = lowerHull.receiveShadow = true;
  body.add(lowerHull);

  // Central core deck
  const upperHull = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.13, 1.24), materials.armorMid);
  upperHull.position.y = 0.09;
  upperHull.castShadow = upperHull.receiveShadow = true;
  body.add(upperHull);

  // Sloped front glacis armor
  const frontGlacis = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.13, 0.28), materials.armorMid);
  frontGlacis.position.set(0, 0.05, 0.70);
  frontGlacis.rotation.x = 0.32;
  frontGlacis.castShadow = frontGlacis.receiveShadow = true;
  body.add(frontGlacis);

  // Side armored sponsons with yellow-black rescue stripes
  for (const side of [-1, 1]) {
    const sponson = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 1.34), materials.hazardStripe);
    sponson.position.set(side * 0.44, 0.02, 0);
    sponson.castShadow = sponson.receiveShadow = true;
    body.add(sponson);

    // Top structural rail / roll-cage bar
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.18, 10), materials.jointMetal);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * 0.36, 0.19, -0.02);
    rail.castShadow = true;
    body.add(rail);

    // Rail front & rear posts
    for (const pz of [-0.55, 0.52]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.09, 8), materials.jointMetal);
      post.position.set(side * 0.36, 0.15, pz);
      body.add(post);
    }

    // Side status LED bar
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.028, 0.44), materials.statusLed);
    ledBar.position.set(side * 0.50, 0.04, 0.18);
    body.add(ledBar);
  }

  // Front rescue bumper with yellow accents
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.08), materials.rescueYellow);
  bumper.position.set(0, -0.04, 0.78);
  bumper.castShadow = true;
  body.add(bumper);

  // Hip socket mounts on chassis sides (6 armored actuator housings)
  const hipSocketZ = [0.56, 0.0, -0.56];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const xOut = side * (i === 1 ? 0.50 : 0.46);
      const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 14), materials.jointMetal);
      socket.rotation.z = Math.PI / 2;
      socket.position.set(xOut, -0.02, hipSocketZ[i]);
      socket.castShadow = true;
      body.add(socket);
    }
  }

  // Rear Battery / Power Unit with cooling fins & high-voltage cables
  const batteryGroup = new THREE.Group();
  batteryGroup.name = 'powerUnit';
  batteryGroup.position.set(0, 0.06, -0.78);
  body.add(batteryGroup);

  const batteryBox = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.32), materials.armorDark);
  batteryBox.castShadow = batteryBox.receiveShadow = true;
  batteryGroup.add(batteryBox);

  const batteryCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.045, 0.34), materials.rescueYellow);
  batteryCap.position.y = 0.12;
  batteryGroup.add(batteryCap);

  // Cooling fins
  for (let f = -3; f <= 3; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.17, 0.05), materials.jointMetal);
    fin.position.set(f * 0.082, 0.0, -0.17);
    batteryGroup.add(fin);
  }

  // Rear battery charge LED indicator strip
  const batteryLed = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.02), materials.statusLed);
  batteryLed.position.set(0, 0.075, -0.175);
  batteryGroup.add(batteryLed);

  // High-voltage orange cable loops
  for (const side of [-1, 1]) {
    const cable = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 16, Math.PI), materials.cableOrange);
    cable.position.set(side * 0.24, 0.04, 0.12);
    cable.rotation.y = Math.PI / 2;
    batteryGroup.add(cable);
  }

  // 4 Corner Warning Beacons (blink red/amber on System Failure)
  const warningBeacons = [];
  const beaconCorners = [
    [-0.36, 0.18, 0.56],
    [0.36, 0.18, 0.56],
    [-0.36, 0.18, -0.58],
    [0.36, 0.18, -0.58],
  ];
  for (const [bx, by, bz] of beaconCorners) {
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.055, 10), materials.warningBeacon);
    beacon.position.set(bx, by, bz);
    body.add(beacon);
    warningBeacons.push(beacon);
  }

  // Debug AxesHelper container (toggled by "Show Debug Frames")
  const debugHelpers = [];
  function registerDebugHelper(parent, size = 0.35) {
    const helper = new THREE.AxesHelper(size);
    helper.visible = false;
    parent.add(helper);
    debugHelpers.push(helper);
    return helper;
  }
  registerDebugHelper(robotRoot, 0.75);
  registerDebugHelper(body, 0.5);

  // Mount sync attachments (children of robotRoot kept rigidly locked to body's local mount offsets)
  const mounts = [];
  function attachToBodyMount(obj, localPos, keepUpright = false) {
    mounts.push({ obj, localPos: localPos.clone(), keepUpright });
  }

  // Reusable math scratch (zero per-frame allocations)
  const _bodyQuat = new THREE.Quaternion();
  const _bodyEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _offsetVec = new THREE.Vector3();

  // Collect structural materials for clean wireframe toggle
  const structuralMaterials = [
    materials.armorDark,
    materials.armorMid,
    materials.jointMetal,
    materials.pistonChrome,
    materials.rubberMat,
    materials.rescueYellow,
    materials.hazardStripe,
    materials.cableOrange,
  ];

  let lastDebugState = false;
  let lastWireframeState = false;
  let smoothTerrainY = 0;

  function updateChassis(dt, elapsed, state) {
    const b = state.body;

    // Smoothly approach target pose (freeze yaw/pitch/roll when in Emergency Shutdown)
    const rate = Math.min(1, dt * 6.5);
    const desiredHeight = state.shutdown ? 0.28 : b.targetHeight;
    b.height += (desiredHeight - b.height) * rate;
    if (!state.shutdown) {
      // Match Body Yaw speed to idle tripod stepping vs. active walking gait so feet never drag
      const freqEst = 1.6 + (state.locomotion.walkSpeed / 100) * 4.4;
      const moveYawCap = Math.min(34, freqEst * 7.0);
      const isIdle = state.locomotion.mode === 'idle';
      const maxYawStep = (isIdle ? 300 : moveYawCap) * dt;
      const yawRate = isIdle ? Math.min(1, dt * 11.5) : rate;
      const yawDelta = (b.targetYaw - b.yaw) * yawRate;
      b.yaw += Math.max(-maxYawStep, Math.min(maxYawStep, yawDelta));
      b.pitch += (b.targetPitch - b.pitch) * rate;
      b.roll += (b.targetRoll - b.roll) * rate;
    }

    // Track arena terrain height beneath chassis (e.g., climbSlab)
    const groundUnderChassis = sceneSystem ? sceneSystem.getTerrainHeightAt(state.world.x, state.world.z) : 0;
    smoothTerrainY += (groundUnderChassis - smoothTerrainY) * Math.min(1, dt * 8);

    // Instability wobble during System Failure Test
    let faultRollOffset = 0;
    let faultPitchOffset = 0;
    let faultHeightOffset = 0;
    if (state.mission.faultActive && !state.shutdown) {
      const sev = state.mission.faultSeverity;
      faultRollOffset = (0.13 + Math.sin(elapsed * 7.2) * 0.045) * sev;
      faultPitchOffset = Math.cos(elapsed * 5.8) * 0.032 * sev;
      faultHeightOffset = -0.07 * sev + Math.sin(elapsed * 9.0) * 0.015 * sev;
    }

    // Subtle breathing / walk bob when walking
    let walkBob = 0;
    if (state.locomotion.mode !== 'idle' && !state.shutdown) {
      walkBob = Math.sin(state.locomotion.phase * 2) * 0.022;
    }

    // Apply world transform to robotRoot
    robotRoot.position.set(state.world.x, 0, state.world.z);
    robotRoot.rotation.y = state.world.heading;

    // Apply body local height + yaw/pitch/roll inside robotRoot with ground-clearance floor
    const deg2rad = Math.PI / 180;
    const pitchRad = b.pitch * deg2rad + faultPitchOffset;
    const rollRad = b.roll * deg2rad + faultRollOffset;
    const tiltDrop = 0.12 + 0.94 * Math.abs(Math.sin(pitchRad)) + 0.50 * Math.abs(Math.sin(rollRad));
    const minBodyY = smoothTerrainY + Math.max(0.24, tiltDrop + 0.03);
    body.position.set(0, Math.max(minBodyY, smoothTerrainY + b.height + faultHeightOffset + walkBob), 0);
    _bodyEuler.set(pitchRad, b.yaw * deg2rad, rollRad, 'YXZ');
    _bodyQuat.setFromEuler(_bodyEuler);
    body.quaternion.copy(_bodyQuat);

    // Sync direct children of robotRoot (armRoot, sensorHead, mast, droneDock) to chassis mounts
    for (let i = 0; i < mounts.length; i++) {
      const m = mounts[i];
      _offsetVec.copy(m.localPos).applyQuaternion(_bodyQuat).add(body.position);
      m.obj.position.copy(_offsetVec);
      if (!m.keepUpright) {
        m.obj.quaternion.copy(_bodyQuat);
      }
    }

    // Status LEDs & Warning Beacons
    if (state.shutdown) {
      materials.statusLed.color.setHex(0x334155);
      materials.statusLed.emissive.setHex(0x000000);
      materials.statusLed.emissiveIntensity = 0;
      materials.warningBeacon.emissive.setHex(0x000000);
      materials.warningBeacon.emissiveIntensity = 0;
    } else if (state.mission.faultActive) {
      const blink = Math.sin(elapsed * 10.5) > 0;
      materials.statusLed.color.setHex(0xef4444);
      materials.statusLed.emissive.setHex(0xef4444);
      materials.statusLed.emissiveIntensity = blink ? 2.8 : 0.4;
      materials.warningBeacon.color.setHex(0xff2a2a);
      materials.warningBeacon.emissive.setHex(0xff1e1e);
      materials.warningBeacon.emissiveIntensity = blink ? 3.8 : 0.2;
    } else if (state.autonomous) {
      materials.statusLed.color.setHex(0x00d8f5);
      materials.statusLed.emissive.setHex(0x00d8f5);
      materials.statusLed.emissiveIntensity = 1.9;
      materials.warningBeacon.color.setHex(0xf5b700);
      materials.warningBeacon.emissive.setHex(0xf5b700);
      materials.warningBeacon.emissiveIntensity = 0.5 + 0.4 * Math.sin(elapsed * 4);
    } else {
      materials.statusLed.color.setHex(0x22c55e);
      materials.statusLed.emissive.setHex(0x22c55e);
      materials.statusLed.emissiveIntensity = 1.65;
      materials.warningBeacon.color.setHex(0xf59e0b);
      materials.warningBeacon.emissive.setHex(0xf59e0b);
      materials.warningBeacon.emissiveIntensity = 0.25;
    }

    // Debug Frames toggle
    if (state.showDebugFrames !== lastDebugState) {
      lastDebugState = state.showDebugFrames;
      for (let i = 0; i < debugHelpers.length; i++) {
        debugHelpers[i].visible = lastDebugState;
      }
    }

    // Wireframe toggle
    if (state.showWireframe !== lastWireframeState) {
      lastWireframeState = state.showWireframe;
      for (let i = 0; i < structuralMaterials.length; i++) {
        structuralMaterials[i].wireframe = lastWireframeState;
      }
    }
  }

  return {
    robotRoot,
    body,
    materials,
    bodyQuat: _bodyQuat,
    registerDebugHelper,
    attachToBodyMount,
    updateChassis,
  };
}
