import { store } from './state.js';
import { createSceneSystem } from './scene.js';
import { createRobotChassis } from './robot.js';
import { createLegsSystem } from './legs.js';
import { createArmSystem } from './arm.js';
import { createSensorsSystem } from './sensors.js';
import { createDroneSystem } from './drone.js';
import { createMissionSystem } from './missions.js';
import { createTelemetrySystem } from './telemetry.js';
import { createUIController } from './ui.js';

const viewportWrap = document.getElementById('viewport-wrap');
const canvas = document.getElementById('viewport-canvas');

const sceneSystem = createSceneSystem(canvas, store);
const robot = createRobotChassis(sceneSystem.scene, sceneSystem);
const legsSystem = createLegsSystem(robot, sceneSystem);
const armSystem = createArmSystem(robot, sceneSystem, store);
const sensorsSystem = createSensorsSystem(robot, sceneSystem, store);
const droneSystem = createDroneSystem(robot, sceneSystem, store);
const missionSystem = createMissionSystem(store, {
  sceneSystem,
  armSystem,
  sensorsSystem,
  droneSystem,
});
const telemetrySystem = createTelemetrySystem(store);
const ui = createUIController(store, {
  sceneSystem,
  armSystem,
  sensorsSystem,
  droneSystem,
  missionSystem,
});

function handleResize() {
  const rect = viewportWrap.getBoundingClientRect();
  sceneSystem.resize(rect.width, rect.height);
}

const resizeObserver = new ResizeObserver(handleResize);
resizeObserver.observe(viewportWrap);
handleResize();

let elapsed = 0;
let lastTime = performance.now();

function stepSimulation(dt) {
  elapsed += dt;
  const state = store.state;

  missionSystem.update(dt, elapsed, state);
  robot.updateChassis(dt, elapsed, state);
  legsSystem.update(dt, elapsed, state);
  armSystem.update(dt, elapsed, state);
  sensorsSystem.update(dt, elapsed, state);
  droneSystem.update(dt, elapsed, state);
  sceneSystem.update(dt, elapsed, state);
  telemetrySystem.update(dt, elapsed, state);
}

function renderFrame() {
  const rect = viewportWrap.getBoundingClientRect();
  sceneSystem.renderer.setScissorTest(false);
  sceneSystem.renderer.setViewport(0, 0, rect.width, rect.height);
  sceneSystem.renderer.render(sceneSystem.scene, sceneSystem.camera);
  droneSystem.renderPip(sceneSystem.renderer, canvas, ui.dronePipFrame, store.state);
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;
  stepSimulation(dt);
  renderFrame();
}

// Initial deterministic frame before loop starts
stepSimulation(0.016);
renderFrame();
requestAnimationFrame(animate);

// Verification & diagnostics hook (read-only/local test access)
window.__ARES6__ = {
  store,
  sceneSystem,
  robot,
  legsSystem,
  armSystem,
  sensorsSystem,
  droneSystem,
  missionSystem,
  step(seconds) {
    const steps = Math.max(1, Math.ceil(seconds / 0.033));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      stepSimulation(dt);
    }
    ui.syncUI(store.state);
    renderFrame();
  },
};
