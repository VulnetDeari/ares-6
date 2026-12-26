import { LEG_IDS } from './state.js';

export function createMissionSystem(store, { sceneSystem, armSystem, sensorsSystem, droneSystem }) {
  let rebootTimer = 0;
  let autoTurnTimer = 0;

  function clearFaultState(state) {
    state.mission.faultActive = false;
    state.mission.faultSeverity = 0;
    state.mission.stabilizing = false;
    state.mission.stabilizeProgress = 0;
    if (state.legs.ML.status === 'error') {
      state.legs.ML.status = 'grounded';
    }
  }

  function applyZeroPose() {
    const s = store.state;
    if (s.shutdown) {
      store.log('Zero pose ignored: system is shut down', 'warn');
      return;
    }
    s.locomotion.mode = 'idle';
    s.body.targetHeight = 0.68;
    s.body.targetYaw = 0;
    s.body.targetPitch = 0;
    s.body.targetRoll = 0;

    for (const id of LEG_IDS) {
      s.legs[id].hip = 0;
      s.legs[id].knee = 0;
      s.legs[id].ankle = 0;
      s.legs[id].lifted = false;
      s.legs[id].manual = false;
    }

    s.arm.grabSequence = 'idle';
    s.arm.targetShoulder = 0;
    s.arm.targetElbow = 0;
    s.arm.targetWrist = 0;
    s.arm.targetClawOpen = 1;

    s.sensors.targetHeadYaw = 0;
    s.sensors.targetHeadPitch = 0;
    s.sensors.targetMastHeight = 0;

    store.log('Zero Pose command executed — all joints centering', 'info');
    store.notify('pose');
  }

  function emergencyShutdown() {
    const s = store.state;
    s.shutdown = true;
    s.rebooting = false;
    s.autonomous = false;
    s.locomotion.mode = 'idle';
    s.arm.grabSequence = 'idle';
    s.sensors.lidar = false;
    s.sensors.thermal = false;
    s.sensors.searchLight = false;
    s.sensors.survivorScanActive = false;
    s.mission.modeLabel = 'EMERGENCY SHUTDOWN';
    s.mission.highlightZone = 'none';
    s.timeline.label = 'OFFLINE';
    s.timeline.progress = 0;
    droneSystem.recall();
    store.log('EMERGENCY SHUTDOWN engaged — all actuators halted', 'error');
    store.notify('shutdown');
  }

  function rebootSystems() {
    const s = store.state;
    if (!s.shutdown && !s.mission.faultActive) {
      store.log('System diagnostics nominal — reboot cycled', 'ok');
      store.notify('reboot');
      return;
    }
    s.shutdown = false;
    s.rebooting = true;
    rebootTimer = 1.05;
    clearFaultState(s);
    s.body.targetHeight = 0.68;
    s.body.targetPitch = 0;
    s.body.targetRoll = 0;
    s.body.targetYaw = 0;
    s.mission.active = 'standby';
    s.mission.modeLabel = 'REBOOTING';
    s.mission.highlightZone = 'none';
    s.timeline.label = 'SYSTEM REBOOT';
    s.timeline.progress = 10;
    store.log('Rebooting ARES-6 core controllers...', 'info');
    store.notify('reboot');
  }

  function resetSimulation() {
    rebootTimer = 0;
    autoTurnTimer = 0;
    armSystem.releaseDebris(true);
    sceneSystem.resetDebris();
    droneSystem.resetToDock();
    store.reset();
    sceneSystem.resetCamera();
  }

  function activateMission(missionId) {
    const s = store.state;
    if (s.shutdown) {
      store.log('Cannot start mission while in Emergency Shutdown — reboot first', 'warn');
      return;
    }

    s.autonomous = false;
    s.mission.active = missionId;

    if (missionId !== 'failure') {
      clearFaultState(s);
    }

    if (missionId === 'tunnel') {
      s.body.targetHeight = 0.36;
      s.body.targetPitch = 4;
      s.body.targetRoll = 0;
      s.body.targetYaw = 0;
      s.sensors.lidar = true;
      s.sensors.thermal = false;
      s.sensors.searchLight = true;
      s.sensors.targetHeadYaw = 0;
      s.sensors.targetHeadPitch = -4;
      s.sensors.targetMastHeight = 12;
      s.locomotion.mode = 'crawl';
      s.locomotion.walkSpeed = 48;
      s.locomotion.stepHeight = 38;
      // Steer ARES-6 smoothly toward the collapsed tunnel entrance pocket and keep goal across avoidance
      s.locomotion.targetGoal = { x: -0.95, z: -2.15 };
      s.mission.modeLabel = 'TUNNEL INSPECTION';
      s.mission.highlightZone = 'tunnel';
      store.log('Mission: Tunnel Inspection — low crawl & searchlight engaged', 'info');
      store.log('Lidar sweep started', 'info');
    } else if (missionId === 'warehouse') {
      s.locomotion.targetGoal = null;
      s.body.targetHeight = 0.94;
      s.body.targetPitch = 0;
      s.body.targetRoll = 0;
      s.body.targetYaw = 0;
      s.sensors.lidar = true;
      s.sensors.thermal = false;
      s.sensors.searchLight = true;
      s.sensors.targetHeadYaw = 0;
      s.sensors.targetHeadPitch = -10;
      s.sensors.targetMastHeight = 85;
      s.locomotion.mode = 'walk';
      s.locomotion.walkSpeed = 56;
      s.locomotion.stepHeight = 82;
      s.mission.modeLabel = 'COLLAPSED WAREHOUSE';
      s.mission.highlightZone = 'warehouse';
      store.log('Mission: Collapsed Warehouse — high clearance gait active', 'info');
    } else if (missionId === 'survivor') {
      s.locomotion.targetGoal = null;
      s.body.targetHeight = 0.72;
      s.body.targetPitch = 0;
      s.body.targetRoll = 0;
      s.body.targetYaw = 0;
      s.locomotion.mode = 'idle';
      s.sensors.searchLight = true;
      s.sensors.targetMastHeight = 100;
      s.mission.modeLabel = 'SURVIVOR SEARCH';
      s.mission.highlightZone = 'survivor';
      store.log('Mission: Survivor Search — mast extended, scanning rubble', 'info');
      sensorsSystem.startSurvivorScan();
    } else if (missionId === 'debris') {
      s.locomotion.targetGoal = null;
      s.body.targetHeight = 0.62;
      s.body.targetPitch = 5;
      s.body.targetRoll = 0;
      s.body.targetYaw = 0;
      s.sensors.searchLight = true;
      s.sensors.targetHeadYaw = 14;
      s.sensors.targetHeadPitch = -18;
      s.sensors.targetMastHeight = 40;
      s.mission.modeLabel = 'DEBRIS REMOVAL';
      s.mission.highlightZone = 'debris';
      store.log('Mission: Debris Removal — positioning claw actuator', 'info');
      armSystem.startGrabDemo();
    } else if (missionId === 'failure') {
      s.locomotion.targetGoal = null;
      s.locomotion.mode = 'idle';
      s.arm.grabSequence = 'idle';
      s.sensors.survivorScanActive = false;
      s.body.targetHeight = 0.56;
      s.body.targetRoll = 12;
      s.body.targetPitch = -6;
      s.mission.faultActive = true;
      s.mission.faultSeverity = 1.0;
      s.mission.stabilizing = false;
      s.mission.stabilizeProgress = 0;
      s.mission.modeLabel = 'FAULT DETECTED';
      s.mission.highlightZone = 'failure';
      s.legs.ML.status = 'error';
      store.log('Warning: left middle leg torque spike', 'error');
      store.log('Thermal spike detected on actuator ML — chassis unstable', 'warn');
      store.log('Auto Stabilize recovery ready', 'info');
    }

    store.notify('mission');
  }

  function autoStabilize() {
    const s = store.state;
    if (s.shutdown) return;
    if (!s.mission.faultActive && !s.mission.stabilizing) {
      // Allow re-leveling chassis smoothly even if called manually
      s.body.targetHeight = 0.68;
      s.body.targetPitch = 0;
      s.body.targetRoll = 0;
      store.log('Chassis re-leveled to stable rescue pose', 'ok');
      store.notify('stabilize');
      return;
    }

    s.mission.stabilizing = true;
    s.mission.stabilizeProgress = 0;
    s.body.targetHeight = 0.68;
    s.body.targetPitch = 0;
    s.body.targetRoll = 0;
    s.body.targetYaw = 0;
    s.mission.modeLabel = 'STABILIZING';
    store.log('Auto Stabilize engaged — redistributing hexapod load...', 'info');
    store.notify('stabilize');
  }

  function update(dt, elapsed, state) {
    // Reboot sequence timer
    if (state.rebooting) {
      rebootTimer -= dt;
      state.timeline.label = 'SYSTEM REBOOT';
      state.timeline.progress = Math.min(100, Math.round((1 - Math.max(0, rebootTimer) / 1.05) * 100));
      if (rebootTimer <= 0) {
        state.rebooting = false;
        state.mission.modeLabel = 'STANDBY';
        state.timeline.label = 'IDLE';
        state.timeline.progress = 0;
        store.log('System reboot complete — all actuators online', 'ok');
        store.notify('reboot');
      }
    }

    // Auto Stabilize smooth recovery
    if (state.mission.stabilizing && !state.shutdown) {
      state.mission.stabilizeProgress = Math.min(1, state.mission.stabilizeProgress + dt * 0.72);
      state.mission.faultSeverity = Math.max(0, 1 - state.mission.stabilizeProgress);
      state.timeline.label = 'AUTO STABILIZE';
      state.timeline.progress = Math.round(state.mission.stabilizeProgress * 100);

      if (state.mission.stabilizeProgress >= 1) {
        clearFaultState(state);
        state.mission.active = 'standby';
        state.mission.modeLabel = 'STABILIZED';
        state.mission.highlightZone = 'none';
        state.timeline.label = 'IDLE';
        state.timeline.progress = 0;
        store.log('Auto Stabilize confirmed — leg ML nominal & chassis level', 'ok');
        store.notify('stabilize');
      }
    }

    // Autonomous patrol behavior
    if (state.autonomous && !state.shutdown && !state.mission.faultActive) {
      if (state.locomotion.mode === 'idle') {
        state.locomotion.mode = 'walk';
        state.locomotion.walkSpeed = 52;
      }
      state.sensors.lidar = true;
      state.sensors.targetHeadYaw = Math.sin(elapsed * 0.9) * 48;
      autoTurnTimer += dt;
      if (autoTurnTimer > 3.5) {
        state.world.heading += dt * 0.42;
        if (autoTurnTimer > 5.4) autoTurnTimer = 0;
      }
    }
  }

  return {
    applyZeroPose,
    emergencyShutdown,
    rebootSystems,
    resetSimulation,
    activateMission,
    autoStabilize,
    update,
  };
}
