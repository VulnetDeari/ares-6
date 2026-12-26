import * as THREE from 'three';

const UPPER_LEN = 0.56;
const FORE_LEN = 0.48;
const SHOULDER_Z = 0.06;
const GRAB_ANCHOR_Z = 0.22;
const GRAB_REACH = FORE_LEN + GRAB_ANCHOR_Z;

export function createArmSystem(robot, sceneSystem, store) {
  const { robotRoot, materials, attachToBodyMount, registerDebugHelper } = robot;

  const armRoot = new THREE.Group();
  armRoot.name = 'armRoot';
  robotRoot.add(armRoot);
  attachToBodyMount(armRoot, new THREE.Vector3(0, -0.02, 0.76));
  registerDebugHelper(armRoot, 0.3);

  // Base pedestal
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 16), materials.armorDark);
  basePlate.rotation.x = Math.PI / 2;
  basePlate.castShadow = true;
  armRoot.add(basePlate);

  // Shoulder Joint (yaw = shoulder slider, pitch pivot inside)
  const shoulderJoint = new THREE.Group();
  shoulderJoint.name = 'shoulderJoint';
  shoulderJoint.position.set(0, 0, 0.06);
  armRoot.add(shoulderJoint);

  const shoulderDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.14, 16), materials.jointMetal);
  shoulderDrum.castShadow = true;
  shoulderJoint.add(shoulderDrum);

  const shoulderPitchPivot = new THREE.Group();
  shoulderPitchPivot.name = 'shoulderPitchPivot';
  shoulderJoint.add(shoulderPitchPivot);

  // Upper Arm
  const upperArm = new THREE.Group();
  upperArm.name = 'upperArm';
  shoulderPitchPivot.add(upperArm);

  for (const xOff of [-0.036, 0.036]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.064, UPPER_LEN), materials.armorMid);
    beam.position.set(xOff, 0, UPPER_LEN * 0.5);
    beam.castShadow = true;
    upperArm.add(beam);
  }

  const upperHazard = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.072, UPPER_LEN * 0.44), materials.hazardStripe);
  upperHazard.position.set(0, 0.01, UPPER_LEN * 0.46);
  upperHazard.castShadow = true;
  upperArm.add(upperHazard);

  const armPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, UPPER_LEN * 0.65, 10), materials.pistonChrome);
  armPiston.rotation.x = Math.PI / 2;
  armPiston.position.set(0, 0.056, UPPER_LEN * 0.5);
  upperArm.add(armPiston);

  // Elbow Joint
  const elbowJoint = new THREE.Group();
  elbowJoint.name = 'elbowJoint';
  elbowJoint.position.set(0, 0, UPPER_LEN);
  upperArm.add(elbowJoint);

  const elbowDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.13, 14), materials.jointMetal);
  elbowDrum.rotation.z = Math.PI / 2;
  elbowDrum.castShadow = true;
  elbowJoint.add(elbowDrum);

  const elbowCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.142, 12), materials.rescueYellow);
  elbowCap.rotation.z = Math.PI / 2;
  elbowJoint.add(elbowCap);

  // Forearm
  const forearm = new THREE.Group();
  forearm.name = 'forearm';
  elbowJoint.add(forearm);

  const foreTube = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.058, FORE_LEN), materials.armorDark);
  foreTube.position.set(0, 0, FORE_LEN * 0.5);
  foreTube.castShadow = true;
  forearm.add(foreTube);

  const foreAccent = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.025, FORE_LEN * 0.5), materials.rescueYellow);
  foreAccent.position.set(0, 0.025, FORE_LEN * 0.45);
  forearm.add(foreAccent);

  // Wrist Joint
  const wristJoint = new THREE.Group();
  wristJoint.name = 'wristJoint';
  wristJoint.position.set(0, 0, FORE_LEN);
  forearm.add(wristJoint);

  const wristCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.08, 14), materials.jointMetal);
  wristCollar.rotation.x = Math.PI / 2;
  wristCollar.position.z = 0.03;
  wristJoint.add(wristCollar);

  // Two-Finger Claw
  const clawBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.055), materials.armorMid);
  clawBase.position.z = 0.085;
  clawBase.castShadow = true;
  wristJoint.add(clawBase);

  function createClawFinger(side) {
    const finger = new THREE.Group();
    finger.name = side < 0 ? 'rightFinger' : 'leftFinger';
    finger.position.set(side * 0.055, 0, 0.105);

    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.044, 0.13), materials.jointMetal);
    seg1.position.set(side * 0.015, 0, 0.065);
    seg1.rotation.y = -side * 0.22;
    seg1.castShadow = true;
    finger.add(seg1);

    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.038, 0.105), materials.rescueYellow);
    tip.position.set(side * 0.004, 0, 0.165);
    tip.rotation.y = side * 0.36;
    tip.castShadow = true;
    finger.add(tip);

    return finger;
  }

  const leftFinger = createClawFinger(1);
  const rightFinger = createClawFinger(-1);
  wristJoint.add(leftFinger, rightFinger);

  const grabAnchor = new THREE.Group();
  grabAnchor.name = 'grabAnchor';
  grabAnchor.position.set(0, 0, GRAB_ANCHOR_Z);
  wristJoint.add(grabAnchor);

  const fingerTipProbe = new THREE.Object3D();
  fingerTipProbe.position.set(0, -0.025, 0.325);
  wristJoint.add(fingerTipProbe);

  // Reusable scratch objects
  const _worldPos = new THREE.Vector3();
  const _elbowWorld = new THREE.Vector3();
  const _localTarget = new THREE.Vector3();
  const _ikTarget = new THREE.Vector3();
  const _grabTargetWorld = new THREE.Vector3(0.42, 0.13, 1.56);
  const _dropTargetWorld = new THREE.Vector3(-0.68, 0.13, 1.42);
  let shoulderPitchCurrent = -0.34;
  let shoulderPitchTarget = -0.34;
  // Smoothly slewed applied joint angles (frozen cleanly during Emergency Shutdown)
  let appliedYawRad = 0;
  let appliedPitchRad = -0.34;
  let appliedElbowRad = 38 * (Math.PI / 180);
  let appliedWristRad = 0;
  let lastWorldRef = null;

  const MIN_IK_D = Math.abs(UPPER_LEN - GRAB_REACH) + 0.06;
  const MIN_GRAB_D = Math.hypot(UPPER_LEN, GRAB_REACH) + 0.015; // Exact min reach at elbowDeg <= 90 deg
  const MAX_IK_D = UPPER_LEN + GRAB_REACH - 0.03;
  const GRAB_CANDIDATES = [
    [0.42, 1.56], [0.0, 1.56], [-0.42, 1.56],
    [0.56, 1.44], [-0.56, 1.44], [0.28, 1.40], [-0.28, 1.40],
    [0.70, 1.32], [-0.70, 1.32], [0.0, 1.34], [0.42, 1.66], [-0.42, 1.66],
    [0.82, 1.24], [-0.82, 1.24], [0.20, 1.26], [-0.20, 1.26],
    [0.0, 1.24], [0.52, 1.24], [-0.52, 1.24], [0.95, 1.22], [-0.95, 1.22],
    [0.72, 1.18], [-0.72, 1.18], [1.05, 1.28], [-1.05, 1.28],
  ];
  const DROP_CANDIDATES = [
    [-0.68, 1.42], [0.68, 1.42], [-0.52, 1.54], [0.52, 1.54],
    [-0.80, 1.30], [0.80, 1.30], [0.0, 1.56], [-0.35, 1.36], [0.35, 1.36],
    [-0.95, 1.24], [0.95, 1.24], [-0.62, 1.22], [0.62, 1.22],
  ];

  function isWorldTargetReachable(wx, wy, wz, facingOverride = null) {
    let lx, ly, lz;
    if (facingOverride === null) {
      armRoot.updateWorldMatrix(true, false);
      _localTarget.set(wx, wy, wz);
      armRoot.worldToLocal(_localTarget);
      lx = _localTarget.x;
      ly = _localTarget.y;
      lz = _localTarget.z - SHOULDER_Z;
    } else {
      const s = store.state;
      const sinF = Math.sin(facingOverride);
      const cosF = Math.cos(facingOverride);
      const shDist = 0.76 + SHOULDER_Z;
      const dx = wx - (s.world.x + shDist * sinF);
      const dz = wz - (s.world.z + shDist * cosF);
      lx = dx * cosF - dz * sinF;
      lz = dx * sinF + dz * cosF;
      ly = wy - (robot.body.position.y - 0.02);
    }
    if (lz < 0.24) return false;
    const yawDeg = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(lx, lz)));
    if (yawDeg > 56) return false;
    const d3d = Math.hypot(Math.hypot(lx, lz), ly);
    return d3d >= MIN_GRAB_D && d3d <= MAX_IK_D - 0.05;
  }

  function isGrabSpotClearAndReachable(wx, wy, wz, facingOverride = null) {
    if (sceneSystem.resolveHorizontalCollision(wx, wz, 0.28, false, wy).blocked) return false;
    if (sceneSystem.resolveHorizontalCollision(wx, wz, 0.22, false, wy + 0.30).blocked) return false;
    if (!isWorldTargetReachable(wx, wy + 0.075, wz, facingOverride)) return false;
    // Verify arm elbow/forearm/fingertip corridor between shoulder mount and target is also clear of beams/blocks
    const s = store.state;
    const facing = facingOverride !== null ? facingOverride : (s.world.heading + s.body.yaw * (Math.PI / 180));
    const sinF = Math.sin(facing);
    const cosF = Math.cos(facing);
    const armX = s.world.x + 0.76 * sinF;
    const armZ = s.world.z + 0.76 * cosF;
    const armY = robot.body.position.y - 0.02;
    const midX = (armX + wx) * 0.5;
    const midZ = (armZ + wz) * 0.5;
    const midY = Math.max(wy + 0.22, (armY + wy) * 0.5 + 0.24);
    if (sceneSystem.resolveHorizontalCollision(midX, midZ, 0.19, false, midY).blocked) return false;
    const nearX = armX + (wx - armX) * 0.72;
    const nearZ = armZ + (wz - armZ) * 0.72;
    if (sceneSystem.resolveHorizontalCollision(nearX, nearZ, 0.17, false, wy + 0.22).blocked) return false;
    const dArm = Math.hypot(wx - armX, wz - armZ) || 1;
    const tipX = wx + ((wx - armX) / dArm) * 0.12;
    const tipZ = wz + ((wz - armZ) / dArm) * 0.12;
    if (sceneSystem.resolveHorizontalCollision(tipX, tipZ, 0.18, false, wy + 0.08).blocked) return false;
    return true;
  }

  function findReachableClearSpot(candidates, avoidPos = null, minSep = 0, allowYawTurn = false, facingOverride = null) {
    const s = store.state;
    const targetFacing = s.world.heading + s.body.targetYaw * (Math.PI / 180);
    const baseFacing = facingOverride !== null ? facingOverride : targetFacing;
    const yawPending = Math.abs(s.body.targetYaw - s.body.yaw) > 2;
    const yawOffsetsDeg = allowYawTurn ? [0, 35, -35, 70, -70, 110, -110, 145, -145, 180] : [0];
    for (let oi = 0; oi < yawOffsetsDeg.length; oi++) {
      const offDeg = yawOffsetsDeg[oi];
      const facing = baseFacing + offDeg * (Math.PI / 180);
      const useOverride = facingOverride !== null || offDeg !== 0 || yawPending ? facing : null;
      const sinF = Math.sin(facing);
      const cosF = Math.cos(facing);
      for (let i = 0; i < candidates.length; i++) {
        const [lx, lz] = candidates[i];
        const wx = s.world.x + lx * cosF + lz * sinF;
        const wz = s.world.z - lx * sinF + lz * cosF;
        const ty = sceneSystem.getTerrainHeightAt(wx, wz);
        const wy = 0.13 + ty;
        if (avoidPos && Math.hypot(wx - avoidPos.x, wz - avoidPos.z) < minSep) continue;
        if (!isGrabSpotClearAndReachable(wx, wy, wz, useOverride)) continue;
        return { x: wx, y: wy, z: wz, facing, yawOffsetDeg: offDeg };
      }
    }
    // Fallback: resolve default candidate outside obstacles WITHOUT arena-perimeter clamp
    const sinF = Math.sin(baseFacing);
    const cosF = Math.cos(baseFacing);
    const [lx, lz] = candidates[0];
    const rawX = s.world.x + lx * cosF + lz * sinF;
    const rawZ = s.world.z - lx * sinF + lz * cosF;
    const safe = sceneSystem.resolveHorizontalCollision(rawX, rawZ, 0.26, false, 0.13);
    const ty = sceneSystem.getTerrainHeightAt(safe.x, safe.z);
    return { x: safe.x, y: 0.13 + ty, z: safe.z, facing: baseFacing, yawOffsetDeg: 0 };
  }

  function solveArmIK(worldTarget) {
    armRoot.updateWorldMatrix(true, false);
    _localTarget.copy(worldTarget);
    armRoot.worldToLocal(_localTarget);

    const lz = _localTarget.z - SHOULDER_Z;
    const yawRad = Math.atan2(_localTarget.x, Math.max(0.16, lz));
    const yawDeg = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(yawRad), -60, 60);

    const r = Math.max(0.18, Math.hypot(_localTarget.x, lz));
    const h = _localTarget.y;
    const d = THREE.MathUtils.clamp(Math.hypot(r, h), MIN_IK_D, MAX_IK_D);

    // Positive rotation.x pitches downward (+Z -> -Y); solve elbow-up so elbow stays clear of floor
    const phi = Math.atan2(-h, r);
    const cosA = THREE.MathUtils.clamp(
      (UPPER_LEN * UPPER_LEN + d * d - GRAB_REACH * GRAB_REACH) / (2 * UPPER_LEN * d),
      -1,
      1
    );
    const cosB = THREE.MathUtils.clamp(
      (UPPER_LEN * UPPER_LEN + GRAB_REACH * GRAB_REACH - d * d) / (2 * UPPER_LEN * GRAB_REACH),
      -1,
      1
    );
    const shoulderPitch = phi - Math.acos(cosA);
    const elbowDeg = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.PI - Math.acos(cosB)), -90, 90);
    return { yawDeg, shoulderPitch, elbowDeg };
  }

  function placeDebrisInFrontOfRobot() {
    const s = store.state;
    const spot = findReachableClearSpot(GRAB_CANDIDATES, null, 0, true);
    if (spot.yawOffsetDeg) {
      let nextYaw = s.body.targetYaw + spot.yawOffsetDeg;
      while (nextYaw > 180) nextYaw -= 360;
      while (nextYaw < -180) nextYaw += 360;
      s.body.targetYaw = Math.round(nextYaw);
    }
    if (sceneSystem.grabbableDebris.parent !== sceneSystem.envGroup) {
      sceneSystem.envGroup.add(sceneSystem.grabbableDebris);
    }
    sceneSystem.grabbableDebris.position.set(spot.x, spot.y, spot.z);
    sceneSystem.grabbableDebris.rotation.set(0, spot.facing, 0);
    s.environment.debrisBlocks[0].x = spot.x;
    s.environment.debrisBlocks[0].z = spot.z;
    return spot.facing;
  }

  function computeSideDropZone(facingOverride = null) {
    const spot = findReachableClearSpot(DROP_CANDIDATES, _grabTargetWorld, 0.55, false, facingOverride);
    _dropTargetWorld.set(spot.x, spot.y, spot.z);
  }

  function startGrabDemo() {
    const s = store.state;
    if (s.shutdown) {
      store.log('Arm blocked: systems in shutdown state', 'warn');
      return;
    }

    // Stop walking & autonomous patrol so arm can reliably grab debris
    s.autonomous = false;
    s.locomotion.mode = 'idle';

    // Check full 3D reach & arm-corridor clearance for existing debris; relocate cleanly in front if unreachable
    const dp = sceneSystem.grabbableDebris.position;
    const yawPending = Math.abs(s.body.targetYaw - s.body.yaw) > 2;
    const targetFacing = yawPending ? (s.world.heading + s.body.targetYaw * (Math.PI / 180)) : null;
    const existingOk = !s.arm.holdingDebris && isGrabSpotClearAndReachable(dp.x, dp.y, dp.z, targetFacing);
    let grabFacing = null;
    if (!existingOk) {
      releaseDebris(true);
      grabFacing = placeDebrisInFrontOfRobot();
    }

    _grabTargetWorld.copy(sceneSystem.grabbableDebris.position);
    computeSideDropZone(grabFacing);

    s.arm.grabSequence = 'approaching';
    s.arm.grabTimer = 0;
    s.arm.targetClawOpen = 1;
    store.log('Debris removal sequence started', 'info');
    store.notify('arm');
  }

  function releaseDebris(silent = false) {
    const s = store.state;
    if (!silent && s.shutdown) {
      store.log('Release Debris blocked: Emergency Shutdown active', 'warn');
      return;
    }
    const debris = sceneSystem.grabbableDebris;
    if (s.arm.holdingDebris || debris.parent === grabAnchor) {
      debris.getWorldPosition(_worldPos);
      const ty = sceneSystem.getTerrainHeightAt(_worldPos.x, _worldPos.z);
      sceneSystem.envGroup.add(debris);
      debris.position.set(_worldPos.x, 0.13 + ty, _worldPos.z);
      debris.rotation.set(0, 0.45, 0);
      s.environment.debrisBlocks[0].x = debris.position.x;
      s.environment.debrisBlocks[0].z = debris.position.z;
    }
    s.arm.holdingDebris = false;
    s.arm.targetClawOpen = 1;
    if (!silent) {
      s.arm.grabSequence = 'idle';
      s.timeline.label = 'IDLE';
      s.timeline.progress = 0;
      store.log('Debris released from robotic claw', 'ok');
      store.notify('arm');
    }
  }

  function maxTerrainAround(x, z, r) {
    let h = sceneSystem.getTerrainHeightAt(x, z);
    if (r <= 0) return h;
    h = Math.max(h, sceneSystem.getTerrainHeightAt(x + r, z), sceneSystem.getTerrainHeightAt(x - r, z));
    return Math.max(h, sceneSystem.getTerrainHeightAt(x, z + r), sceneSystem.getTerrainHeightAt(x, z - r));
  }

  function applyGroundClearance(yaw, pitch, elbow, holdingDebris, forShutdown = false) {
    const isWallTucked = elbow > 2.2;
    const tipMargin = forShutdown ? (isWallTucked ? 0.03 : 0.08) : 0.07;
    const passes = forShutdown ? 8 : 3;
    const lever = forShutdown ? 0.90 : 0.78;
    if (forShutdown) armRoot.updateWorldMatrix(true, false);
    for (let pass = 0; pass < passes; pass++) {
      shoulderJoint.rotation.y = yaw;
      shoulderPitchPivot.rotation.x = pitch;
      elbowJoint.rotation.x = elbow;
      armRoot.updateMatrixWorld(true);
      fingerTipProbe.getWorldPosition(_worldPos);
      elbowJoint.getWorldPosition(_elbowWorld);
      const tipFloor = forShutdown && !isWallTucked
        ? maxTerrainAround(_worldPos.x, _worldPos.z, 0.07)
        : sceneSystem.getTerrainHeightAt(_worldPos.x, _worldPos.z);
      const elbowFloor = sceneSystem.getTerrainHeightAt(_elbowWorld.x, _elbowWorld.z);
      let deficit = Math.max((tipFloor + tipMargin) - _worldPos.y, (elbowFloor + 0.07) - _elbowWorld.y);
      if (forShutdown) {
        wristJoint.getWorldPosition(_ikTarget);
        const wristFloor = maxTerrainAround(_ikTarget.x, _ikTarget.z, 0.07);
        deficit = Math.max(deficit, (wristFloor + 0.095) - _ikTarget.y);
      }
      if (holdingDebris) {
        grabAnchor.getWorldPosition(_ikTarget);
        const anchorFloor = forShutdown
          ? maxTerrainAround(_ikTarget.x, _ikTarget.z, 0.21)
          : sceneSystem.getTerrainHeightAt(_ikTarget.x, _ikTarget.z);
        deficit = Math.max(deficit, (anchorFloor + (forShutdown ? 0.238 : 0.235)) - _ikTarget.y);
      }
      if (deficit <= 0) break;
      const liftRad = Math.asin(THREE.MathUtils.clamp(deficit / lever, 0, 0.92));
      pitch = Math.max(-1.46, pitch - liftRad);
      if (isWallTucked) {
        if (!forShutdown) {
          elbow = Math.max(0.6, elbow - liftRad * 1.4);
        }
      } else if (forShutdown) {
        if (pitch + elbow > 1.35) {
          elbow = Math.max(0.2, elbow - liftRad * 1.1);
        } else if (elbow > 0.2 && elbow < 1.75 && pitch + elbow > 0.35 && pitch + elbow < 1.15) {
          elbow = Math.min(1.75, elbow + liftRad * 0.65);
        }
      }
    }
    return { pitch, elbow };
  }

  function update(dt, elapsed, state) {
    const arm = state.arm;
    const deg2rad = Math.PI / 180;
    const rate = Math.min(1, dt * 8.5);

    if (state.world !== lastWorldRef) {
      lastWorldRef = state.world;
      shoulderPitchCurrent = -0.34;
      shoulderPitchTarget = -0.34;
      appliedYawRad = arm.shoulder * deg2rad;
      appliedPitchRad = -0.34;
      appliedElbowRad = arm.elbow * deg2rad;
      appliedWristRad = arm.wrist * deg2rad;
    }

    // Abort grab sequence cleanly if robot begins moving so debris never teleports into claw
    if (!state.shutdown && arm.grabSequence !== 'idle' && state.locomotion.mode !== 'idle') {
      arm.grabSequence = 'idle';
      arm.targetShoulder = 0;
      arm.targetElbow = 38;
      arm.targetWrist = 0;
      if (!arm.holdingDebris) {
        arm.targetClawOpen = 1;
      }
      if (state.timeline.label.startsWith('GRAB:')) {
        state.timeline.label = 'IDLE';
        state.timeline.progress = 0;
      }
      store.log('Grab sequence aborted — locomotion active', 'info');
      store.notify('arm');
    }

    // 5-phase IK-guided Grab Debris Demo state machine
    if (!state.shutdown && arm.grabSequence !== 'idle') {
      arm.grabTimer += dt;
      if (arm.grabSequence === 'approaching') {
        _ikTarget.set(_grabTargetWorld.x, _grabTargetWorld.y + 0.26, _grabTargetWorld.z);
        const ik = solveArmIK(_ikTarget);
        arm.targetShoulder = ik.yawDeg;
        shoulderPitchTarget = ik.shoulderPitch;
        arm.targetElbow = ik.elbowDeg;
        arm.targetWrist = 0;
        arm.targetClawOpen = 1;
        state.timeline.label = 'GRAB: APPROACH';
        state.timeline.progress = Math.min(20, Math.round((arm.grabTimer / 0.85) * 20));
        if (arm.grabTimer >= 0.85 && Math.abs(state.body.targetYaw - state.body.yaw) < 6) {
          arm.grabSequence = 'grasping';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'grasping') {
        _ikTarget.set(_grabTargetWorld.x, _grabTargetWorld.y + 0.075, _grabTargetWorld.z);
        const ik = solveArmIK(_ikTarget);
        arm.targetShoulder = ik.yawDeg;
        shoulderPitchTarget = ik.shoulderPitch;
        arm.targetElbow = ik.elbowDeg;
        arm.targetClawOpen = 0;
        state.timeline.label = 'GRAB: CLAMP';
        state.timeline.progress = 20 + Math.min(20, Math.round((arm.grabTimer / 0.55) * 20));
        if (arm.grabTimer >= 0.42 && !arm.holdingDebris) {
          armRoot.updateMatrixWorld(true);
          grabAnchor.getWorldPosition(_worldPos);
          sceneSystem.grabbableDebris.getWorldPosition(_elbowWorld);
          if (_worldPos.distanceTo(_elbowWorld) <= 0.22) {
            grabAnchor.add(sceneSystem.grabbableDebris);
            sceneSystem.grabbableDebris.position.set(0, 0, 0);
            sceneSystem.grabbableDebris.rotation.set(0, 0, 0);
            arm.holdingDebris = true;
            store.log('Claw secured debris chunk', 'ok');
          } else {
            arm.grabSequence = 'returning';
            arm.grabTimer = 0;
            arm.targetClawOpen = 1;
            store.log('Grab aborted — debris out of claw reach', 'warn');
          }
        }
        if (arm.grabTimer >= 0.55) {
          arm.grabSequence = 'lifting';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'lifting') {
        _ikTarget.set(_grabTargetWorld.x, _grabTargetWorld.y + 0.46, _grabTargetWorld.z);
        const ik = solveArmIK(_ikTarget);
        arm.targetShoulder = ik.yawDeg;
        shoulderPitchTarget = ik.shoulderPitch;
        arm.targetElbow = ik.elbowDeg;
        arm.targetClawOpen = 0;
        state.timeline.label = 'GRAB: LIFT';
        state.timeline.progress = 40 + Math.min(20, Math.round((arm.grabTimer / 0.8) * 20));
        if (arm.grabTimer >= 0.8) {
          arm.grabSequence = 'moving';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'moving') {
        _ikTarget.set(_dropTargetWorld.x, _dropTargetWorld.y + 0.36, _dropTargetWorld.z);
        const ik = solveArmIK(_ikTarget);
        arm.targetShoulder = ik.yawDeg;
        shoulderPitchTarget = ik.shoulderPitch;
        arm.targetElbow = ik.elbowDeg;
        arm.targetWrist = 25;
        arm.targetClawOpen = 0;
        state.timeline.label = 'GRAB: RELOCATE';
        state.timeline.progress = 60 + Math.min(22, Math.round((arm.grabTimer / 1.0) * 22));
        if (arm.grabTimer >= 1.0) {
          arm.grabSequence = 'releasing';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'releasing') {
        _ikTarget.set(_dropTargetWorld.x, _dropTargetWorld.y + 0.075, _dropTargetWorld.z);
        const ik = solveArmIK(_ikTarget);
        arm.targetShoulder = ik.yawDeg;
        shoulderPitchTarget = ik.shoulderPitch;
        arm.targetElbow = ik.elbowDeg;
        arm.targetClawOpen = arm.grabTimer >= 0.34 ? 1 : 0;
        state.timeline.label = 'GRAB: RELEASE';
        state.timeline.progress = 82 + Math.min(10, Math.round((arm.grabTimer / 0.55) * 10));
        if (arm.grabTimer >= 0.38 && arm.holdingDebris) {
          releaseDebris(true);
          store.log('Debris cleared to side drop zone', 'ok');
        }
        if (arm.grabTimer >= 0.55) {
          arm.grabSequence = 'returning';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'returning') {
        arm.targetShoulder = 0;
        shoulderPitchTarget = -0.34;
        arm.targetElbow = 38;
        arm.targetWrist = 0;
        arm.targetClawOpen = 1;
        state.timeline.label = 'GRAB: STOW';
        state.timeline.progress = 92 + Math.min(8, Math.round((arm.grabTimer / 0.6) * 8));
        if (arm.grabTimer >= 0.6) {
          arm.grabSequence = 'idle';
          state.timeline.label = 'IDLE';
          state.timeline.progress = 0;
          store.notify('arm');
        }
      }
    } else if (arm.grabSequence === 'idle' && !state.shutdown) {
      // Natural compact ready posture derived gently from manual elbow pose
      shoulderPitchTarget = -0.34 + (arm.targetElbow - 38) * 0.0025;
    }

    // Smooth joint interpolation & smooth rate-limited obstacle/floor tuck (frozen identically during Emergency Shutdown)
    if (!state.shutdown) {
      arm.shoulder += (arm.targetShoulder - arm.shoulder) * rate;
      arm.elbow += (arm.targetElbow - arm.elbow) * rate;
      arm.wrist += (arm.targetWrist - arm.wrist) * rate;
      arm.clawOpen += (arm.targetClawOpen - arm.clawOpen) * Math.min(1, dt * 10);
      shoulderPitchCurrent += (shoulderPitchTarget - shoulderPitchCurrent) * rate;

      let safeYaw = arm.shoulder * deg2rad;
      let safePitch = shoulderPitchCurrent;
      let safeElbow = arm.elbow * deg2rad;
      const desWrist = arm.wrist * deg2rad;

      // Compute obstacle-safe target pose using early proximity envelope so arm folds smoothly BEFORE contact
      shoulderJoint.rotation.y = safeYaw;
      shoulderPitchPivot.rotation.x = safePitch;
      elbowJoint.rotation.x = safeElbow;
      wristJoint.rotation.z = desWrist;
      armRoot.updateMatrixWorld(true);

      const isGrabbing = arm.grabSequence !== 'idle';
      const warnTipR = isGrabbing ? 0.14 : 0.78;
      const warnWristR = isGrabbing ? 0.12 : 0.66;
      const warnElbowR = isGrabbing ? 0.12 : 0.56;
      fingerTipProbe.getWorldPosition(_worldPos);
      wristJoint.getWorldPosition(_ikTarget);
      elbowJoint.getWorldPosition(_elbowWorld);
      const tWarn = sceneSystem.resolveHorizontalCollision(_worldPos.x, _worldPos.z, warnTipR, false, _worldPos.y);
      const wWarn = sceneSystem.resolveHorizontalCollision(_ikTarget.x, _ikTarget.z, warnWristR, false, _ikTarget.y);
      const eWarn = sceneSystem.resolveHorizontalCollision(_elbowWorld.x, _elbowWorld.z, warnElbowR, false, _elbowWorld.y);

      if (tWarn.blocked || wWarn.blocked || eWarn.blocked) {
        if (!isGrabbing) {
          const pT = tWarn.blocked ? Math.hypot(tWarn.x - _worldPos.x, tWarn.z - _worldPos.z) : 0;
          const pW = wWarn.blocked ? Math.hypot(wWarn.x - _ikTarget.x, wWarn.z - _ikTarget.z) : 0;
          const pE = eWarn.blocked ? Math.hypot(eWarn.x - _elbowWorld.x, eWarn.z - _elbowWorld.z) : 0;
          const tuckAlpha = THREE.MathUtils.clamp(Math.max(pT, pW, pE) / 0.30, 0, 1);
          const lowProfile = state.body.height < 0.48;
          const tuckPitch = lowProfile ? -1.42 : -1.38;
          const tuckElbow = lowProfile ? 2.02 : 2.78;
          safePitch = safePitch + (tuckPitch - safePitch) * tuckAlpha;
          safeElbow = safeElbow + (tuckElbow - safeElbow) * tuckAlpha;
          if (lowProfile) {
            const hitCol = tWarn.blocked ? tWarn : wWarn.blocked ? wWarn : eWarn;
            const facing = state.world.heading + state.body.yaw * deg2rad;
            const alignLeft = Math.cos(facing) * hitCol.hitNormalX - Math.sin(facing) * hitCol.hitNormalZ;
            const swingDir = alignLeft >= 0 ? 1 : -1;
            safeYaw = safeYaw + (swingDir * 1.15 - safeYaw) * tuckAlpha;
          } else {
            safeYaw = safeYaw * (1 - tuckAlpha);
          }
        }
        // Refine target pose if still inside actual hard clearance radius (never applied instantaneously)
        for (let pass = 0; pass < 8; pass++) {
          shoulderJoint.rotation.y = safeYaw;
          shoulderPitchPivot.rotation.x = safePitch;
          elbowJoint.rotation.x = safeElbow;
          armRoot.updateMatrixWorld(true);
          fingerTipProbe.getWorldPosition(_worldPos);
          wristJoint.getWorldPosition(_ikTarget);
          elbowJoint.getWorldPosition(_elbowWorld);
          const tipCol = sceneSystem.resolveHorizontalCollision(_worldPos.x, _worldPos.z, 0.17, false, _worldPos.y);
          const wristCol = sceneSystem.resolveHorizontalCollision(_ikTarget.x, _ikTarget.z, 0.15, false, _ikTarget.y);
          const elbowCol = sceneSystem.resolveHorizontalCollision(_elbowWorld.x, _elbowWorld.z, 0.16, false, _elbowWorld.y);
          if (!tipCol.blocked && !wristCol.blocked && !elbowCol.blocked) break;
          safePitch = Math.max(-1.40, safePitch - 0.22);
          const tipFloor = sceneSystem.getTerrainHeightAt(_worldPos.x, _worldPos.z) + 0.12;
          if ((tipCol.blocked || wristCol.blocked) && _worldPos.y > tipFloor + 0.10 && safeElbow < 2.82) {
            safeElbow = Math.min(2.82, safeElbow + 0.30);
          } else {
            const hitCol = tipCol.blocked ? tipCol : wristCol.blocked ? wristCol : elbowCol;
            const facing = state.world.heading + state.body.yaw * deg2rad;
            const alignLeft = Math.cos(facing) * hitCol.hitNormalX - Math.sin(facing) * hitCol.hitNormalZ;
            safeYaw = THREE.MathUtils.clamp(safeYaw + (alignLeft >= 0 ? 1 : -1) * 0.24, -1.25, 1.25);
          }
        }
      }

      // Ground-clearance guard on target pose (check tip & elbow against their OWN local terrain height!)
      const floorSafe = applyGroundClearance(safeYaw, safePitch, safeElbow, arm.holdingDebris, false);
      safePitch = floorSafe.pitch;
      safeElbow = floorSafe.elbow;

      // Apply smooth rate-limited slew toward safe target so arm NEVER teleports in a single frame
      const slew = Math.min(1, dt * 14);
      const maxYawStep = 4.4 * dt;
      const maxPitchStep = 5.0 * dt;
      const maxElbowStep = 8.4 * dt;
      appliedYawRad += THREE.MathUtils.clamp((safeYaw - appliedYawRad) * slew, -maxYawStep, maxYawStep);
      appliedPitchRad += THREE.MathUtils.clamp((safePitch - appliedPitchRad) * slew, -maxPitchStep, maxPitchStep);
      appliedElbowRad += THREE.MathUtils.clamp((safeElbow - appliedElbowRad) * slew, -maxElbowStep, maxElbowStep);
      appliedWristRad += (desWrist - appliedWristRad) * slew;
    } else {
      // During Emergency Shutdown keep pose frozen, gently propping arm/held debris up as solid ground meets it
      const shutSafe = applyGroundClearance(appliedYawRad, appliedPitchRad, appliedElbowRad, arm.holdingDebris, true);
      const maxShutPitch = 6.2 * dt;
      const maxShutElbow = 4.2 * dt;
      appliedPitchRad += THREE.MathUtils.clamp(shutSafe.pitch - appliedPitchRad, -maxShutPitch, maxShutPitch);
      appliedElbowRad += THREE.MathUtils.clamp(shutSafe.elbow - appliedElbowRad, -maxShutElbow, maxShutElbow);
    }

    // Apply persistent pose (during Emergency Shutdown this preserves the exact frozen pose!)
    shoulderJoint.rotation.y = appliedYawRad;
    shoulderPitchPivot.rotation.x = appliedPitchRad;
    elbowJoint.rotation.x = appliedElbowRad;
    wristJoint.rotation.z = appliedWristRad;

    // Animate 2-finger claw open/close (grip outside debris chunk cleanly when holding)
    const minClosed = arm.holdingDebris ? 0.072 : 0.028;
    const openOffset = minClosed + arm.clawOpen * 0.048;
    const openAngle = arm.clawOpen * 0.34;
    leftFinger.position.x = openOffset;
    rightFinger.position.x = -openOffset;
    leftFinger.rotation.y = openAngle;
    rightFinger.rotation.y = -openAngle;

    // Keep minimap synced with held debris world position
    if (arm.holdingDebris) {
      sceneSystem.grabbableDebris.getWorldPosition(_worldPos);
      state.environment.debrisBlocks[0].x = _worldPos.x;
      state.environment.debrisBlocks[0].z = _worldPos.z;
    }
  }

  return {
    armRoot,
    shoulderJoint,
    elbowJoint,
    wristJoint,
    leftFinger,
    rightFinger,
    startGrabDemo,
    releaseDebris,
    update,
  };
}
