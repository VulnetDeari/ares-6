import * as THREE from 'three';

export function createDroneSystem(robot, sceneSystem, store) {
  const { robotRoot, materials, attachToBodyMount, registerDebugHelper } = robot;
  const { scene } = sceneSystem;

  // === DRONE DOCK ON ROBOT BACK ===
  const droneDock = new THREE.Group();
  droneDock.name = 'droneDock';
  robotRoot.add(droneDock);
  attachToBodyMount(droneDock, new THREE.Vector3(0.10, 0.17, -0.02));
  registerDebugHelper(droneDock, 0.22);

  const dockPad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.46), materials.dronePad);
  dockPad.castShadow = dockPad.receiveShadow = true;
  droneDock.add(dockPad);

  // Corner docking clamps
  for (const cx of [-0.21, 0.21]) {
    for (const cz of [-0.21, 0.21]) {
      const clampMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), materials.rescueYellow);
      clampMesh.position.set(cx, 0.02, cz);
      droneDock.add(clampMesh);
    }
  }

  // === SCOUT DRONE (added to scene so it orbits freely in world space) ===
  const scoutDrone = new THREE.Group();
  scoutDrone.name = 'scoutDrone';
  scoutDrone.rotation.order = 'YXZ';
  scene.add(scoutDrone);

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.065, 0.22), materials.armorDark);
  core.castShadow = true;
  scoutDrone.add(core);

  const topShell = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.16), materials.rescueYellow);
  topShell.position.y = 0.045;
  scoutDrone.add(topShell);

  // Camera gimbal pod under drone
  const camPod = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), materials.armorMid);
  camPod.position.set(0, -0.045, 0.06);
  scoutDrone.add(camPod);

  const camLens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), materials.lensGlass);
  camLens.position.set(0, -0.055, 0.094);
  camLens.rotation.x = 0.4;
  scoutDrone.add(camLens);

  // 4 Arms, Prop Guards, Rotating Blades, Nav LEDs
  const rotors = [];
  const blurDisks = [];
  const armAngles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75, -Math.PI * 0.25];
  const greenNavMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const redNavMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const blurMat = new THREE.MeshBasicMaterial({
    color: 0x94d8f5,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const ang = armAngles[i];
    const ax = Math.cos(ang) * 0.22;
    const az = Math.sin(ang) * 0.22;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.24), materials.armorMid);
    arm.position.set(ax * 0.55, 0.01, az * 0.55);
    arm.rotation.y = Math.atan2(ax, az);
    arm.castShadow = true;
    scoutDrone.add(arm);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.045, 10), materials.jointMetal);
    motor.position.set(ax, 0.024, az);
    scoutDrone.add(motor);

    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.008, 6, 20), materials.rescueYellow);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(ax, 0.036, az);
    scoutDrone.add(guard);

    // Nav LED (front = green, rear = red)
    const navLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), az > 0 ? greenNavMat : redNavMat);
    navLed.position.set(ax * 1.12, 0.01, az * 1.12);
    scoutDrone.add(navLed);

    const rotor = new THREE.Group();
    rotor.position.set(ax, 0.048, az);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.006, 0.018), materials.rubberMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.165), materials.rubberMat);
    rotor.add(blade1, blade2);
    scoutDrone.add(rotor);
    rotors.push(rotor);

    const blur = new THREE.Mesh(new THREE.CircleGeometry(0.084, 18), blurMat);
    blur.rotation.x = -Math.PI / 2;
    blur.position.set(ax, 0.05, az);
    blur.visible = false;
    scoutDrone.add(blur);
    blurDisks.push(blur);
  }

  // Dedicated downward-angled PerspectiveCamera for Live PIP feed
  const droneCamera = new THREE.PerspectiveCamera(58, 244 / 154, 0.1, 45);

  // Subtle drone spotlight down toward robot
  const droneBeaconLight = new THREE.PointLight(0x00d8f5, 0, 5.5, 1.8);
  droneBeaconLight.position.set(0, -0.08, 0);
  scoutDrone.add(droneBeaconLight);

  // Reusable scratch vectors
  const _dockWorld = new THREE.Vector3();
  const _dockQuat = new THREE.Quaternion();
  const _targetPos = new THREE.Vector3();
  const _lookAt = new THREE.Vector3();
  const _prevPos = new THREE.Vector3();

  let hoverTimer = 0;
  let rotorSpeed = 0;
  let launchProgress = 0;

  function launch() {
    const s = store.state;
    if (s.shutdown) {
      store.log('Drone launch blocked: systems offline', 'warn');
      return;
    }
    if (s.drone.state === 'orbiting' || s.drone.state === 'launching' || s.drone.state === 'hovering') {
      return;
    }
    s.drone.state = 'launching';
    launchProgress = 0;
    hoverTimer = 0;
    store.log('Drone launched', 'ok');
    store.notify('drone');
  }

  function recall() {
    const s = store.state;
    if (s.drone.state === 'docked' || s.drone.state === 'recalling') return;
    s.drone.state = 'recalling';
    store.log('Scout drone returning to dock', 'info');
    store.notify('drone');
  }

  function resetToDock() {
    const s = store.state;
    s.drone.state = 'docked';
    s.drone.altitude = 0;
    s.drone.orbitAngle = 0;
    hoverTimer = 0;
    launchProgress = 0;
    rotorSpeed = 0;
  }

  function update(dt, elapsed, state) {
    const d = state.drone;

    droneDock.getWorldPosition(_dockWorld);
    droneDock.getWorldQuaternion(_dockQuat);
    _prevPos.copy(scoutDrone.position);

    if (state.shutdown && d.state !== 'docked') {
      d.state = 'recalling';
    }

    const cruiseAlt = 2.15;
    const facing = state.world.heading + state.body.yaw * (Math.PI / 180);

    if (d.state === 'docked') {
      scoutDrone.position.copy(_dockWorld);
      scoutDrone.position.y += 0.055;
      scoutDrone.quaternion.copy(_dockQuat);
      d.altitude = 0;
      rotorSpeed = Math.max(0, rotorSpeed - dt * 25);
    } else if (d.state === 'launching') {
      rotorSpeed = Math.min(36, rotorSpeed + dt * 45);
      launchProgress = Math.min(1, launchProgress + dt * 0.75);
      const ease = 1 - Math.pow(1 - launchProgress, 3);
      scoutDrone.position.set(_dockWorld.x, _dockWorld.y + 0.055 + ease * cruiseAlt, _dockWorld.z);
      scoutDrone.rotation.set(0, facing, 0);
      d.altitude = Math.max(0, scoutDrone.position.y - _dockWorld.y);
      state.timeline.label = 'DRONE LAUNCH';
      state.timeline.progress = Math.round(launchProgress * 100);
      if (launchProgress >= 1) {
        d.state = 'hovering';
        hoverTimer = 0;
        d.orbitAngle = facing + 0.3;
        store.log('Scout drone hovering — entering orbit', 'info');
        store.notify('drone');
      }
    } else if (d.state === 'hovering') {
      rotorSpeed = 36;
      hoverTimer += dt;
      scoutDrone.position.set(
        _dockWorld.x,
        _dockWorld.y + cruiseAlt + Math.sin(elapsed * 4.2) * 0.05,
        _dockWorld.z
      );
      d.altitude = Math.max(0, scoutDrone.position.y - _dockWorld.y);
      if (hoverTimer >= 0.75) {
        d.state = 'orbiting';
        if (state.timeline.label === 'DRONE LAUNCH') {
          state.timeline.label = 'IDLE';
          state.timeline.progress = 0;
        }
        store.log(`Scout drone orbiting at ${d.orbitRadius.toFixed(1)} m radius`, 'ok');
        store.notify('drone');
      }
    } else if (d.state === 'orbiting') {
      rotorSpeed = 38;
      d.orbitAngle += dt * 0.78;
      _targetPos.set(
        state.world.x + Math.cos(d.orbitAngle) * d.orbitRadius,
        _dockWorld.y + cruiseAlt + Math.sin(elapsed * 2.5) * 0.12,
        state.world.z + Math.sin(d.orbitAngle) * d.orbitRadius
      );
      scoutDrone.position.lerp(_targetPos, Math.min(1, dt * 3.8));
      // YXZ order: yaw around world Y first, then local nose-down pitch & inward turn bank
      const moveX = scoutDrone.position.x - _prevPos.x;
      const moveZ = scoutDrone.position.z - _prevPos.z;
      const yaw = Math.atan2(moveX, moveZ);
      scoutDrone.rotation.set(0.14, yaw, 0.10);
      d.altitude = Math.max(0, scoutDrone.position.y - _dockWorld.y);
    } else if (d.state === 'recalling') {
      rotorSpeed = 32;
      _targetPos.set(_dockWorld.x, _dockWorld.y + 0.055, _dockWorld.z);
      // Track moving dock reliably at constant speed (> max robot walk speed) so docking succeeds while walking
      const horizErr = Math.hypot(scoutDrone.position.x - _dockWorld.x, scoutDrone.position.z - _dockWorld.z);
      if (horizErr > 0.25) {
        _targetPos.y = Math.max(_dockWorld.y + 1.5, scoutDrone.position.y);
      }
      const dist = scoutDrone.position.distanceTo(_targetPos);
      const step = Math.min(dist, 3.8 * dt);
      if (dist > 1e-4) {
        _prevPos.copy(_targetPos).sub(scoutDrone.position);
        scoutDrone.position.addScaledVector(_prevPos, step / dist);
      }
      scoutDrone.rotation.set(0, facing, 0);
      d.altitude = Math.max(0, scoutDrone.position.y - _dockWorld.y);
      const dockDist = Math.hypot(
        scoutDrone.position.x - _dockWorld.x,
        scoutDrone.position.y - (_dockWorld.y + 0.055),
        scoutDrone.position.z - _dockWorld.z
      );
      if (dockDist < 0.08) {
        d.state = 'docked';
        d.altitude = 0;
        store.log('Scout drone docked and charging', 'ok');
        store.notify('drone');
      }
    }

    // Spin rotors & toggle motion blur discs
    const airborne = d.state !== 'docked';
    for (let i = 0; i < 4; i++) {
      rotors[i].rotation.y += rotorSpeed * dt * (i % 2 === 0 ? 1 : -1);
      blurDisks[i].visible = airborne;
    }
    droneBeaconLight.intensity = airborne && !state.shutdown ? 1.8 : 0;

    // Sync worldPos for Minimap
    d.worldPos.x = scoutDrone.position.x;
    d.worldPos.y = scoutDrone.position.y;
    d.worldPos.z = scoutDrone.position.z;

    // Position droneCamera cleanly (above deck bow when docked, below gimbal when airborne)
    if (d.state === 'docked') {
      droneCamera.position.set(
        scoutDrone.position.x + Math.sin(facing) * 0.14,
        scoutDrone.position.y + 0.14,
        scoutDrone.position.z + Math.cos(facing) * 0.14
      );
      _lookAt.set(
        state.world.x + Math.sin(facing) * 4.5,
        0.55,
        state.world.z + Math.cos(facing) * 4.5
      );
    } else {
      droneCamera.position.set(
        scoutDrone.position.x,
        scoutDrone.position.y - 0.08,
        scoutDrone.position.z
      );
      _lookAt.set(
        state.world.x + Math.sin(facing) * 0.35,
        0.55,
        state.world.z + Math.cos(facing) * 0.35
      );
    }
    droneCamera.lookAt(_lookAt);
  }

  function renderPip(renderer, canvasEl, pipEl, state) {
    if (!state.drone.cameraFeed || pipEl.hidden) return;

    const canvasRect = canvasEl.getBoundingClientRect();
    const pipRect = pipEl.getBoundingClientRect();
    if (pipRect.width < 10 || pipRect.height < 10 || canvasRect.width < 10) return;

    const x = Math.round(pipRect.left - canvasRect.left);
    const y = Math.round(canvasRect.bottom - pipRect.bottom);
    const w = Math.round(pipRect.width);
    const h = Math.round(pipRect.height);

    droneCamera.aspect = w / h;
    droneCamera.updateProjectionMatrix();

    renderer.setScissorTest(true);
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    renderer.clearDepth();
    renderer.render(scene, droneCamera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, canvasRect.width, canvasRect.height);
  }

  return {
    droneDock,
    scoutDrone,
    droneCamera,
    launch,
    recall,
    resetToDock,
    update,
    renderPip,
  };
}
