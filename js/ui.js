export function createUIController(store, { sceneSystem, armSystem, sensorsSystem, droneSystem, missionSystem }) {
  const $ = (id) => document.getElementById(id);

  // Elements
  const leftPanel = $('left-panel');
  const rightPanel = $('right-panel');
  const btnToggleControls = $('btn-toggle-controls');
  const btnToggleTelemetry = $('btn-toggle-telemetry');
  const modeBadge = $('mode-badge');
  const modeBadgeText = $('mode-badge-text');
  const faultBanner = $('fault-banner');
  const dronePipFrame = $('drone-pip-frame');

  // Auto Stabilize buttons (top bar, banner, section 8)
  const stabilizeButtons = [
    $('top-auto-stabilize'),
    $('banner-auto-stabilize'),
    $('btn-auto-stabilize'),
  ];

  // Sliders & Outputs
  const sliders = {
    bodyHeight: { el: $('slider-body-height'), out: $('val-body-height'), fmt: (v) => `${Number(v).toFixed(2)} m` },
    bodyYaw: { el: $('slider-body-yaw'), out: $('val-body-yaw'), fmt: (v) => `${Math.round(v)}°` },
    bodyPitch: { el: $('slider-body-pitch'), out: $('val-body-pitch'), fmt: (v) => `${Math.round(v)}°` },
    bodyRoll: { el: $('slider-body-roll'), out: $('val-body-roll'), fmt: (v) => `${Math.round(v)}°` },
    walkSpeed: { el: $('slider-walk-speed'), out: $('val-walk-speed'), fmt: (v) => `${Math.round(v)}%` },
    stepHeight: { el: $('slider-step-height'), out: $('val-step-height'), fmt: (v) => `${Math.round(v)}%` },
    legHip: { el: $('slider-leg-hip'), out: $('val-leg-hip'), fmt: (v) => `${Math.round(v)}°` },
    legKnee: { el: $('slider-leg-knee'), out: $('val-leg-knee'), fmt: (v) => `${Math.round(v)}°` },
    legAnkle: { el: $('slider-leg-ankle'), out: $('val-leg-ankle'), fmt: (v) => `${Math.round(v)}°` },
    armShoulder: { el: $('slider-arm-shoulder'), out: $('val-arm-shoulder'), fmt: (v) => `${Math.round(v)}°` },
    armElbow: { el: $('slider-arm-elbow'), out: $('val-arm-elbow'), fmt: (v) => `${Math.round(v)}°` },
    armWrist: { el: $('slider-arm-wrist'), out: $('val-arm-wrist'), fmt: (v) => `${Math.round(v)}°` },
    headYaw: { el: $('slider-head-yaw'), out: $('val-head-yaw'), fmt: (v) => `${Math.round(v)}°` },
    headPitch: { el: $('slider-head-pitch'), out: $('val-head-pitch'), fmt: (v) => `${Math.round(v)}°` },
    mastHeight: { el: $('slider-mast-height'), out: $('val-mast-height'), fmt: (v) => `${Math.round(v)}%` },
    droneRadius: { el: $('slider-drone-radius'), out: $('val-drone-radius'), fmt: (v) => `${Number(v).toFixed(1)} m` },
  };

  // Toggles
  const toggles = {
    autonomous: $('toggle-autonomous'),
    debugFrames: $('toggle-debug-frames'),
    wireframe: $('toggle-wireframe'),
    sensorCones: $('toggle-sensor-cones'),
    lidar: $('toggle-lidar'),
    thermal: $('toggle-thermal'),
    searchLight: $('toggle-searchlight'),
    droneFeed: $('toggle-drone-feed'),
  };

  const legButtons = Array.from(document.querySelectorAll('.btn-leg'));
  const missionButtons = Array.from(document.querySelectorAll('.btn-mission'));

  function setSliderUI(key, val) {
    const item = sliders[key];
    item.el.value = String(val);
    item.out.textContent = item.fmt(val);
  }

  function guardActive(actionName) {
    if (store.state.shutdown) {
      store.log(`${actionName} blocked: Emergency Shutdown active`, 'warn');
      return false;
    }
    return true;
  }

  // === SECTION 1: ROBOT STATE ===
  $('btn-reset-sim').addEventListener('click', () => missionSystem.resetSimulation());
  $('btn-zero-pose').addEventListener('click', () => missionSystem.applyZeroPose());
  $('btn-emergency-shutdown').addEventListener('click', () => missionSystem.emergencyShutdown());
  $('btn-reboot-systems').addEventListener('click', () => missionSystem.rebootSystems());

  toggles.autonomous.addEventListener('change', (e) => {
    if (e.target.checked && !guardActive('Autonomous Mode')) {
      e.target.checked = false;
      return;
    }
    store.state.autonomous = e.target.checked;
    if (store.state.autonomous) {
      store.state.mission.modeLabel = 'AUTONOMOUS PATROL';
      store.log('Autonomous navigation & Lidar patrol enabled', 'ok');
    } else {
      store.state.locomotion.mode = 'idle';
      store.state.mission.modeLabel = 'STANDBY';
      store.log('Autonomous mode disabled — manual control active', 'info');
    }
    store.notify('state');
  });

  toggles.debugFrames.addEventListener('change', (e) => {
    store.state.showDebugFrames = e.target.checked;
    store.log(`Joint debug coordinate frames ${e.target.checked ? 'shown' : 'hidden'}`, 'info');
    store.notify('state');
  });

  toggles.wireframe.addEventListener('change', (e) => {
    store.state.showWireframe = e.target.checked;
    store.log(`Mesh wireframe overlay ${e.target.checked ? 'enabled' : 'disabled'}`, 'info');
    store.notify('state');
  });

  toggles.sensorCones.addEventListener('change', (e) => {
    store.state.showSensorCones = e.target.checked;
    store.log(`Volumetric sensor cones ${e.target.checked ? 'visible' : 'hidden'}`, 'info');
    store.notify('state');
  });

  // === SECTION 2: BODY CONTROLS ===
  sliders.bodyHeight.el.addEventListener('input', (e) => {
    if (!guardActive('Body Height')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.body.targetHeight = v;
    sliders.bodyHeight.out.textContent = sliders.bodyHeight.fmt(v);
  });
  sliders.bodyYaw.el.addEventListener('input', (e) => {
    if (!guardActive('Body Yaw')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.body.targetYaw = v;
    sliders.bodyYaw.out.textContent = sliders.bodyYaw.fmt(v);
  });
  sliders.bodyPitch.el.addEventListener('input', (e) => {
    if (!guardActive('Body Pitch')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.body.targetPitch = v;
    sliders.bodyPitch.out.textContent = sliders.bodyPitch.fmt(v);
  });
  sliders.bodyRoll.el.addEventListener('input', (e) => {
    if (!guardActive('Body Roll')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.body.targetRoll = v;
    sliders.bodyRoll.out.textContent = sliders.bodyRoll.fmt(v);
  });

  $('btn-pose-low').addEventListener('click', () => {
    if (!guardActive('Low Crawl Pose')) return;
    store.state.body.targetHeight = 0.30;
    store.state.body.targetPitch = 4;
    store.state.body.targetRoll = 0;
    store.log('Low Crawl Pose engaged (0.30 m clearance)', 'info');
    store.notify('body');
  });

  $('btn-pose-high').addEventListener('click', () => {
    if (!guardActive('High Clearance Pose')) return;
    store.state.body.targetHeight = 1.04;
    store.state.body.targetPitch = 0;
    store.state.body.targetRoll = 0;
    store.log('High Clearance Pose engaged (1.04 m clearance)', 'info');
    store.notify('body');
  });

  $('btn-pose-stable').addEventListener('click', () => {
    if (!guardActive('Stable Rescue Pose')) return;
    store.state.body.targetHeight = 0.68;
    store.state.body.targetPitch = 0;
    store.state.body.targetRoll = 0;
    store.state.body.targetYaw = 0;
    store.log('Stable Rescue Pose engaged (0.68 m nominal)', 'ok');
    store.notify('body');
  });

  // === SECTION 3: LOCOMOTION ===
  $('btn-walk-start').addEventListener('click', () => {
    if (!guardActive('Walk Cycle')) return;
    store.state.locomotion.targetGoal = null;
    store.state.locomotion.mode = 'walk';
    store.log('Alternating tripod walk cycle started', 'ok');
    store.notify('locomotion');
  });

  $('btn-walk-stop').addEventListener('click', () => {
    store.state.locomotion.targetGoal = null;
    store.state.locomotion.mode = 'idle';
    store.state.autonomous = false;
    store.log('Locomotion halted — all feet grounded', 'info');
    store.notify('locomotion');
  });

  $('btn-crawl-forward').addEventListener('click', () => {
    if (!guardActive('Crawl Forward')) return;
    store.state.locomotion.targetGoal = null;
    store.state.body.targetHeight = 0.36;
    store.state.locomotion.mode = 'crawl';
    store.log('Low-profile forward crawl initiated', 'info');
    store.notify('locomotion');
  });

  $('btn-rotate-place').addEventListener('click', () => {
    if (!guardActive('Rotate In Place')) return;
    store.state.locomotion.targetGoal = null;
    store.state.locomotion.mode = 'rotate';
    store.log('In-place yaw rotation started', 'info');
    store.notify('locomotion');
  });

  $('btn-obstacle-climb').addEventListener('click', () => {
    if (!guardActive('Obstacle Climb Demo')) return;
    store.state.locomotion.targetGoal = null;
    store.state.body.targetHeight = 0.84;
    store.state.locomotion.climbProgress = 0;
    store.state.locomotion.mode = 'climb';
    store.state.locomotion.stepHeight = 88;
    store.log('Obstacle Climb Demo started — stepping onto concrete slab', 'ok');
    store.notify('locomotion');
  });

  sliders.walkSpeed.el.addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    store.state.locomotion.walkSpeed = v;
    sliders.walkSpeed.out.textContent = sliders.walkSpeed.fmt(v);
  });

  sliders.stepHeight.el.addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    store.state.locomotion.stepHeight = v;
    sliders.stepHeight.out.textContent = sliders.stepHeight.fmt(v);
  });

  // === SECTION 4: INDIVIDUAL LEG CONTROL ===
  for (const btn of legButtons) {
    btn.addEventListener('click', () => {
      store.state.selectedLeg = btn.dataset.leg;
      store.notify('legSelect');
    });
  }

  sliders.legHip.el.addEventListener('input', (e) => {
    if (!guardActive('Hip Rotation')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.legs[store.state.selectedLeg].hip = v;
    sliders.legHip.out.textContent = sliders.legHip.fmt(v);
  });

  sliders.legKnee.el.addEventListener('input', (e) => {
    if (!guardActive('Knee Bend')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.legs[store.state.selectedLeg].knee = v;
    sliders.legKnee.out.textContent = sliders.legKnee.fmt(v);
  });

  sliders.legAnkle.el.addEventListener('input', (e) => {
    if (!guardActive('Ankle Angle')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.legs[store.state.selectedLeg].ankle = v;
    sliders.legAnkle.out.textContent = sliders.legAnkle.fmt(v);
  });

  $('btn-leg-lift').addEventListener('click', () => {
    if (!guardActive('Lift Foot')) return;
    const id = store.state.selectedLeg;
    store.state.legs[id].lifted = true;
    store.log(`Leg ${id} foot lifted`, 'info');
    store.notify('leg');
  });

  $('btn-leg-plant').addEventListener('click', () => {
    if (!guardActive('Plant Foot')) return;
    const id = store.state.selectedLeg;
    store.state.legs[id].lifted = false;
    store.log(`Leg ${id} foot planted`, 'info');
    store.notify('leg');
  });

  $('btn-leg-reset').addEventListener('click', () => {
    if (!guardActive('Reset Leg')) return;
    const id = store.state.selectedLeg;
    store.state.legs[id].hip = 0;
    store.state.legs[id].knee = 0;
    store.state.legs[id].ankle = 0;
    store.state.legs[id].lifted = false;
    store.log(`Leg ${id} joint offsets reset`, 'info');
    store.notify('leg');
  });

  // === SECTION 5: ROBOTIC ARM ===
  sliders.armShoulder.el.addEventListener('input', (e) => {
    if (!guardActive('Arm Shoulder')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.arm.grabSequence = 'idle';
    store.state.arm.targetShoulder = v;
    sliders.armShoulder.out.textContent = sliders.armShoulder.fmt(v);
  });

  sliders.armElbow.el.addEventListener('input', (e) => {
    if (!guardActive('Arm Elbow')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.arm.grabSequence = 'idle';
    store.state.arm.targetElbow = v;
    sliders.armElbow.out.textContent = sliders.armElbow.fmt(v);
  });

  sliders.armWrist.el.addEventListener('input', (e) => {
    if (!guardActive('Arm Wrist')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.arm.grabSequence = 'idle';
    store.state.arm.targetWrist = v;
    sliders.armWrist.out.textContent = sliders.armWrist.fmt(v);
  });

  $('btn-claw-open').addEventListener('click', () => {
    if (!guardActive('Open Claw')) return;
    store.state.arm.targetClawOpen = 1;
    if (store.state.arm.holdingDebris) armSystem.releaseDebris(true);
    store.log('Robotic claw opened', 'info');
    store.notify('arm');
  });

  $('btn-claw-close').addEventListener('click', () => {
    if (!guardActive('Close Claw')) return;
    store.state.arm.targetClawOpen = 0;
    store.log('Robotic claw closed', 'info');
    store.notify('arm');
  });

  $('btn-grab-debris').addEventListener('click', () => armSystem.startGrabDemo());
  $('btn-release-debris').addEventListener('click', () => {
    if (!guardActive('Release Debris')) return;
    armSystem.releaseDebris();
  });

  // === SECTION 6: SENSORS ===
  sliders.headYaw.el.addEventListener('input', (e) => {
    if (!guardActive('Sensor Head Yaw')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.sensors.targetHeadYaw = v;
    sliders.headYaw.out.textContent = sliders.headYaw.fmt(v);
  });

  sliders.headPitch.el.addEventListener('input', (e) => {
    if (!guardActive('Sensor Head Pitch')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.sensors.targetHeadPitch = v;
    sliders.headPitch.out.textContent = sliders.headPitch.fmt(v);
  });

  sliders.mastHeight.el.addEventListener('input', (e) => {
    if (!guardActive('Camera Mast Height')) { syncUI(store.state); return; }
    const v = parseFloat(e.target.value);
    store.state.sensors.targetMastHeight = v;
    sliders.mastHeight.out.textContent = sliders.mastHeight.fmt(v);
  });

  toggles.lidar.addEventListener('change', (e) => {
    if (e.target.checked && !guardActive('Lidar Scan')) {
      e.target.checked = false;
      return;
    }
    store.state.sensors.lidar = e.target.checked;
    store.log(e.target.checked ? 'Lidar sweep started' : 'Lidar sweep stopped', 'info');
    store.notify('sensors');
  });

  toggles.thermal.addEventListener('change', (e) => {
    if (e.target.checked && !guardActive('Thermal Scan')) {
      e.target.checked = false;
      return;
    }
    store.state.sensors.thermal = e.target.checked;
    store.log(e.target.checked ? 'Thermal anomaly imaging active' : 'Thermal scan disabled', e.target.checked ? 'warn' : 'info');
    store.notify('sensors');
  });

  toggles.searchLight.addEventListener('change', (e) => {
    if (e.target.checked && !guardActive('Search Light')) {
      e.target.checked = false;
      return;
    }
    store.state.sensors.searchLight = e.target.checked;
    store.log(e.target.checked ? 'High-intensity searchlight ON' : 'Searchlight OFF', 'info');
    store.notify('sensors');
  });

  $('btn-survivor-scan').addEventListener('click', () => sensorsSystem.startSurvivorScan());
  $('btn-mark-target').addEventListener('click', () => sensorsSystem.markTarget());

  // === SECTION 7: SCOUT DRONE ===
  $('btn-drone-launch').addEventListener('click', () => droneSystem.launch());
  $('btn-drone-recall').addEventListener('click', () => droneSystem.recall());

  toggles.droneFeed.addEventListener('change', (e) => {
    store.state.drone.cameraFeed = e.target.checked;
    store.log(`Scout drone PIP camera feed ${e.target.checked ? 'enabled' : 'closed'}`, 'info');
    store.notify('drone');
  });

  sliders.droneRadius.el.addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    store.state.drone.orbitRadius = v;
    sliders.droneRadius.out.textContent = sliders.droneRadius.fmt(v);
  });

  // === SECTION 8: MISSION PRESETS & AUTO STABILIZE ===
  for (const btn of missionButtons) {
    btn.addEventListener('click', () => missionSystem.activateMission(btn.dataset.mission));
  }

  for (const btn of stabilizeButtons) {
    btn.addEventListener('click', () => missionSystem.autoStabilize());
  }

  // === QUICK DEMO TOP-BAR TRIGGERS (5 WOW MOMENTS) ===
  $('quick-walk').addEventListener('click', () => {
    if (!guardActive('Tripod Walk')) return;
    store.state.locomotion.targetGoal = null;
    if (store.state.locomotion.mode === 'walk') {
      store.state.locomotion.mode = 'idle';
      store.log('Tripod walk paused', 'info');
    } else {
      store.state.body.targetHeight = 0.72;
      store.state.locomotion.walkSpeed = 68;
      store.state.locomotion.stepHeight = 70;
      store.state.locomotion.mode = 'walk';
      store.log('Quick Demo 1: Alternating tripod walk cycle engaged', 'ok');
    }
    store.notify('locomotion');
  });

  $('quick-sensors').addEventListener('click', () => {
    if (!guardActive('Lidar + Thermal')) return;
    store.state.sensors.searchLight = true;
    store.state.sensors.targetMastHeight = 90;
    sensorsSystem.startSurvivorScan();
  });

  $('quick-debris').addEventListener('click', () => armSystem.startGrabDemo());

  $('quick-drone').addEventListener('click', () => {
    if (!guardActive('Scout Drone')) return;
    store.state.drone.cameraFeed = true;
    if (store.state.drone.state === 'docked') {
      droneSystem.launch();
    } else {
      droneSystem.recall();
    }
    store.notify('drone');
  });

  $('quick-failure').addEventListener('click', () => missionSystem.activateMission('failure'));

  $('btn-reset-camera').addEventListener('click', () => {
    sceneSystem.resetCamera();
    store.log('Viewport camera framing reset', 'info');
  });

  // === MOBILE DRAWER TOGGLES ===
  function closeDrawers() {
    leftPanel.classList.remove('is-open');
    rightPanel.classList.remove('is-open');
    btnToggleControls.setAttribute('aria-expanded', 'false');
    btnToggleTelemetry.setAttribute('aria-expanded', 'false');
  }

  btnToggleControls.addEventListener('click', () => {
    const open = !leftPanel.classList.contains('is-open');
    closeDrawers();
    if (open) {
      leftPanel.classList.add('is-open');
      btnToggleControls.setAttribute('aria-expanded', 'true');
    }
  });

  btnToggleTelemetry.addEventListener('click', () => {
    const open = !rightPanel.classList.contains('is-open');
    closeDrawers();
    if (open) {
      rightPanel.classList.add('is-open');
      btnToggleTelemetry.setAttribute('aria-expanded', 'true');
    }
  });

  for (const closeBtn of document.querySelectorAll('[data-close-drawer]')) {
    closeBtn.addEventListener('click', closeDrawers);
  }

  // === BIDIRECTIONAL STATE -> UI SYNC ===
  function syncUI(state) {
    // Top mode badge
    modeBadgeText.textContent = state.mission.modeLabel;
    modeBadge.classList.toggle('is-error', state.mission.faultActive);
    modeBadge.classList.toggle('is-warn', state.mission.stabilizing || state.rebooting);
    modeBadge.classList.toggle('is-shutdown', state.shutdown);

    // Failure Banner & Auto Stabilize activation
    const faultReady = state.mission.faultActive && !state.shutdown;
    faultBanner.hidden = !faultReady;
    for (const btn of stabilizeButtons) {
      btn.disabled = !faultReady;
    }

    // Drone PIP visibility
    dronePipFrame.hidden = !state.drone.cameraFeed;

    // Sliders
    setSliderUI('bodyHeight', state.body.targetHeight);
    setSliderUI('bodyYaw', state.body.targetYaw);
    setSliderUI('bodyPitch', state.body.targetPitch);
    setSliderUI('bodyRoll', state.body.targetRoll);
    setSliderUI('walkSpeed', state.locomotion.walkSpeed);
    setSliderUI('stepHeight', state.locomotion.stepHeight);

    const selLeg = state.legs[state.selectedLeg];
    setSliderUI('legHip', selLeg.hip);
    setSliderUI('legKnee', selLeg.knee);
    setSliderUI('legAnkle', selLeg.ankle);

    setSliderUI('armShoulder', state.arm.targetShoulder);
    setSliderUI('armElbow', state.arm.targetElbow);
    setSliderUI('armWrist', state.arm.targetWrist);

    setSliderUI('headYaw', state.sensors.targetHeadYaw);
    setSliderUI('headPitch', state.sensors.targetHeadPitch);
    setSliderUI('mastHeight', state.sensors.targetMastHeight);
    setSliderUI('droneRadius', state.drone.orbitRadius);

    // Toggles
    toggles.autonomous.checked = state.autonomous;
    toggles.debugFrames.checked = state.showDebugFrames;
    toggles.wireframe.checked = state.showWireframe;
    toggles.sensorCones.checked = state.showSensorCones;
    toggles.lidar.checked = state.sensors.lidar;
    toggles.thermal.checked = state.sensors.thermal;
    toggles.searchLight.checked = state.sensors.searchLight;
    toggles.droneFeed.checked = state.drone.cameraFeed;

    // Active buttons
    for (const btn of legButtons) {
      btn.classList.toggle('is-active', btn.dataset.leg === state.selectedLeg);
    }
    for (const btn of missionButtons) {
      btn.classList.toggle('is-active', btn.dataset.mission === state.mission.active);
    }

    $('btn-walk-start').classList.toggle('is-active', state.locomotion.mode === 'walk');
    $('btn-crawl-forward').classList.toggle('is-active', state.locomotion.mode === 'crawl');
    $('btn-rotate-place').classList.toggle('is-active', state.locomotion.mode === 'rotate');
    $('btn-obstacle-climb').classList.toggle('is-active', state.locomotion.mode === 'climb');
    $('btn-grab-debris').classList.toggle('is-active', state.arm.grabSequence !== 'idle');
    $('btn-drone-launch').classList.toggle('is-active', state.drone.state !== 'docked' && state.drone.state !== 'recalling');
    $('btn-mark-target').classList.toggle('is-active', state.sensors.targetMarked);

    $('quick-walk').classList.toggle('is-active', state.locomotion.mode === 'walk');
    $('quick-sensors').classList.toggle('is-active', state.sensors.lidar && state.sensors.thermal);
    $('quick-debris').classList.toggle('is-active', state.arm.grabSequence !== 'idle');
    $('quick-drone').classList.toggle('is-active', state.drone.state !== 'docked');
    $('quick-failure').classList.toggle('is-active', state.mission.faultActive);
  }

  store.subscribe(syncUI);
  syncUI(store.state);

  return {
    syncUI,
    dronePipFrame,
  };
}
