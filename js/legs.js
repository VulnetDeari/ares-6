import * as THREE from 'three';

const L0 = 0.22; // Coxa offset
const L1 = 0.78; // Upper leg length
const L2 = 0.92; // Lower leg length
const FOOT_H = 0.06;

// Tripod A: FL, MR, RL | Tripod B: FR, ML, RR
const LEG_CONFIGS = [
  { id: 'FL', mount: [ 0.46, -0.02,  0.56], baseYaw: -0.52, stance: [ 1.18,  1.06], tripod: 0 },
  { id: 'ML', mount: [ 0.50, -0.02,  0.00], baseYaw:  0.00, stance: [ 1.36,  0.00], tripod: 1 },
  { id: 'RL', mount: [ 0.46, -0.02, -0.56], baseYaw:  0.52, stance: [ 1.18, -1.06], tripod: 0 },
  { id: 'FR', mount: [-0.46, -0.02,  0.56], baseYaw: -Math.PI + 0.52, stance: [-1.18,  1.06], tripod: 1 },
  { id: 'MR', mount: [-0.50, -0.02,  0.00], baseYaw:  Math.PI,        stance: [-1.36,  0.00], tripod: 0 },
  { id: 'RR', mount: [-0.46, -0.02, -0.56], baseYaw:  Math.PI - 0.52, stance: [-1.18, -1.06], tripod: 1 },
];

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createLegsSystem(robot, sceneSystem) {
  const { robotRoot, body, materials, registerDebugHelper } = robot;
  const legs = [];
  const legById = {};

  for (const cfg of LEG_CONFIGS) {
    const legRoot = new THREE.Group();
    legRoot.name = `leg_${cfg.id}`;
    legRoot.rotation.y = cfg.baseYaw;
    robotRoot.add(legRoot);

    const hipJoint = new THREE.Group();
    hipJoint.name = 'hipJoint';
    legRoot.add(hipJoint);
    registerDebugHelper(hipJoint, 0.24);

    // Hip servo drum + mounting yoke
    const hipDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.15, 16), materials.jointMetal);
    hipDrum.castShadow = true;
    hipJoint.add(hipDrum);

    const hipBand = new THREE.Mesh(new THREE.CylinderGeometry(0.079, 0.079, 0.032, 16), materials.rescueYellow);
    hipBand.position.y = 0.03;
    hipJoint.add(hipBand);

    const coxaLink = new THREE.Mesh(new THREE.BoxGeometry(L0, 0.085, 0.11), materials.armorDark);
    coxaLink.position.x = L0 * 0.5;
    coxaLink.castShadow = true;
    hipJoint.add(coxaLink);

    // Upper Leg (Femur)
    const upperLeg = new THREE.Group();
    upperLeg.name = 'upperLeg';
    upperLeg.position.x = L0;
    hipJoint.add(upperLeg);

    // Shoulder pitch pivot drum
    const femurPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.145, 14), materials.jointMetal);
    femurPivot.rotation.x = Math.PI / 2;
    femurPivot.castShadow = true;
    upperLeg.add(femurPivot);

    // Twin structural beams for mechanical look
    for (const zOff of [-0.042, 0.042]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(L1, 0.065, 0.026), materials.armorMid);
      strut.position.set(L1 * 0.5, 0, zOff);
      strut.castShadow = true;
      upperLeg.add(strut);
    }

    // Armored hazard plate on upper leg
    const upperPlate = new THREE.Mesh(new THREE.BoxGeometry(L1 * 0.56, 0.082, 0.095), materials.hazardStripe);
    upperPlate.position.set(L1 * 0.46, 0.015, 0);
    upperPlate.castShadow = true;
    upperLeg.add(upperPlate);

    // Hydraulic cylinder + chrome piston rod on upper leg
    const pistonBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, L1 * 0.44, 10), materials.armorDark);
    pistonBarrel.rotation.z = Math.PI / 2;
    pistonBarrel.position.set(L1 * 0.30, 0.068, 0);
    upperLeg.add(pistonBarrel);

    const pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, L1 * 0.42, 10), materials.pistonChrome);
    pistonRod.rotation.z = Math.PI / 2;
    pistonRod.position.set(L1 * 0.65, 0.068, 0);
    upperLeg.add(pistonRod);

    // Knee Joint
    const kneeJoint = new THREE.Group();
    kneeJoint.name = 'kneeJoint';
    kneeJoint.position.x = L1;
    upperLeg.add(kneeJoint);
    registerDebugHelper(kneeJoint, 0.22);

    const kneeDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.145, 16), materials.jointMetal);
    kneeDrum.rotation.x = Math.PI / 2;
    kneeDrum.castShadow = true;
    kneeJoint.add(kneeDrum);

    const kneeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.156, 14), materials.rescueYellow);
    kneeCap.rotation.x = Math.PI / 2;
    kneeJoint.add(kneeCap);

    // Lower Leg (Tibia)
    const lowerLeg = new THREE.Group();
    lowerLeg.name = 'lowerLeg';
    kneeJoint.add(lowerLeg);

    const tibiaMain = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, L2, 10), materials.armorDark);
    tibiaMain.rotation.z = -Math.PI / 2;
    tibiaMain.position.x = L2 * 0.5;
    tibiaMain.castShadow = true;
    lowerLeg.add(tibiaMain);

    const tibiaGuard = new THREE.Mesh(new THREE.BoxGeometry(L2 * 0.46, 0.062, 0.072), materials.armorMid);
    tibiaGuard.position.set(L2 * 0.32, 0.02, 0);
    tibiaGuard.castShadow = true;
    lowerLeg.add(tibiaGuard);

    // Lower hydraulic damper rod
    const lowerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, L2 * 0.52, 8), materials.pistonChrome);
    lowerRod.rotation.z = Math.PI / 2;
    lowerRod.position.set(L2 * 0.55, -0.046, 0);
    lowerLeg.add(lowerRod);

    // Ankle Joint
    const ankleJoint = new THREE.Group();
    ankleJoint.name = 'ankleJoint';
    ankleJoint.position.x = L2;
    lowerLeg.add(ankleJoint);

    const ankleBall = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), materials.jointMetal);
    ankleJoint.add(ankleBall);

    // Foot Pad (bottom touches y = -FOOT_H)
    const foot = new THREE.Group();
    foot.name = 'foot';
    ankleJoint.add(foot);

    const footCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.035, 14), materials.armorMid);
    footCap.position.y = -0.025;
    footCap.castShadow = true;
    foot.add(footCap);

    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.088, 0.03, 14), materials.rubberMat);
    footPad.position.y = -0.048;
    footPad.castShadow = footPad.receiveShadow = true;
    foot.add(footPad);

    const footLedMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x22c55e,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    const footLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.008, 8, 18), footLedMat);
    footLedRing.rotation.x = Math.PI / 2;
    footLedRing.position.y = -0.038;
    foot.add(footLedRing);

    const legObj = {
      id: cfg.id,
      cfg,
      legRoot,
      hipJoint,
      upperLeg,
      kneeJoint,
      lowerLeg,
      ankleJoint,
      foot,
      footLedMat,
      mountLocal: new THREE.Vector3(...cfg.mount),
      currentLift: 0,
    };
    legs.push(legObj);
    legById[cfg.id] = legObj;
  }

  // Reusable scratch vectors (zero per-frame allocation)
  const _hipPos = new THREE.Vector3();
  const _worldFoot = new THREE.Vector3();

  function update(dt, elapsed, state) {
    const loco = state.locomotion;
    const speedFactor = loco.walkSpeed / 100;
    const stepAmp = 0.06 + (loco.stepHeight / 100) * 0.24;
    const deg2rad = Math.PI / 180;

    // Advance locomotion phase & world motion
    if (!state.shutdown && loco.mode !== 'idle') {
      const rateScale = loco.mode === 'crawl' ? 0.65 : loco.mode === 'climb' ? 0.85 : 1.0;
      const freq = (1.6 + speedFactor * 4.4) * rateScale;
      loco.phase += dt * freq;

      const forwardX = Math.sin(state.world.heading);
      const forwardZ = Math.cos(state.world.heading);

      if (loco.mode === 'walk' || loco.mode === 'crawl') {
        const vel = (loco.mode === 'crawl' ? 0.42 : 0.78) * (0.25 + speedFactor * 0.95);
        const nx = state.world.x + forwardX * vel * dt;
        const nz = state.world.z + forwardZ * vel * dt;
        // Keep inside disaster test arena bounds
        if (Math.hypot(nx, nz) < 4.2) {
          state.world.x = nx;
          state.world.z = nz;
        } else {
          // Gentle turn-back so continuous walking stays framed in arena
          state.world.heading += dt * 0.95;
        }
      } else if (loco.mode === 'rotate') {
        state.world.heading += dt * (0.45 + speedFactor * 1.15);
      } else if (loco.mode === 'climb') {
        loco.climbProgress = Math.min(1, loco.climbProgress + dt * 0.16);
        const targetZ = 0.2 + loco.climbProgress * 3.1;
        state.world.x += (0 - state.world.x) * Math.min(1, dt * 3);
        state.world.z += (targetZ - state.world.z) * Math.min(1, dt * 2.5);
        state.world.heading += (0 - state.world.heading) * Math.min(1, dt * 4);
        state.timeline.label = 'OBSTACLE CLIMB';
        state.timeline.progress = Math.round(loco.climbProgress * 100);
        if (loco.climbProgress >= 1) {
          loco.mode = 'idle';
          state.timeline.label = 'IDLE';
          state.timeline.progress = 0;
          // Logged by caller/mission state if desired
        }
      }
    }

    const headingSin = Math.sin(state.world.heading);
    const headingCos = Math.cos(state.world.heading);

    // Keep hip sockets and stance aligned across full Body Yaw (-180..180 deg)
    // Allow subtle +/-8 deg torso twist with planted feet, then rotate stance smoothly
    const bodyYawRad = state.body.yaw * deg2rad;
    const maxTorsoTwist = 8 * deg2rad;
    const stanceYaw =
      Math.abs(bodyYawRad) <= maxTorsoTwist
        ? 0
        : bodyYawRad - Math.sign(bodyYawRad) * maxTorsoTwist;
    const cosStance = Math.cos(stanceYaw);
    const sinStance = Math.sin(stanceYaw);

    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      const cfg = leg.cfg;
      const legState = state.legs[leg.id];

      // Position and align legRoot with chassis hip socket inside robotRoot space
      const legBaseYaw = cfg.baseYaw + bodyYawRad;
      _hipPos.copy(leg.mountLocal).applyQuaternion(robot.bodyQuat).add(body.position);
      leg.legRoot.position.copy(_hipPos);
      leg.legRoot.rotation.y = legBaseYaw;

      // Compute tripod gait swing/stance offsets
      let strideX = 0;
      let strideZ = 0;
      let liftTarget = legState.lifted ? 0.36 : 0;
      let status = state.shutdown ? 'idle' : 'grounded';

      const isFaultLeg = state.mission.faultActive && leg.id === 'ML';

      if (!state.shutdown && loco.mode !== 'idle') {
        const legPhase = loco.phase + (cfg.tripod === 1 ? Math.PI : 0);
        const s = Math.sin(legPhase);
        const c = Math.cos(legPhase);
        const swing = Math.max(0, s);

        if (loco.mode === 'rotate') {
          const rAngle = c * 0.24 * (0.35 + speedFactor * 0.65);
          strideX = -cfg.stance[1] * rAngle;
          strideZ = cfg.stance[0] * rAngle;
        } else {
          const strideLen = (loco.mode === 'crawl' ? 0.24 : 0.32) * (0.35 + speedFactor * 0.65);
          strideZ = c * strideLen;
        }

        const extraClimbLift = loco.mode === 'climb' ? 0.12 : 0;
        liftTarget = Math.max(liftTarget, swing * (stepAmp + extraClimbLift));

        if (swing > 0.45) {
          status = 'lifting';
        } else if (swing > 0.08) {
          status = 'moving';
        } else {
          status = 'grounded';
        }
      } else if (!state.shutdown && legState.lifted) {
        status = 'lifting';
      }

      if (isFaultLeg && !state.shutdown) {
        status = 'error';
        // Slight erratic twitch on faulty leg
        liftTarget = Math.max(liftTarget, 0.09 + Math.abs(Math.sin(elapsed * 11)) * 0.08 * state.mission.faultSeverity);
      }

      legState.status = status;
      leg.currentLift += (liftTarget - leg.currentLift) * Math.min(1, dt * 14);

      // Compute rotated foot stance in robotRoot space & terrain elevation in world space
      const sx = cfg.stance[0] + strideX;
      const sz = cfg.stance[1] + strideZ;
      const footLocalX = sx * cosStance + sz * sinStance;
      const footLocalZ = -sx * sinStance + sz * cosStance;
      _worldFoot.set(
        state.world.x + footLocalX * headingCos + footLocalZ * headingSin,
        0,
        state.world.z - footLocalX * headingSin + footLocalZ * headingCos
      );
      const terrainY = sceneSystem.getTerrainHeightAt(_worldFoot.x, _worldFoot.z);

      // Analytical 2-segment Spider IK (Elbow-Up)
      const dx = footLocalX - _hipPos.x;
      const dy = FOOT_H + terrainY + leg.currentLift - _hipPos.y;
      const dz = footLocalZ - _hipPos.z;

      const targetYaw = Math.atan2(-dz, dx);
      const hipYaw = clamp(wrapAngle(targetYaw - legBaseYaw), -0.85, 0.85);

      const horizDist = Math.hypot(dx, dz);
      const rx = Math.max(0.22, horizDist - L0);
      const ry = dy;
      const dist = clamp(Math.hypot(rx, ry), Math.abs(L1 - L2) + 0.05, L1 + L2 - 0.03);

      const alpha = Math.atan2(ry, rx);
      const cosBeta = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
      const beta = Math.acos(cosBeta);
      const upperAngle = alpha + beta;

      const cosGamma = clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1);
      const gamma = Math.acos(cosGamma);
      const kneeAngle = -(Math.PI - gamma);
      const ankleAngle = -(upperAngle + kneeAngle);

      // Apply IK + Individual Leg Control overrides (Sec 4)
      const faultJitter = isFaultLeg && !state.shutdown ? Math.sin(elapsed * 15) * 0.08 * state.mission.faultSeverity : 0;
      leg.hipJoint.rotation.y = hipYaw + legState.hip * deg2rad + faultJitter;
      leg.upperLeg.rotation.z = upperAngle;
      leg.kneeJoint.rotation.z = kneeAngle + legState.knee * deg2rad - faultJitter * 1.3;
      leg.ankleJoint.rotation.z = ankleAngle + legState.ankle * deg2rad;

      // Foot LED color mirrors live leg status
      if (status === 'error') {
        const blink = Math.sin(elapsed * 11) > 0;
        leg.footLedMat.color.setHex(0xef4444);
        leg.footLedMat.emissive.setHex(0xef4444);
        leg.footLedMat.emissiveIntensity = blink ? 3.2 : 0.3;
      } else if (status === 'lifting' || status === 'moving') {
        leg.footLedMat.color.setHex(0x00d8f5);
        leg.footLedMat.emissive.setHex(0x00d8f5);
        leg.footLedMat.emissiveIntensity = 1.9;
      } else if (status === 'idle') {
        leg.footLedMat.color.setHex(0x475569);
        leg.footLedMat.emissive.setHex(0x000000);
        leg.footLedMat.emissiveIntensity = 0;
      } else {
        leg.footLedMat.color.setHex(0x22c55e);
        leg.footLedMat.emissive.setHex(0x22c55e);
        leg.footLedMat.emissiveIntensity = 1.25;
      }
    }
  }

  return {
    legs,
    legById,
    update,
  };
}
