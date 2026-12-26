import * as THREE from 'three';

function createSoftConeTexture(rgb) {
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(${rgb}, 0.65)`);
  g.addColorStop(0.55, `rgba(${rgb}, 0.22)`);
  g.addColorStop(1, `rgba(${rgb}, 0.0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSensorsSystem(robot, sceneSystem, store) {
  const { robotRoot, materials, attachToBodyMount, registerDebugHelper } = robot;

  // === SENSOR HEAD ===
  const sensorHead = new THREE.Group();
  sensorHead.name = 'sensorHead';
  robotRoot.add(sensorHead);
  attachToBodyMount(sensorHead, new THREE.Vector3(0, 0.19, 0.56));
  registerDebugHelper(sensorHead, 0.26);

  const neckPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.08, 16), materials.jointMetal);
  neckPedestal.position.y = 0.03;
  sensorHead.add(neckPedestal);

  const yawPivot = new THREE.Group();
  yawPivot.name = 'sensorHeadYaw';
  yawPivot.position.y = 0.08;
  sensorHead.add(yawPivot);

  const pitchPivot = new THREE.Group();
  pitchPivot.name = 'sensorHeadPitch';
  yawPivot.add(pitchPivot);

  // Armored head housing
  const headHousing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.24), materials.armorDark);
  headHousing.position.y = 0.06;
  headHousing.castShadow = true;
  pitchPivot.add(headHousing);

  const headVisor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.26), materials.rescueYellow);
  headVisor.position.set(0, 0.145, 0.01);
  pitchPivot.add(headVisor);

  // Optical stereo camera lenses
  for (const lx of [-0.075, 0.015]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.04, 16), materials.jointMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(lx, 0.065, 0.125);
    pitchPivot.add(barrel);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.028, 16), materials.lensGlass);
    lens.position.set(lx, 0.065, 0.147);
    pitchPivot.add(lens);
  }

  // Thermal camera module (copper/IR germanium lens)
  const thermalBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.045, 16), materials.armorMid);
  thermalBarrel.rotation.x = Math.PI / 2;
  thermalBarrel.position.set(0.105, 0.065, 0.125);
  pitchPivot.add(thermalBarrel);

  const thermalLens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 16), materials.thermalLens);
  thermalLens.position.set(0.105, 0.065, 0.149);
  pitchPivot.add(thermalLens);

  // Rotating Lidar puck turret on top of sensor head (stabilized level mount so laser fan never slices floor)
  const lidarLevelMount = new THREE.Group();
  lidarLevelMount.name = 'lidarLevelMount';
  lidarLevelMount.position.set(0, 0.20, 0);
  pitchPivot.add(lidarLevelMount);

  const lidarTurret = new THREE.Group();
  lidarTurret.name = 'lidarTurret';
  lidarLevelMount.add(lidarTurret);

  const lidarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.075, 20), materials.armorMid);
  lidarBody.castShadow = true;
  lidarTurret.add(lidarBody);

  const lidarRingMat = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const lidarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.026, 20), lidarRingMat);
  lidarTurret.add(lidarRing);

  // Lidar Sweep Visuals (horizontal laser fan tilted gently above floor + leading beam)
  const lidarSweepGroup = new THREE.Group();
  lidarSweepGroup.name = 'lidarSweepGroup';
  lidarSweepGroup.visible = false;
  lidarSweepGroup.rotation.x = 0.05;
  lidarTurret.add(lidarSweepGroup);

  const lidarWedgeGeo = new THREE.RingGeometry(0.10, 4.4, 28, 1, Math.PI * 0.5 - 0.36, 0.72);
  lidarWedgeGeo.rotateX(Math.PI / 2);
  const lidarWedgeMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lidarWedge = new THREE.Mesh(lidarWedgeGeo, lidarWedgeMat);
  lidarSweepGroup.add(lidarWedge);

  const lidarBeamLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.024, 4.4),
    new THREE.MeshBasicMaterial({
      color: 0x67f3ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lidarBeamLine.position.set(0, 0, 2.2);
  lidarSweepGroup.add(lidarBeamLine);

  // Expanding floor lidar sonar ring attached to robotRoot
  const lidarPulseRingMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lidarPulseRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 64), lidarPulseRingMat);
  lidarPulseRing.rotation.x = -Math.PI / 2;
  lidarPulseRing.position.y = 0.022;
  lidarPulseRing.visible = false;
  robotRoot.add(lidarPulseRing);

  // Search Light (SpotLight + volumetric light cone)
  const searchLightHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.06, 14), materials.armorMid);
  searchLightHousing.rotation.x = Math.PI / 2;
  searchLightHousing.position.set(-0.14, 0.125, 0.11);
  pitchPivot.add(searchLightHousing);

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3c4,
    emissiveIntensity: 0,
  });
  const lampBulb = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14), lampBulbMat);
  lampBulb.position.set(-0.14, 0.125, 0.142);
  pitchPivot.add(lampBulb);

  const spotLight = new THREE.SpotLight(0xfff6dc, 0, 14, Math.PI * 0.22, 0.48, 1.2);
  spotLight.position.set(-0.14, 0.125, 0.15);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(-0.14, 0.125, 5.0);
  pitchPivot.add(spotLight);
  pitchPivot.add(spotTarget);
  spotLight.target = spotTarget;

  const lightConeGeo = new THREE.ConeGeometry(1.18, 4.6, 28, 1, true);
  lightConeGeo.translate(0, -2.3, 0);
  lightConeGeo.rotateX(-Math.PI / 2);
  const lightConeMat = new THREE.MeshBasicMaterial({
    map: createSoftConeTexture('255, 244, 200'),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const searchLightCone = new THREE.Mesh(lightConeGeo, lightConeMat);
  searchLightCone.position.set(-0.14, 0.125, 0.16);
  searchLightCone.visible = false;
  pitchPivot.add(searchLightCone);

  // Thermal Sensor FOV Cone (visible when Thermal Scan & Show Sensor Cones are on)
  const thermalConeGeo = new THREE.ConeGeometry(0.95, 3.8, 24, 1, true);
  thermalConeGeo.translate(0, -1.9, 0);
  thermalConeGeo.rotateX(-Math.PI / 2);
  const thermalConeMat = new THREE.MeshBasicMaterial({
    map: createSoftConeTexture('255, 92, 34'),
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const thermalSensorCone = new THREE.Mesh(thermalConeGeo, thermalConeMat);
  thermalSensorCone.position.set(0.105, 0.065, 0.16);
  thermalSensorCone.visible = false;
  pitchPivot.add(thermalSensorCone);

  // === TELESCOPIC CAMERA MAST ===
  const mast = new THREE.Group();
  mast.name = 'mast';
  robotRoot.add(mast);
  attachToBodyMount(mast, new THREE.Vector3(-0.30, 0.15, -0.56));
  registerDebugHelper(mast, 0.24);

  const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.12, 14), materials.armorDark);
  mastBase.position.y = 0.06;
  mastBase.castShadow = true;
  mast.add(mastBase);

  const stage1 = new THREE.Group();
  stage1.position.y = 0.10;
  mast.add(stage1);
  const tube1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.040, 0.48, 12), materials.armorMid);
  tube1.position.y = 0.24;
  tube1.castShadow = true;
  stage1.add(tube1);
  const collar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.035, 12), materials.rescueYellow);
  collar1.position.y = 0.47;
  stage1.add(collar1);

  const stage2 = new THREE.Group();
  stage2.position.y = 0.10;
  stage1.add(stage2);
  const tube2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.46, 12), materials.jointMetal);
  tube2.position.y = 0.23;
  tube2.castShadow = true;
  stage2.add(tube2);
  const collar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.03, 12), materials.rescueYellow);
  collar2.position.y = 0.45;
  stage2.add(collar2);

  const stage3 = new THREE.Group();
  stage3.position.y = 0.10;
  stage2.add(stage3);
  const tube3 = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.020, 0.42, 12), materials.pistonChrome);
  tube3.position.y = 0.21;
  tube3.castShadow = true;
  stage3.add(tube3);

  // Mast top pan-tilt camera pod
  const mastCamHead = new THREE.Group();
  mastCamHead.position.y = 0.44;
  stage3.add(mastCamHead);

  const mastCamBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.12), materials.armorDark);
  mastCamBox.castShadow = true;
  mastCamHead.add(mastCamBox);

  const mastLens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.035, 14), materials.lensGlass);
  mastLens.rotation.x = Math.PI / 2;
  mastLens.position.set(0, 0, 0.068);
  mastCamHead.add(mastLens);

  const mastLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0x00d8f5, emissive: 0x00d8f5, emissiveIntensity: 2.0 })
  );
  mastLed.position.set(0.055, 0.032, 0.055);
  mastCamHead.add(mastLed);

  let loggedAnomaly = false;
  let sonarPhase = 0;
  const _parentQuat = new THREE.Quaternion();

  function startSurvivorScan() {
    const s = store.state;
    if (s.shutdown) {
      store.log('Survivor scan blocked: systems offline', 'warn');
      return;
    }
    s.sensors.lidar = true;
    s.sensors.thermal = true;
    s.sensors.survivorScanActive = true;
    s.sensors.survivorScanProgress = 0;
    s.sensors.survivorProbability = 0;
    loggedAnomaly = false;
    store.log('Lidar sweep started', 'info');
    store.log('Survivor bio-thermal scan initiated', 'info');
    store.notify('sensors');
  }

  function markTarget() {
    const s = store.state;
    if (s.shutdown) return;
    s.sensors.targetMarked = !s.sensors.targetMarked;
    if (s.sensors.targetMarked) {
      store.log(`Target beacon deployed at (${sceneSystem.targetPos.x.toFixed(1)}, ${sceneSystem.targetPos.z.toFixed(1)})`, 'ok');
    } else {
      store.log('Target beacon cleared', 'info');
    }
    store.notify('sensors');
  }

  function update(dt, elapsed, state) {
    const sens = state.sensors;
    const rate = Math.min(1, dt * 7);

    // Survivor Scan animated sequence
    if (!state.shutdown && sens.survivorScanActive) {
      sens.survivorScanProgress = Math.min(100, sens.survivorScanProgress + dt * 32);
      state.timeline.label = 'SURVIVOR SCAN';
      state.timeline.progress = Math.round(sens.survivorScanProgress);

      // Gently sweep sensor head toward hidden target
      sens.targetHeadYaw = Math.sin(elapsed * 2.4) * 58;
      sens.targetHeadPitch = -8;

      if (sens.survivorScanProgress > 46 && !loggedAnomaly) {
        loggedAnomaly = true;
        store.log('Thermal anomaly detected', 'warn');
      }

      // Ramp probability smoothly as scan locks on
      sens.survivorProbability = Math.min(94, Math.round(sens.survivorScanProgress * 0.94));

      if (sens.survivorScanProgress >= 100) {
        sens.survivorScanActive = false;
        sens.survivorProbability = 94;
        sens.targetMarked = true;
        // Aim head toward target accounting for world heading + body yaw (wrapped to [-PI, PI])
        const dx = sceneSystem.targetPos.x - state.world.x;
        const dz = sceneSystem.targetPos.z - state.world.z;
        const bodyFacing = state.world.heading + state.body.yaw * (Math.PI / 180);
        let relAngle = Math.atan2(dx, dz) - bodyFacing;
        while (relAngle > Math.PI) relAngle -= Math.PI * 2;
        while (relAngle < -Math.PI) relAngle += Math.PI * 2;
        sens.targetHeadYaw = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(relAngle), -120, 120);
        state.timeline.label = 'IDLE';
        state.timeline.progress = 0;
        store.log('Possible survivor located (94% confidence)', 'ok');
        store.notify('sensors');
      }
    }

    // Smooth head & mast interpolation (freeze head actuators when in Emergency Shutdown)
    if (!state.shutdown) {
      sens.headYaw += (sens.targetHeadYaw - sens.headYaw) * rate;
      sens.headPitch += (sens.targetHeadPitch - sens.headPitch) * rate;
    }
    const desiredMast = state.shutdown ? 0 : sens.targetMastHeight;
    sens.mastHeight += (desiredMast - sens.mastHeight) * rate;

    const deg2rad = Math.PI / 180;
    yawPivot.rotation.y = sens.headYaw * deg2rad;
    // Negative headPitch looks DOWN toward rubble/debris; positive looks UP
    pitchPivot.rotation.x = -sens.headPitch * deg2rad;
    // Keep rooftop 360-deg Lidar plane world-level regardless of chassis pitch/roll and camera head tilt
    _parentQuat.copy(robot.bodyQuat).multiply(yawPivot.quaternion).multiply(pitchPivot.quaternion);
    lidarLevelMount.quaternion.copy(_parentQuat).invert();

    // 3-stage telescopic mast extension (0..100% -> up to +1.08 m extra height)
    const ext = sens.mastHeight / 100;
    stage1.position.y = 0.02 + ext * 0.14;
    stage2.position.y = 0.05 + ext * 0.36;
    stage3.position.y = 0.05 + ext * 0.34;
    mastCamHead.rotation.y = Math.sin(elapsed * 0.9) * 0.35 * (state.shutdown ? 0 : 1);

    // Lidar sweep animation
    const lidarOn = sens.lidar && !state.shutdown;
    lidarSweepGroup.visible = lidarOn && state.showSensorCones;
    lidarPulseRing.visible = lidarOn;
    if (lidarOn) {
      lidarTurret.rotation.y += dt * 4.4;
      lidarRingMat.emissiveIntensity = 2.4;
      sonarPhase = (sonarPhase + dt * 0.65) % 1;
      const rScale = 0.6 + sonarPhase * 5.2;
      lidarPulseRing.scale.setScalar(rScale);
      lidarPulseRingMat.opacity = (1 - sonarPhase) * 0.62;
    } else {
      lidarRingMat.emissiveIntensity = state.shutdown ? 0 : 0.25;
    }

    // Thermal FOV cone
    const thermalOn = sens.thermal && !state.shutdown;
    thermalSensorCone.visible = thermalOn && state.showSensorCones;

    // Search Light
    const lightOn = sens.searchLight && !state.shutdown;
    spotLight.intensity = lightOn ? 18.0 : 0;
    lampBulbMat.emissiveIntensity = lightOn ? 4.0 : 0;
    searchLightCone.visible = lightOn && state.showSensorCones;
  }

  return {
    sensorHead,
    mast,
    startSurvivorScan,
    markTarget,
    update,
  };
}
