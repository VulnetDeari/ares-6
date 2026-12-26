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
      manualLift: 0,
      avoidLift: 0,
      smoothTerrainY: 0,
      footWorld: new THREE.Vector3(),
      swingStart: new THREE.Vector3(),
      swingTarget: new THREE.Vector3(),
      rawIdealWorld: new THREE.Vector3(),
      idealWorld: new THREE.Vector3(),
      hipWorld: new THREE.Vector3(),
      inSwing: false,
      avoidLifting: false,
      repositionActive: false,
      initialized: false,
      lastHipYaw: 0,
      lastHipOverride: 0,
      lastKneeOverride: 0,
      lastAnkleOverride: 0,
    };
    legs.push(legObj);
    legById[cfg.id] = legObj;
  }

  // Reusable scratch vectors (zero per-frame allocation)
  const _hipPos = new THREE.Vector3();
  let climbStage = 'traverse';
  let lastMode = 'idle';
  let lastWorldRef = null;
  let lastWorldHeading = 0;
  let lastBodyYawRad = 0;
  let avoidTurnDir = 1;
  let avoidTimer = 0;
  let idleStepTripod = -1;
  let idleStepU = 0;
  let lastIdleTripod = 1;

  // Exact-IK 4-point leg chain penetration check (foot, lower tibia, knee, upper femur)
  function legChainPenetration(fx, fz, hipWx, hipWy, hipWz, footY = 0.08, margin = 0) {
    const rx = fx - hipWx;
    const rz = fz - hipWz;
    const rDist = Math.hypot(rx, rz);
    if (rDist < 0.34 || rDist > 1.66) return 99;

    const ux = rx / rDist;
    const uz = rz / rDist;
    const ikRx = Math.max(0.06, rDist - L0);
    const ikRy = FOOT_H + footY - hipWy;
    const dist = clamp(Math.hypot(ikRx, ikRy), Math.abs(L1 - L2) + 0.05, L1 + L2 - 0.03);
    const alpha = Math.atan2(ikRy, ikRx);
    const cosBeta = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    const upperAngle = alpha + Math.acos(cosBeta);

    const kneeR = L0 + L1 * Math.cos(upperAngle);
    const kneeY = hipWy + L1 * Math.sin(upperAngle);
    const kx = hipWx + ux * kneeR;
    const kz = hipWz + uz * kneeR;
    const u0x = hipWx + ux * L0;
    const u0z = hipWz + uz * L0;

    let pen = 0;
    const checkPt = (px, py, pz, r) => {
      const c = sceneSystem.resolveHorizontalCollision(px, pz, r + margin, false, py);
      if (c.blocked) {
        const d = Math.hypot(c.x - px, c.z - pz);
        if (d > pen) pen = d;
      }
    };
    checkPt(fx, footY + 0.05, fz, 0.185);
    checkPt((fx + kx) * 0.5, (footY + 0.05 + kneeY) * 0.5, (fz + kz) * 0.5, 0.155);
    checkPt(kx, kneeY, kz, 0.14);
    checkPt((u0x + kx) * 0.5, (hipWy + kneeY) * 0.5, (u0z + kz) * 0.5, 0.125);
    return pen;
  }

  // Deterministic sector-clamped landing solver (exact IK knee + optional end-of-stance sweep check)
  // Note: for elbow-up Spider IK (L1=0.78, L2=0.92), knee projection is smallest near r=0.72..0.92 m and grows if tucked <0.55 m;
  // therefore prefer moderate radii + sideways yaw swing up to +/-1.22 rad to fold the entire leg parallel to walls.
  const LAND_CANDIDATES = [
    [1.00,  0.00], [0.84,  0.00], [0.70,  0.00],
    [1.00,  0.26], [1.00, -0.26], [0.84,  0.28], [0.84, -0.28], [0.70,  0.30], [0.70, -0.30],
    [0.84,  0.56], [0.84, -0.56], [0.70,  0.58], [0.70, -0.58], [1.00,  0.56], [1.00, -0.56],
    [0.84,  0.86], [0.84, -0.86], [0.70,  0.88], [0.70, -0.88], [1.00,  0.86], [1.00, -0.86],
    [0.84,  1.12], [0.84, -1.12], [0.70,  1.16], [0.70, -1.16], [0.88,  1.26], [0.88, -1.26],
  ];
  function findSafeLanding(
    fx, fz, hipWx, hipWy, hipWz, worldBaseYaw, footY = 0.08, endHipWx = hipWx, endHipWz = hipWz,
    refX = null, refZ = null
  ) {
    const rx = fx - hipWx;
    const rz = fz - hipWz;
    const baseR = clamp(Math.hypot(rx, rz), 0.62, 1.56);
    const desiredYaw = Math.atan2(-rz, rx);
    const clampedRel = clamp(wrapAngle(desiredYaw - worldBaseYaw), -1.02, 1.02);
    const startYaw = worldBaseYaw + clampedRel;
    const clampedX = hipWx + Math.cos(startYaw) * baseR;
    const clampedZ = hipWz - Math.sin(startYaw) * baseR;
    const anchorX = refX !== null ? refX : clampedX;
    const anchorZ = refZ !== null ? refZ : clampedZ;

    const evalPen = (cx, cz, m) => {
      const p1 = legChainPenetration(cx, cz, hipWx, hipWy, hipWz, footY, m);
      if (p1 > 0 || (endHipWx === hipWx && endHipWz === hipWz)) return p1;
      return legChainPenetration(cx, cz, endHipWx, hipWy, endHipWz, footY, m);
    };

    const p0 = evalPen(clampedX, clampedZ, 0.14);
    if (p0 === 0) return { x: clampedX, z: clampedZ, pen: 0 };

    // Prefer generous 14 cm extra berth; fall back to 6 cm tight corridor clearance
    let bestWideX = 0, bestWideZ = 0, bestWideDistSq = Infinity;
    let bestTightX = 0, bestTightZ = 0, bestTightDistSq = Infinity;
    let minPen = evalPen(clampedX, clampedZ, 0.06);
    let minPenX = clampedX;
    let minPenZ = clampedZ;

    for (let ci = 0; ci < LAND_CANDIDATES.length; ci++) {
      const [sc, ang] = LAND_CANDIDATES[ci];
      const r = Math.max(0.60, baseR * sc);
      const rel = clamp(clampedRel + ang, -1.30, 1.30);
      const yaw = worldBaseYaw + rel;
      const cx = hipWx + Math.cos(yaw) * r;
      const cz = hipWz - Math.sin(yaw) * r;
      const pw = evalPen(cx, cz, 0.14);
      const dSq = (cx - anchorX) * (cx - anchorX) + (cz - anchorZ) * (cz - anchorZ);
      if (pw === 0) {
        if (dSq < bestWideDistSq) {
          bestWideDistSq = dSq;
          bestWideX = cx;
          bestWideZ = cz;
        }
        if ((ci < 3 || (ci >= 3 && ci % 2 === 0)) && bestWideDistSq < 0.85) {
          return { x: bestWideX, z: bestWideZ, pen: 0 };
        }
      } else {
        const pt = evalPen(cx, cz, 0.06);
        if (pt === 0) {
          if (dSq < bestTightDistSq) {
            bestTightDistSq = dSq;
            bestTightX = cx;
            bestTightZ = cz;
          }
        } else if (pt < minPen) {
          minPen = pt;
          minPenX = cx;
          minPenZ = cz;
        }
      }
    }
    if (bestWideDistSq < Infinity) return { x: bestWideX, z: bestWideZ, pen: 0 };
    if (bestTightDistSq < Infinity) return { x: bestTightX, z: bestTightZ, pen: 0 };
    return { x: minPenX, z: minPenZ, pen: minPen };
  }

  // Advance foot smoothly toward target without cutting straight through an obstacle (strictly <= maxStep)
  function safeStepFoot(curX, curZ, tgtX, tgtZ, maxStep, hipWx, hipWy, hipWz, footY, worldBaseYaw) {
    const stepped = stepToward(curX, curZ, tgtX, tgtZ, maxStep);
    const penStep = legChainPenetration(stepped.x, stepped.z, hipWx, hipWy, hipWz, footY, 0.12);
    if (penStep === 0) return stepped;
    // Direct chord enters obstacle buffer: compare obstacle-normal push, knee-optimal radius & CW/CCW arcs within maxStep
    const rx = curX - hipWx;
    const rz = curZ - hipWz;
    const rDist = Math.hypot(rx, rz);
    let bestX = stepped.x;
    let bestZ = stepped.z;
    let bestPen = penStep;
    let bestTgtD = Infinity;
    const curRelYaw = Math.abs(wrapAngle(Math.atan2(-rz, rx) - worldBaseYaw));
    const maxRelYaw = Math.min(1.36, Math.max(1.32, curRelYaw));
    const tryCand = (rawX, rawZ) => {
      const c = stepToward(curX, curZ, rawX, rawZ, maxStep);
      const yaw = Math.atan2(-(c.z - hipWz), c.x - hipWx);
      if (Math.abs(wrapAngle(yaw - worldBaseYaw)) > maxRelYaw) return;
      const p = legChainPenetration(c.x, c.z, hipWx, hipWy, hipWz, footY, 0.12);
      const td = Math.hypot(c.x - tgtX, c.z - tgtZ);
      if (p < bestPen - 1e-4 || (Math.abs(p - bestPen) <= 1e-4 && td < bestTgtD)) {
        bestPen = p;
        bestX = c.x;
        bestZ = c.z;
        bestTgtD = td;
      }
    };
    const pushFoot = sceneSystem.resolveHorizontalCollision(curX, curZ, 0.28, false, footY + 0.05);
    if (pushFoot.blocked) {
      tryCand(curX + pushFoot.hitNormalX * maxStep, curZ + pushFoot.hitNormalZ * maxStep);
    }
    const midX = (curX + hipWx) * 0.5;
    const midZ = (curZ + hipWz) * 0.5;
    const pushMid = sceneSystem.resolveHorizontalCollision(midX, midZ, 0.26, false, (footY + hipWy) * 0.5 + 0.15);
    if (pushMid.blocked) {
      tryCand(curX + pushMid.hitNormalX * maxStep, curZ + pushMid.hitNormalZ * maxStep);
    }
    const curYaw = Math.atan2(-rz, rx);
    // Pull toward r = 0.82 m (minimizes elbow-up knee outward reach!)
    if (rDist > 1e-4) {
      const optR = rDist + clamp(0.82 - rDist, -maxStep, maxStep);
      tryCand(hipWx + (rx / rDist) * optR, hipWz + (rz / rDist) * optR);
    }
    const arcR = clamp(rDist + clamp(0.82 - rDist, -maxStep * 0.4, maxStep * 0.4), 0.60, 1.46);
    const dAng = Math.min(0.32, (maxStep * 0.96) / Math.max(0.60, rDist));
    for (const dir of [1, -1]) {
      const ny = curYaw + dir * dAng;
      tryCand(hipWx + Math.cos(ny) * arcR, hipWz - Math.sin(ny) * arcR);
    }
    return { x: bestX, z: bestZ };
  }

  function stepToward(curX, curZ, tgtX, tgtZ, maxStep) {
    const dx = tgtX - curX;
    const dz = tgtZ - curZ;
    const d = Math.hypot(dx, dz);
    if (d <= maxStep || d < 1e-6) return { x: tgtX, z: tgtZ };
    const s = maxStep / d;
    return { x: curX + dx * s, z: curZ + dz * s };
  }

  function update(dt, elapsed, state) {
    const loco = state.locomotion;
    const speedFactor = loco.walkSpeed / 100;
    const stepAmp = 0.06 + (loco.stepHeight / 100) * 0.24;
    const deg2rad = Math.PI / 180;
    const bodyYawRad = state.body.yaw * deg2rad;

    // Detect clean simulation reset via fresh state.world object reference from store.reset()
    const didReset = state.world !== lastWorldRef;
    lastWorldRef = state.world;
    if (didReset) {
      for (let i = 0; i < legs.length; i++) {
        legs[i].initialized = false;
        legs[i].lastHipYaw = 0;
        legs[i].inSwing = false;
        legs[i].avoidLifting = false;
        legs[i].avoidLift = 0;
        legs[i].smoothTerrainY = 0;
        legs[i].repositionActive = false;
        legs[i].manualLift = 0;
      }
      climbStage = 'traverse';
      lastWorldHeading = state.world.heading;
      lastBodyYawRad = bodyYawRad;
      avoidTurnDir = 1;
      avoidTimer = 0;
      idleStepTripod = -1;
      idleStepU = 0;
      lastIdleTripod = 1;
    }

    if (loco.mode === 'climb' && lastMode !== 'climb') {
      const nearStart =
        Math.abs(state.world.x) < 0.35 &&
        state.world.z >= -0.35 &&
        state.world.z <= 0.75 &&
        Math.abs(wrapAngle(state.world.heading)) < 0.22;
      climbStage = nearStart ? 'traverse' : 'approach';
    }
    if (loco.mode !== 'idle') {
      idleStepTripod = -1;
      idleStepU = 0;
    }
    lastMode = loco.mode;

    const prevX = state.world.x;
    const prevZ = state.world.z;
    const rateScale = loco.mode === 'crawl' ? 0.65 : loco.mode === 'climb' ? 0.85 : 1.0;
    const freq = (1.6 + speedFactor * 4.4) * rateScale;
    // Match turn angular rate to tripod step cadence across all modes so planted feet stay low-slip
    const maxTurnRate = Math.min(0.42 + speedFactor * 0.68, freq * 0.182);

    // Advance locomotion phase & world motion with obstacle collision resolution
    if (!state.shutdown && loco.mode !== 'idle') {
      loco.phase += dt * freq;

      if (loco.mode === 'walk' || loco.mode === 'crawl') {
        if (avoidTimer > 0) avoidTimer = Math.max(0, avoidTimer - dt);

        // Steer toward mission goal (e.g. Tunnel Inspection) whenever not actively clearing an obstacle
        let pivotToGoal = false;
        if (loco.targetGoal && avoidTimer <= 0) {
          const gx = loco.targetGoal.x - state.world.x;
          const gz = loco.targetGoal.z - state.world.z;
          const gDist = Math.hypot(gx, gz);
          if (gDist < 0.42) {
            const faceTunnel = Math.atan2(-2.3 - state.world.x, -3.9 - state.world.z);
            const faceErr = wrapAngle(faceTunnel - (state.world.heading + bodyYawRad));
            if (Math.abs(faceErr) < 0.08) {
              loco.targetGoal = null;
              loco.mode = 'idle';
            } else {
              state.world.heading += clamp(faceErr, -dt * maxTurnRate, dt * maxTurnRate);
              pivotToGoal = true;
            }
          } else {
            const desiredH = Math.atan2(gx, gz);
            const err = wrapAngle(desiredH - (state.world.heading + bodyYawRad));
            state.world.heading += clamp(err, -dt * maxTurnRate, dt * maxTurnRate);
            if (Math.abs(err) > 0.55) pivotToGoal = true;
          }
        }

        if (loco.mode !== 'idle' && !pivotToGoal) {
          const travelHeading = state.world.heading + bodyYawRad;
          const forwardX = Math.sin(travelHeading);
          const forwardZ = Math.cos(travelHeading);
          const vel = (loco.mode === 'crawl' ? 0.42 : 0.78) * (0.25 + speedFactor * 0.95);
          const nx = state.world.x + forwardX * vel * dt;
          const nz = state.world.z + forwardZ * vel * dt;

          const walkRad = loco.targetGoal ? 1.15 : 1.32;
          const col = sceneSystem.resolveHorizontalCollision(nx, nz, walkRad, true, null);
          state.world.x = col.x;
          state.world.z = col.z;

          // Early forward clearance probe + outward perimeter curve so robot avoids stalling without over-turning in open space
          const probeDist = loco.targetGoal ? 0.44 : 0.78;
          const probeRad = loco.targetGoal ? 0.76 : 0.86;
          const probe = sceneSystem.resolveHorizontalCollision(
            col.x + forwardX * probeDist,
            col.z + forwardZ * probeDist,
            probeRad,
            true,
            null
          );
          const perimR = Math.hypot(col.x, col.z);
          const outwardDot = perimR > 0.1 ? (col.x * forwardX + col.z * forwardZ) / perimR : 0;
          const nearPerim = !loco.targetGoal && perimR > 3.05 && outwardDot > 0.05;

          if (col.blocked || probe.blocked || nearPerim) {
            const hitNX = col.blocked ? col.hitNormalX : probe.blocked ? probe.hitNormalX : -col.x / perimR;
            const hitNZ = col.blocked ? col.hitNormalZ : probe.blocked ? probe.hitNormalZ : -col.z / perimR;
            // Lock turn direction during active avoidance to prevent V-corner ping-pong
            if (avoidTimer <= 0) {
              // d(forward)/d(heading) = (cos h, -sin h) = (forwardZ, -forwardX); positive dot steers AWAY
              const alignLeft = forwardZ * hitNX - forwardX * hitNZ;
              if (Math.abs(alignLeft) >= 0.14) {
                avoidTurnDir = alignLeft >= 0 ? 1 : -1;
              } else if (loco.targetGoal) {
                const toGoalH = Math.atan2(loco.targetGoal.x - state.world.x, loco.targetGoal.z - state.world.z);
                avoidTurnDir = wrapAngle(toGoalH - travelHeading) >= 0 ? 1 : -1;
              } else {
                avoidTurnDir = alignLeft >= 0 ? 1 : -1;
              }
            }
            avoidTimer = loco.targetGoal ? 1.55 : 0.95;
            state.world.heading += avoidTurnDir * dt * maxTurnRate;
          }
          sceneSystem.pushGrabbableDebris(state.world.x, state.world.z, 0.85, state.arm.holdingDebris);
        }
      } else if (loco.mode === 'rotate') {
        state.world.heading += dt * maxTurnRate;
        // Gently ease chassis clear of obstacles at bounded speed (no 1-frame teleport when starting near block)
        const col = sceneSystem.resolveHorizontalCollision(state.world.x, state.world.z, 1.42, true, null);
        if (col.blocked) {
          const dxC = col.x - state.world.x;
          const dzC = col.z - state.world.z;
          const dC = Math.hypot(dxC, dzC);
          const maxPush = Math.min(dC, 0.68 * dt);
          if (dC > 1e-4) {
            state.world.x += (dxC / dC) * maxPush;
            state.world.z += (dzC / dC) * maxPush;
          }
        }
      } else if (loco.mode === 'climb') {
        state.body.targetYaw = 0;
        const vel = 0.58 * (0.55 + speedFactor * 0.55);
        if (climbStage === 'approach') {
          const toX = 0 - state.world.x;
          const toZ = 0.25 - state.world.z;
          const dist = Math.hypot(toX, toZ);
          if (dist < 0.26) {
            climbStage = 'align';
          } else {
            const desiredH = Math.atan2(toX, toZ);
            const err = wrapAngle(desiredH - state.world.heading);
            state.world.heading += clamp(err, -dt * maxTurnRate, dt * maxTurnRate);
            if (Math.abs(err) < 0.65) {
              const nx = state.world.x + Math.sin(state.world.heading) * vel * dt;
              const nz = state.world.z + Math.cos(state.world.heading) * vel * dt;
              const col = sceneSystem.resolveHorizontalCollision(nx, nz, 1.15, true, null);
              state.world.x = col.x;
              state.world.z = col.z;
            }
          }
          state.timeline.label = 'CLIMB: APPROACH';
          state.timeline.progress = 5;
        } else if (climbStage === 'align') {
          const err = wrapAngle(0 - state.world.heading);
          if (Math.abs(err) < 0.08) {
            state.world.heading = 0;
            climbStage = 'traverse';
          } else {
            state.world.heading += clamp(err, -dt * maxTurnRate, dt * maxTurnRate);
          }
          state.timeline.label = 'CLIMB: ALIGN';
          state.timeline.progress = 10;
        } else {
          // Traverse smoothly forward across the concrete climbSlab (z: 0.2 -> 3.6)
          const errH = wrapAngle(0 - state.world.heading);
          state.world.heading += clamp(errH, -dt * maxTurnRate, dt * maxTurnRate);
          const corrX = clamp(-state.world.x * 1.5, -0.35, 0.35);
          state.world.x += corrX * dt;
          state.world.z += vel * dt;
          sceneSystem.pushGrabbableDebris(state.world.x, state.world.z, 0.85, state.arm.holdingDebris);
          loco.climbProgress = clamp((state.world.z - 0.2) / 3.4, 0, 1);
          state.timeline.label = 'OBSTACLE CLIMB';
          state.timeline.progress = Math.round(loco.climbProgress * 100);
          if (loco.climbProgress >= 1) {
            loco.mode = 'idle';
            state.timeline.label = 'IDLE';
            state.timeline.progress = 0;
          }
        }
      }
    }

    // Keep robotRoot world transform in sync with same-frame locomotion before IK & downstream arm/sensors
    robotRoot.position.set(state.world.x, 0, state.world.z);
    robotRoot.rotation.y = state.world.heading;

    const actualVx = dt > 1e-4 ? (state.world.x - prevX) / dt : 0;
    const actualVz = dt > 1e-4 ? (state.world.z - prevZ) / dt : 0;
    const headingDiff = wrapAngle(state.world.heading - lastWorldHeading);
    // Detect instantaneous external placement (e.g. test teleport) so legs snap cleanly to new world pose
    const externalTeleport = Math.abs(headingDiff) > 0.5;
    const actualAngVel = dt > 1e-4 && !externalTeleport ? headingDiff / dt : 0;
    lastWorldHeading = state.world.heading;
    const actualBodyYawVel = dt > 1e-4 ? wrapAngle(bodyYawRad - lastBodyYawRad) / dt : 0;
    lastBodyYawRad = bodyYawRad;
    const totalAngVel = actualAngVel + actualBodyYawVel;

    const headingSin = Math.sin(state.world.heading);
    const headingCos = Math.cos(state.world.heading);

    // Keep hip sockets and stance aligned across full Body Yaw (-180..180 deg)
    const maxTorsoTwist = 8 * deg2rad;
    const stanceYaw =
      Math.abs(bodyYawRad) <= maxTorsoTwist
        ? 0
        : bodyYawRad - Math.sign(bodyYawRad) * maxTorsoTwist;
    const cosStance = Math.cos(stanceYaw);
    const sinStance = Math.sin(stanceYaw);
    const halfCycleT = Math.PI / Math.max(0.5, freq);
    const twoPi = Math.PI * 2;

    // Pass 1: compute hip world positions and obstacle-cleared ideal world stances for all 6 legs
    let maxErr0 = 0;
    let maxErr1 = 0;
    let midSwingTripod = -1;
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      const cfg = leg.cfg;
      const legBaseYaw = cfg.baseYaw + bodyYawRad;
      const worldLegBaseYaw = legBaseYaw + state.world.heading;
      _hipPos.copy(leg.mountLocal).applyQuaternion(robot.bodyQuat).add(body.position);
      leg.legRoot.position.copy(_hipPos);
      leg.legRoot.rotation.y = legBaseYaw;

      const hipWx = state.world.x + _hipPos.x * headingCos + _hipPos.z * headingSin;
      const hipWz = state.world.z - _hipPos.x * headingSin + _hipPos.z * headingCos;
      leg.hipWorld.set(hipWx, _hipPos.y, hipWz);

      const idealLocalX = cfg.stance[0] * cosStance + cfg.stance[1] * sinStance;
      const idealLocalZ = -cfg.stance[0] * sinStance + cfg.stance[1] * cosStance;
      const rawIdealX = state.world.x + idealLocalX * headingCos + idealLocalZ * headingSin;
      const rawIdealZ = state.world.z - idealLocalX * headingSin + idealLocalZ * headingCos;
      leg.rawIdealWorld.set(rawIdealX, 0, rawIdealZ);

      const needInit =
        !leg.initialized ||
        externalTeleport ||
        Math.hypot(leg.footWorld.x - rawIdealX, leg.footWorld.z - rawIdealZ) > 3.2;
      leg.justInitialized = needInit;
      if (needInit || (loco.mode === 'idle' && idleStepTripod === -1)) {
        const idealSafe = findSafeLanding(rawIdealX, rawIdealZ, hipWx, _hipPos.y, hipWz, worldLegBaseYaw, 0.08);
        leg.idealWorld.set(idealSafe.x, 0, idealSafe.z);
        if (needInit) {
          leg.footWorld.set(idealSafe.x, 0, idealSafe.z);
          leg.swingStart.copy(leg.footWorld);
          leg.swingTarget.copy(leg.footWorld);
          leg.lastHipYaw = 0;
          leg.inSwing = false;
          leg.avoidLifting = false;
          leg.avoidLift = 0;
          leg.smoothTerrainY = sceneSystem.getTerrainHeightAt(idealSafe.x, idealSafe.z);
          leg.repositionActive = false;
          leg.initialized = true;
        }
      } else {
        leg.idealWorld.set(rawIdealX, 0, rawIdealZ);
      }

      const err = Math.hypot(leg.footWorld.x - leg.idealWorld.x, leg.footWorld.z - leg.idealWorld.z);
      if (cfg.tripod === 0) maxErr0 = Math.max(maxErr0, err);
      else maxErr1 = Math.max(maxErr1, err);
      if (leg.inSwing || leg.avoidLifting) midSwingTripod = cfg.tripod;
    }

    // Coordinate alternating tripod stepping when idle (Body Yaw adjustments & smooth stop settling)
    let idleStepCompleted = false;
    const idleStepRate = 10.6;
    if (!state.shutdown && loco.mode === 'idle') {
      const computeIdleTarget = (leg) => {
        const stepDur = 1 / idleStepRate;
        const maxIdleYawRad = 300 * deg2rad;
        const remYaw = state.body.targetYaw * deg2rad - bodyYawRad;
        // Lead ahead by ~1.20 idle steps so Body Yaw 90/180 deg never hits hip clamp on planted tripod
        const predDelta = clamp(remYaw, -maxIdleYawRad * stepDur * 1.20, maxIdleYawRad * stepDur * 1.20);
        const predBodyYaw = bodyYawRad + predDelta;
        const predStanceYaw =
          Math.abs(predBodyYaw) <= maxTorsoTwist
            ? 0
            : predBodyYaw - Math.sign(predBodyYaw) * maxTorsoTwist;
        const cS = Math.cos(predStanceYaw);
        const sS = Math.sin(predStanceYaw);
        const ilX = leg.cfg.stance[0] * cS + leg.cfg.stance[1] * sS;
        const ilZ = -leg.cfg.stance[0] * sS + leg.cfg.stance[1] * cS;
        const rX = state.world.x + ilX * headingCos + ilZ * headingSin;
        const rZ = state.world.z - ilX * headingSin + ilZ * headingCos;
        return findSafeLanding(rX, rZ, leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, leg.cfg.baseYaw + predBodyYaw + state.world.heading, 0.08);
      };

      if (idleStepTripod === -1) {
        let startU = -1;
        if (midSwingTripod !== -1) {
          idleStepTripod = midSwingTripod;
          startU = 0.20;
        } else if (Math.max(maxErr0, maxErr1) > 0.025) {
          const pref = lastIdleTripod === 0 ? 1 : 0;
          const prefErr = pref === 0 ? maxErr0 : maxErr1;
          idleStepTripod = prefErr > 0.025 ? pref : (1 - pref);
          startU = 0;
        }
        if (startU >= 0) {
          idleStepU = startU;
          for (let i = 0; i < legs.length; i++) {
            const leg = legs[i];
            const err = Math.hypot(leg.footWorld.x - leg.idealWorld.x, leg.footWorld.z - leg.idealWorld.z);
            leg.repositionActive =
              leg.cfg.tripod === idleStepTripod &&
              (startU > 0 ? (leg.inSwing || leg.avoidLifting || err > 0.015) : err > 0.018);
            if (leg.repositionActive) {
              leg.swingStart.copy(leg.footWorld);
              const tgt = computeIdleTarget(leg);
              leg.swingTarget.set(tgt.x, 0, tgt.z);
            }
          }
        }
      }
      if (idleStepTripod !== -1) {
        idleStepU = Math.min(1, idleStepU + dt * idleStepRate);
        if (idleStepU >= 1) idleStepCompleted = true;
      }
    }

    // Prioritize stance obstacle avoidance by deepest penetration while guaranteeing >= 1 solidly grounded foot (0 ms all-6-air)
    let stanceGroundedBudget = 0;
    const stanceUrgent = [];
    if (!state.shutdown && loco.mode !== 'idle') {
      for (let i = 0; i < legs.length; i++) {
        const l = legs[i];
        l.allowStanceAvoid = false;
        const rp = (((loco.phase + (l.cfg.tripod === 1 ? Math.PI : 0)) % twoPi) + twoPi) % twoPi;
        if (rp < Math.PI) continue;
        const hipD = Math.hypot(l.footWorld.x - l.hipWorld.x, l.footWorld.z - l.hipWorld.z);
        const solidlyGrounded = !l.avoidLifting && l.avoidLift <= 0.005 && !l.inSwing && hipD < 1.56;
        if (solidlyGrounded) stanceGroundedBudget++;
        const stTy = sceneSystem.getTerrainHeightAt(l.footWorld.x, l.footWorld.z);
        const pen = legChainPenetration(l.footWorld.x, l.footWorld.z, l.hipWorld.x, l.hipWorld.y, l.hipWorld.z, stTy, 0.12);
        if (pen > 0) {
          if (l.avoidLifting) {
            l.allowStanceAvoid = true;
          } else {
            stanceUrgent.push({ leg: l, pen, solidlyGrounded });
          }
        }
      }
      if (stanceUrgent.length > 1) stanceUrgent.sort((a, b) => b.pen - a.pen);
      for (let i = 0; i < stanceUrgent.length; i++) {
        const u = stanceUrgent[i];
        if (u.solidlyGrounded) {
          if (stanceGroundedBudget < 2) continue;
          stanceGroundedBudget--;
          u.leg.allowStanceAvoid = true;
        } else if (stanceGroundedBudget >= 1) {
          u.leg.allowStanceAvoid = true;
        }
      }
    }

    // Frame-rate-independent velocity caps (m/s * dt) so 30 fps & 60 fps behave identically without teleports
    const swingStepCap = 9.4 * dt;
    const avoidStepCap = 10.6 * dt;
    const avoidLiftStep = 3.8 * dt;
    const reachStepCap = 3.6 * dt;
    const idleStepCap = 14.5 * dt;

    // Pass 2: update foot placement, status & analytical 2-segment Spider IK for each leg
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      const cfg = leg.cfg;
      const legState = state.legs[leg.id];
      const legBaseYaw = cfg.baseYaw + bodyYawRad;
      const worldLegBaseYaw = legBaseYaw + state.world.heading;
      _hipPos.copy(leg.legRoot.position);
      const rawIdealX = leg.rawIdealWorld.x;
      const rawIdealZ = leg.rawIdealWorld.z;

      let gaitLift = 0;
      let manualTarget = legState.lifted ? 0.36 : 0;
      let status = state.shutdown ? 'idle' : 'grounded';
      const isFaultLeg = state.mission.faultActive && leg.id === 'ML';

      if (!state.shutdown && loco.mode !== 'idle') {
        const rawPhase = (((loco.phase + (cfg.tripod === 1 ? Math.PI : 0)) % twoPi) + twoPi) % twoPi;
        const isSwingNow = rawPhase < Math.PI;
        const swingU = isSwingNow ? rawPhase / Math.PI : 0;
        const swingArc = isSwingNow ? Math.sin(swingU * Math.PI) : 0;

        if (isSwingNow) {
          leg.avoidLifting = false;
          // Lock swingStart & full-stance-swept safe swingTarget ONCE at lift-off (zero mid-swing teleports!)
          if (!leg.inSwing) {
            leg.swingStart.copy(leg.footWorld);
            const relX = rawIdealX - state.world.x;
            const relZ = rawIdealZ - state.world.z;
            const leadAng = clamp(totalAngVel * halfCycleT * 1.25, -0.44, 0.44);
            const cosA = Math.cos(leadAng);
            const sinA = Math.sin(leadAng);
            const rotRelX = relX * cosA + relZ * sinA;
            const rotRelZ = -relX * sinA + relZ * cosA;
            const leadLinX = clamp(actualVx * halfCycleT * 1.25, -0.46, 0.46);
            const leadLinZ = clamp(actualVz * halfCycleT * 1.25, -0.46, 0.46);
            // Predict touchdown hip (t = halfCycleT) & end-of-stance hip (t = 2*halfCycleT) so knee clears entire stance
            const tdAng = clamp(totalAngVel * halfCycleT, -0.42, 0.42);
            const cosTd = Math.cos(tdAng);
            const sinTd = Math.sin(tdAng);
            const tdCx = state.world.x + clamp(actualVx * halfCycleT, -0.42, 0.42);
            const tdCz = state.world.z + clamp(actualVz * halfCycleT, -0.42, 0.42);
            const tdHipX = tdCx + (leg.hipWorld.x - state.world.x) * cosTd + (leg.hipWorld.z - state.world.z) * sinTd;
            const tdHipZ = tdCz - (leg.hipWorld.x - state.world.x) * sinTd + (leg.hipWorld.z - state.world.z) * cosTd;

            const endAng = clamp(totalAngVel * halfCycleT * 1.9, -0.68, 0.68);
            const cosEnd = Math.cos(endAng);
            const sinEnd = Math.sin(endAng);
            const endCx = state.world.x + clamp(actualVx * halfCycleT * 1.9, -0.78, 0.78);
            const endCz = state.world.z + clamp(actualVz * halfCycleT * 1.9, -0.78, 0.78);
            const endHipX = endCx + (leg.hipWorld.x - state.world.x) * cosEnd + (leg.hipWorld.z - state.world.z) * sinEnd;
            const endHipZ = endCz - (leg.hipWorld.x - state.world.x) * sinEnd + (leg.hipWorld.z - state.world.z) * cosEnd;

            const rawLandX = state.world.x + rotRelX + leadLinX;
            const rawLandZ = state.world.z + rotRelZ + leadLinZ;
            const safeLand = findSafeLanding(
              rawLandX, rawLandZ, tdHipX, leg.hipWorld.y, tdHipZ, worldLegBaseYaw + tdAng, 0.08, endHipX, endHipZ
            );
            leg.swingTarget.set(safeLand.x, 0, safeLand.z);
            leg.inSwing = true;
          }

          const smoothU = swingU * swingU * (3 - 2 * swingU);
          let nextX = leg.swingStart.x + (leg.swingTarget.x - leg.swingStart.x) * smoothU;
          let nextZ = leg.swingStart.z + (leg.swingTarget.z - leg.swingStart.z) * smoothU;
          const extraClimbLift = loco.mode === 'climb' ? 0.12 : 0;
          gaitLift = swingArc * (stepAmp + extraClimbLift);

          // Smoothly guide airborne foot/knee clear of obstacles early (12 cm extra buffer, dt-scaled velocity cap)
          const swTy = sceneSystem.getTerrainHeightAt(nextX, nextZ);
          const swFootY = swTy + Math.max(gaitLift, leg.avoidLift);
          if (legChainPenetration(nextX, nextZ, leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, swFootY, 0.12) > 0) {
            const detour = findSafeLanding(
              nextX, nextZ, leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, worldLegBaseYaw, swFootY,
              leg.hipWorld.x, leg.hipWorld.z, leg.footWorld.x, leg.footWorld.z
            );
            const stepped = safeStepFoot(
              leg.footWorld.x, leg.footWorld.z, detour.x, detour.z, avoidStepCap,
              leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, swFootY, worldLegBaseYaw
            );
            nextX = stepped.x;
            nextZ = stepped.z;
            // Gently boost swing clearance if passing right beside a low beam/block
            if (legChainPenetration(nextX, nextZ, leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, swTy + gaitLift, 0.08) > 0) {
              leg.avoidLift = Math.min(0.28, leg.avoidLift + avoidLiftStep);
              gaitLift = Math.max(gaitLift, leg.avoidLift);
            } else {
              leg.avoidLift = Math.max(0, leg.avoidLift - avoidLiftStep);
            }
            if (swingU > 0.55) {
              const tgtStep = stepToward(leg.swingTarget.x, leg.swingTarget.z, detour.x, detour.z, avoidStepCap);
              leg.swingTarget.set(tgtStep.x, 0, tgtStep.z);
            }
          } else {
            const stepped = safeStepFoot(
              leg.footWorld.x, leg.footWorld.z, nextX, nextZ, swingStepCap,
              leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, swFootY, worldLegBaseYaw
            );
            nextX = stepped.x;
            nextZ = stepped.z;
            leg.avoidLift = Math.max(0, leg.avoidLift - avoidLiftStep);
            gaitLift = Math.max(gaitLift, leg.avoidLift);
          }
          leg.footWorld.x = nextX;
          leg.footWorld.z = nextZ;
          status = swingArc > 0.45 ? 'lifting' : 'moving';
        } else {
          // Stance phase: foot stays planted unless prioritized obstacle clearance is active
          leg.inSwing = false;
          if (leg.allowStanceAvoid) {
            const stTy = sceneSystem.getTerrainHeightAt(leg.footWorld.x, leg.footWorld.z);
            leg.avoidLifting = true;
            leg.avoidLift = Math.min(0.26, leg.avoidLift + avoidLiftStep);
            const safe = findSafeLanding(
              leg.footWorld.x, leg.footWorld.z, leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, worldLegBaseYaw, stTy + leg.avoidLift,
              leg.hipWorld.x, leg.hipWorld.z, leg.footWorld.x, leg.footWorld.z
            );
            const moved = safeStepFoot(
              leg.footWorld.x, leg.footWorld.z, safe.x, safe.z, avoidStepCap,
              leg.hipWorld.x, leg.hipWorld.y, leg.hipWorld.z, stTy + leg.avoidLift, worldLegBaseYaw
            );
            leg.footWorld.x = moved.x;
            leg.footWorld.z = moved.z;
            gaitLift = leg.avoidLift;
            status = 'lifting';
          } else {
            leg.avoidLifting = false;
            leg.avoidLift = Math.max(0, leg.avoidLift - avoidLiftStep);
            if (leg.avoidLift > 0.01) gaitLift = leg.avoidLift;
            // Only ease a planted stance foot at real physical IK reach or hip-yaw limits (zero artificial floor drag!)
            const dxH = leg.footWorld.x - leg.hipWorld.x;
            const dzH = leg.footWorld.z - leg.hipWorld.z;
            const hipD = Math.hypot(dxH, dzH);
            const footYaw = Math.atan2(-dzH, dxH);
            const relYaw = wrapAngle(footYaw - worldLegBaseYaw);
            if (hipD > 1.56 || hipD < 0.44 || Math.abs(relYaw) > 1.33) {
              const cR = clamp(hipD, 0.46, 1.54);
              const cYaw = worldLegBaseYaw + clamp(relYaw, -1.32, 1.32);
              const moved = stepToward(
                leg.footWorld.x, leg.footWorld.z,
                leg.hipWorld.x + Math.cos(cYaw) * cR, leg.hipWorld.z - Math.sin(cYaw) * cR,
                reachStepCap
              );
              leg.footWorld.x = moved.x;
              leg.footWorld.z = moved.z;
            }
            status = leg.avoidLift > 0.03 ? 'moving' : 'grounded';
          }
        }
      } else if (!state.shutdown) {
        leg.avoidLifting = false;
        leg.avoidLift = 0;
        if (idleStepTripod === cfg.tripod && leg.repositionActive) {
          // Finish horizontal move while still airborne (u <= 0.78) so touchdown is vertical with zero floor drag
          if (idleStepCompleted) {
            const finalStep = stepToward(leg.footWorld.x, leg.footWorld.z, leg.swingTarget.x, leg.swingTarget.z, idleStepCap);
            leg.footWorld.set(finalStep.x, 0, finalStep.z);
            gaitLift = 0;
            leg.inSwing = false;
            leg.repositionActive = false;
            status = 'moving';
          } else {
            const swingArc = Math.sin(idleStepU * Math.PI);
            const hU = Math.min(1, idleStepU / 0.78);
            const linX = leg.swingStart.x + (leg.swingTarget.x - leg.swingStart.x) * hU;
            const linZ = leg.swingStart.z + (leg.swingTarget.z - leg.swingStart.z) * hU;
            const tuck = 1 - 0.16 * Math.sin(hU * Math.PI);
            const nextX = state.world.x + (linX - state.world.x) * tuck;
            const nextZ = state.world.z + (linZ - state.world.z) * tuck;
            const stepped = stepToward(leg.footWorld.x, leg.footWorld.z, nextX, nextZ, idleStepCap);
            leg.footWorld.x = stepped.x;
            leg.footWorld.z = stepped.z;
            gaitLift = swingArc * Math.max(0.11, stepAmp * 0.72);
            status = swingArc > 0.45 ? 'lifting' : 'moving';
          }
        } else {
          // Planted tripod stays locked in world space (zero grounded drag during Body Yaw / stop)
          leg.inSwing = false;
          if (legState.lifted) {
            status = 'lifting';
          }
        }
      } else {
        leg.inSwing = false;
        leg.avoidLifting = false;
        leg.avoidLift = 0;
      }

      if (isFaultLeg && !state.shutdown) {
        status = 'error';
        manualTarget = Math.max(manualTarget, 0.09 + Math.abs(Math.sin(elapsed * 11)) * 0.08 * state.mission.faultSeverity);
      }

      // Smooth only discrete manual/fault lift; gaitLift uses exact zero-lag sine arc so opposite tripods never both float
      leg.manualLift += (manualTarget - leg.manualLift) * Math.min(1, dt * 14);
      const totalLift = Math.max(gaitLift, leg.manualLift);

      // Transform world foot position back into robotRoot local space
      const dxW = leg.footWorld.x - state.world.x;
      const dzW = leg.footWorld.z - state.world.z;
      const footLocalX = dxW * headingCos - dzW * headingSin;
      const footLocalZ = dxW * headingSin + dzW * headingCos;
      const terrainY = sceneSystem.getTerrainHeightAt(leg.footWorld.x, leg.footWorld.z);
      // Smooth airborne terrain step transitions (e.g. crossing climbSlab side edge) while keeping grounded feet exact
      if (leg.justInitialized || didReset || externalTeleport) {
        leg.smoothTerrainY = terrainY;
      } else if (leg.inSwing || leg.avoidLifting || leg.repositionActive) {
        leg.smoothTerrainY += clamp(terrainY - leg.smoothTerrainY, -3.2 * dt, 3.2 * dt);
        if (totalLift < 0.03) leg.smoothTerrainY = Math.max(leg.smoothTerrainY, terrainY);
      } else {
        leg.smoothTerrainY = terrainY;
      }

      // Analytical 2-segment Spider IK (Elbow-Up)
      const dx = footLocalX - _hipPos.x;
      const dy = FOOT_H + leg.smoothTerrainY + totalLift - _hipPos.y;
      const dz = footLocalZ - _hipPos.z;

      const targetYaw = Math.atan2(-dz, dx);
      const rawHipYaw = clamp(wrapAngle(targetYaw - legBaseYaw), -1.38, 1.38);
      // Prevent instantaneous +/-1.38 wrap flips & >30cm/frame angular whips without lagging behind safeStepFoot
      const maxHipYawStep = (externalTeleport || didReset || leg.justInitialized) ? Math.PI : (loco.mode === 'idle' ? 16.0 : 15.0) * dt;
      const hipYaw = clamp(
        leg.lastHipYaw + clamp(rawHipYaw - leg.lastHipYaw, -maxHipYawStep, maxHipYawStep),
        -1.38,
        1.38
      );
      leg.lastHipYaw = hipYaw;

      const horizDist = Math.hypot(dx, dz);
      const rx = Math.max(0.06, horizDist - L0);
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

      // Freeze manual joint overrides during Emergency Shutdown
      if (!state.shutdown) {
        leg.lastHipOverride = legState.hip * deg2rad;
        leg.lastKneeOverride = legState.knee * deg2rad;
        leg.lastAnkleOverride = legState.ankle * deg2rad;
      }

      // Guard manual knee bend against driving the foot underground, and reflect lifted foot in status
      const faultJitter = isFaultLeg && !state.shutdown ? Math.sin(elapsed * 15) * 0.08 * state.mission.faultSeverity : 0;
      let effKnee = kneeAngle + leg.lastKneeOverride - faultJitter * 1.3;
      let effAnkle = ankleAngle + leg.lastAnkleOverride;
      const footCenterY = _hipPos.y + L1 * Math.sin(upperAngle) + L2 * Math.sin(upperAngle + effKnee);
      const minCenterY = terrainY + FOOT_H;
      if (footCenterY < minCenterY && leg.lastKneeOverride !== 0) {
        const reqSin = clamp((minCenterY - _hipPos.y - L1 * Math.sin(upperAngle)) / L2, -1, 1);
        effKnee = Math.asin(reqSin) - upperAngle;
      }
      const actualFootY = _hipPos.y + L1 * Math.sin(upperAngle) + L2 * Math.sin(upperAngle + effKnee) - FOOT_H;
      if (!state.shutdown && !isFaultLeg && actualFootY > terrainY + 0.045) {
        status = 'lifting';
      }

      legState.status = status;

      leg.hipJoint.rotation.y = hipYaw + leg.lastHipOverride + faultJitter;
      leg.upperLeg.rotation.z = upperAngle;
      leg.kneeJoint.rotation.z = effKnee;
      leg.ankleJoint.rotation.z = effAnkle;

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

    if (idleStepCompleted) {
      lastIdleTripod = idleStepTripod;
      idleStepTripod = -1;
      idleStepU = 0;
    }
  }

  return {
    legs,
    legById,
    update,
  };
}
