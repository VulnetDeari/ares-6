import * as THREE from 'three';

const UPPER_LEN = 0.56;
const FORE_LEN = 0.48;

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
  grabAnchor.position.set(0, 0, 0.21);
  wristJoint.add(grabAnchor);

  // Reusable scratch objects
  const _worldPos = new THREE.Vector3();
  const _localTarget = new THREE.Vector3();
  let shoulderPitchCurrent = -0.34;
  let shoulderPitchTarget = -0.34;
  let grabApproachYaw = 26;

  function placeDebrisInFrontOfRobot() {
    const s = store.state;
    const facing = s.world.heading + s.body.yaw * (Math.PI / 180);
    const sinF = Math.sin(facing);
    const cosF = Math.cos(facing);
    // Place at local (+0.42, 0.13, +1.56) aligned with chassis facing (heading + body yaw)
    const lx = 0.42;
    const lz = 1.56;
    const wx = s.world.x + lx * cosF + lz * sinF;
    const wz = s.world.z - lx * sinF + lz * cosF;
    if (sceneSystem.grabbableDebris.parent !== sceneSystem.envGroup) {
      sceneSystem.envGroup.add(sceneSystem.grabbableDebris);
    }
    sceneSystem.grabbableDebris.position.set(wx, 0.13, wz);
    sceneSystem.grabbableDebris.rotation.set(0, facing, 0);
    s.environment.debrisBlocks[0].x = wx;
    s.environment.debrisBlocks[0].z = wz;
  }

  function startGrabDemo() {
    const s = store.state;
    if (s.shutdown) {
      store.log('Arm blocked: systems in shutdown state', 'warn');
      return;
    }

    // Stop walking so arm can reliably grab debris
    s.locomotion.mode = 'idle';

    // Ensure transforms are current, then check reach relative to rotated armRoot
    armRoot.updateWorldMatrix(true, false);
    _localTarget.copy(sceneSystem.grabbableDebris.position);
    armRoot.worldToLocal(_localTarget);
    const horizDist = Math.hypot(_localTarget.x, _localTarget.z);
    const prelimYawDeg = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(_localTarget.x, Math.max(0.05, _localTarget.z))));
    if (horizDist > 1.32 || horizDist < 0.32 || _localTarget.z < 0.22 || prelimYawDeg > 56 || s.arm.holdingDebris) {
      releaseDebris(true);
      placeDebrisInFrontOfRobot();
      _localTarget.copy(sceneSystem.grabbableDebris.position);
      armRoot.worldToLocal(_localTarget);
    }

    // Compute exact yaw angle toward debris in armRoot space (accounts for world heading + body yaw)
    const yawRad = Math.atan2(_localTarget.x, Math.max(0.25, _localTarget.z));
    grabApproachYaw = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(yawRad), -58, 58);

    s.arm.grabSequence = 'approaching';
    s.arm.grabTimer = 0;
    s.arm.targetClawOpen = 1;
    store.log('Debris removal sequence started', 'info');
    store.notify('arm');
  }

  function releaseDebris(silent = false) {
    const s = store.state;
    const debris = sceneSystem.grabbableDebris;
    if (s.arm.holdingDebris || debris.parent === grabAnchor) {
      debris.getWorldPosition(_worldPos);
      sceneSystem.envGroup.add(debris);
      debris.position.set(_worldPos.x, 0.13, _worldPos.z);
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

  function update(dt, elapsed, state) {
    const arm = state.arm;
    const rate = Math.min(1, dt * 6.5);

    // 5-phase Grab Debris Demo state machine
    if (!state.shutdown && arm.grabSequence !== 'idle') {
      arm.grabTimer += dt;
      if (arm.grabSequence === 'approaching') {
        arm.targetShoulder = grabApproachYaw;
        shoulderPitchTarget = 0.52;
        arm.targetElbow = 26;
        arm.targetWrist = 0;
        arm.targetClawOpen = 1;
        state.timeline.label = 'GRAB: APPROACH';
        state.timeline.progress = Math.min(20, Math.round((arm.grabTimer / 0.85) * 20));
        if (arm.grabTimer >= 0.85) {
          arm.grabSequence = 'grasping';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'grasping') {
        arm.targetShoulder = grabApproachYaw;
        shoulderPitchTarget = 0.62;
        arm.targetElbow = 18;
        arm.targetClawOpen = 0;
        state.timeline.label = 'GRAB: CLAMP';
        state.timeline.progress = 20 + Math.min(20, Math.round((arm.grabTimer / 0.55) * 20));
        if (arm.grabTimer >= 0.42 && !arm.holdingDebris) {
          grabAnchor.add(sceneSystem.grabbableDebris);
          sceneSystem.grabbableDebris.position.set(0, 0, 0);
          sceneSystem.grabbableDebris.rotation.set(0, 0, 0);
          arm.holdingDebris = true;
          store.log('Claw secured debris chunk', 'ok');
        }
        if (arm.grabTimer >= 0.55) {
          arm.grabSequence = 'lifting';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'lifting') {
        arm.targetShoulder = grabApproachYaw;
        shoulderPitchTarget = -0.35;
        arm.targetElbow = 48;
        arm.targetClawOpen = 0;
        state.timeline.label = 'GRAB: LIFT';
        state.timeline.progress = 40 + Math.min(20, Math.round((arm.grabTimer / 0.8) * 20));
        if (arm.grabTimer >= 0.8) {
          arm.grabSequence = 'moving';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'moving') {
        arm.targetShoulder = -48;
        shoulderPitchTarget = 0.25;
        arm.targetElbow = 24;
        arm.targetWrist = 25;
        arm.targetClawOpen = 0;
        state.timeline.label = 'GRAB: RELOCATE';
        state.timeline.progress = 60 + Math.min(22, Math.round((arm.grabTimer / 1.0) * 22));
        if (arm.grabTimer >= 1.0) {
          arm.grabSequence = 'releasing';
          arm.grabTimer = 0;
        }
      } else if (arm.grabSequence === 'releasing') {
        arm.targetShoulder = -48;
        shoulderPitchTarget = 0.56;
        arm.targetElbow = 20;
        arm.targetClawOpen = 1;
        state.timeline.label = 'GRAB: RELEASE';
        state.timeline.progress = 82 + Math.min(10, Math.round((arm.grabTimer / 0.55) * 10));
        if (arm.grabTimer >= 0.22 && arm.holdingDebris) {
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
    } else if (arm.grabSequence === 'idle') {
      // Natural compact ready posture derived gently from manual elbow pose
      shoulderPitchTarget = state.shutdown ? 0.35 : -0.34 + (arm.targetElbow - 38) * 0.0025;
    }

    // Smooth joint interpolation
    arm.shoulder += (arm.targetShoulder - arm.shoulder) * rate;
    arm.elbow += (arm.targetElbow - arm.elbow) * rate;
    arm.wrist += (arm.targetWrist - arm.wrist) * rate;
    arm.clawOpen += (arm.targetClawOpen - arm.clawOpen) * Math.min(1, dt * 10);
    shoulderPitchCurrent += (shoulderPitchTarget - shoulderPitchCurrent) * rate;

    const deg2rad = Math.PI / 180;
    shoulderJoint.rotation.y = arm.shoulder * deg2rad;
    shoulderPitchPivot.rotation.x = shoulderPitchCurrent;
    elbowJoint.rotation.x = arm.elbow * deg2rad;
    wristJoint.rotation.z = arm.wrist * deg2rad;

    // Animate 2-finger claw open/close
    const openOffset = 0.028 + arm.clawOpen * 0.048;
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
