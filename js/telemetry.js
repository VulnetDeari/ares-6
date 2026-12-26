import { LEG_IDS } from './state.js';

export function createTelemetrySystem(store) {
  const dom = {
    mode: document.getElementById('tele-mode'),
    power: document.getElementById('tele-power'),
    barPower: document.getElementById('bar-power'),
    temp: document.getElementById('tele-temp'),
    barTemp: document.getElementById('bar-temp'),
    hydraulic: document.getElementById('tele-hydraulic'),
    barHydraulic: document.getElementById('bar-hydraulic'),
    cpu: document.getElementById('tele-cpu'),
    barCpu: document.getElementById('bar-cpu'),
    signal: document.getElementById('tele-signal'),
    damage: document.getElementById('tele-damage'),

    pillLidar: document.getElementById('pill-lidar'),
    pillThermal: document.getElementById('pill-thermal'),
    pillLight: document.getElementById('pill-light'),
    survivorProb: document.getElementById('tele-survivor-prob'),
    barSurvivor: document.getElementById('bar-survivor-scan'),
    targetDist: document.getElementById('tele-target-dist'),
    obstacleDensity: document.getElementById('tele-obstacle-density'),

    legCells: {},
    legLabels: {},

    missionLog: document.getElementById('mission-log'),
    minimap: document.getElementById('minimap-canvas'),

    bottomCmd: document.getElementById('bottom-cmd-text'),
    timelineLabel: document.getElementById('timeline-label'),
    timelineFill: document.getElementById('timeline-fill'),
    statPos: document.getElementById('stat-pos'),
    statTime: document.getElementById('stat-time'),
    statFps: document.getElementById('stat-fps'),

    pipAlt: document.getElementById('pip-alt-readout'),
    pipState: document.getElementById('pip-state-readout'),
    pipRad: document.getElementById('pip-rad-readout'),
  };

  for (const id of LEG_IDS) {
    dom.legCells[id] = document.querySelector(`[data-leg-status="${id}"]`);
    dom.legLabels[id] = document.getElementById(`leg-state-${id}`);
  }

  const mapCtx = dom.minimap.getContext('2d');
  let uiAccum = 0;
  let fpsFrames = 0;
  let fpsAccum = 0;

  function renderLogs(logs) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < logs.length; i++) {
      const entry = logs[i];
      const li = document.createElement('li');
      li.className = `log-${entry.level}`;
      const ts = document.createElement('span');
      ts.className = 'log-ts';
      ts.textContent = entry.ts;
      const msg = document.createElement('span');
      msg.textContent = entry.message;
      li.append(ts, msg);
      frag.appendChild(li);
    }
    dom.missionLog.replaceChildren(frag);
  }

  store.onLog((_entry, logs) => {
    renderLogs(logs);
  });
  renderLogs(store.state.logs);

  function setSensorPill(el, active) {
    el.classList.toggle('is-active', active);
    const v = el.querySelector('.pill-v');
    if (v) v.textContent = active ? 'ACTIVE' : 'INACTIVE';
  }

  function drawMinimap(state, elapsed) {
    const canvas = dom.minimap;
    const w = canvas.width;
    const h = canvas.height;
    const ctx = mapCtx;

    // World [-5.6..5.6] mapped to canvas
    const worldSpan = 11.2;
    const scale = Math.min(w, h) / worldSpan;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const toX = (wx) => cx - wx * scale; // +X is robot-left, map camera-friendly
    const toY = (wz) => cy - wz * scale; // +Z up on radar

    ctx.fillStyle = '#070b11';
    ctx.fillRect(0, 0, w, h);

    // Subtle tactical grid
    ctx.strokeStyle = 'rgba(42, 62, 88, 0.35)';
    ctx.lineWidth = 1;
    for (let m = -5; m <= 5; m++) {
      const gx = Math.round(toX(m)) + 0.5;
      const gy = Math.round(toY(m)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Range rings around origin
    ctx.strokeStyle = 'rgba(0, 216, 245, 0.16)';
    for (const r of [2, 4]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Tunnel wall footprint (back-left)
    ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.strokeStyle = 'rgba(255, 160, 48, 0.65)';
    ctx.save();
    ctx.translate(toX(-2.3), toY(-3.9));
    ctx.rotate(-0.34);
    ctx.fillRect(-26, -12, 52, 24);
    ctx.strokeRect(-26, -12, 52, 24);
    ctx.restore();

    // Debris blocks (including live moved grabbable block)
    const blocks = state.environment.debrisBlocks;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      const bx = toX(b.x);
      const by = toY(b.z);
      ctx.fillStyle = b.grabbable ? '#f5b700' : '#64748b';
      const sz = b.grabbable ? 7 : 10;
      ctx.fillRect(bx - sz * 0.5, by - sz * 0.5, sz, sz);
    }

    // Target / Survivor heat signature marker
    const tx = toX(state.environment.targetPos.x);
    const ty = toY(state.environment.targetPos.z);
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5);
    if (state.sensors.thermal || state.sensors.targetMarked || state.sensors.survivorProbability > 20) {
      ctx.strokeStyle = `rgba(255, 90, 50, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tx, ty, 6 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = state.sensors.targetMarked ? '#00e5ff' : '#fb7185';
    ctx.beginPath();
    ctx.arc(tx, ty, 4, 0, Math.PI * 2);
    ctx.fill();
    if (state.sensors.targetMarked) {
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx - 8, ty);
      ctx.lineTo(tx + 8, ty);
      ctx.moveTo(tx, ty - 8);
      ctx.lineTo(tx, ty + 8);
      ctx.stroke();
    }

    // Robot position + Lidar sweep wedge + Heading arrow
    const rx = toX(state.world.x);
    const ry = toY(state.world.z);

    if (state.sensors.lidar && !state.shutdown) {
      const sweepAng = elapsed * 3.5;
      ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.arc(rx, ry, 4.2 * scale, sweepAng, sweepAng + 0.75);
      ctx.closePath();
      ctx.fill();
    }

    // Drone orbit ring + live drone position
    if (state.drone.state !== 'docked') {
      ctx.strokeStyle = 'rgba(0, 216, 245, 0.32)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rx, ry, state.drone.orbitRadius * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const dx = toX(state.drone.worldPos.x);
    const dy = toY(state.drone.worldPos.z);
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Robot triangle marker (reflects world heading + body yaw)
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(-(state.world.heading + state.body.yaw * (Math.PI / 180)));
    ctx.fillStyle = state.mission.faultActive ? '#ef4444' : '#f5b700';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-6, 6);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function update(dt, elapsed, state) {
    state.timeline.simTime += dt;
    fpsFrames++;
    fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      state.timeline.fps = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0;
      fpsAccum = 0;
    }

    // Simulate realistic live telemetry dynamics
    const t = state.telemetry;
    const activeDraw =
      (state.locomotion.mode !== 'idle' ? 1 : 0) +
      (state.sensors.lidar ? 0.45 : 0) +
      (state.sensors.thermal ? 0.35 : 0) +
      (state.sensors.searchLight ? 0.25 : 0) +
      (state.drone.state !== 'docked' ? 0.5 : 0) +
      (state.arm.grabSequence !== 'idle' ? 0.6 : 0);

    if (!state.shutdown) {
      t.power = Math.max(12, t.power - (0.008 + activeDraw * 0.014) * dt);
    }

    let targetTemp = state.shutdown ? 26.5 : 39.5 + activeDraw * 7.5;
    if (state.mission.faultActive) {
      targetTemp = 88.5 * state.mission.faultSeverity + 42 * (1 - state.mission.faultSeverity);
    }
    t.motorTemp += (targetTemp - t.motorTemp) * Math.min(1, dt * (state.mission.faultActive ? 2.4 : 1.5));

    const targetPressure = state.shutdown
      ? 24
      : state.mission.faultActive
        ? 185 - 56 * state.mission.faultSeverity
        : 184 + activeDraw * 9;
    t.hydraulicPressure += (targetPressure - t.hydraulicPressure) * Math.min(1, dt * 3.0);

    const targetCpu = state.shutdown
      ? 4
      : Math.min(96, 22 + activeDraw * 16 + (state.autonomous ? 14 : 0) + (state.mission.faultActive ? 18 : 0) + Math.sin(elapsed * 3.1) * 2.5);
    t.cpuLoad += (targetCpu - t.cpuLoad) * Math.min(1, dt * 4);

    const targetDamage = state.mission.faultActive ? 34 * state.mission.faultSeverity : 0;
    t.damageLevel += (targetDamage - t.damageLevel) * Math.min(1, dt * 3.2);

    const tunnelProx = Math.hypot(state.world.x + 2.3, state.world.z + 3.9);
    t.signalStrength = state.shutdown
      ? 0
      : Math.round(Math.max(68, Math.min(99, 95 - Math.max(0, 3.8 - tunnelProx) * 5 + Math.sin(elapsed * 1.3) * 1.2)));

    t.distanceToTarget = Math.hypot(
      state.environment.targetPos.x - state.world.x,
      state.environment.targetPos.z - state.world.z
    );

    t.obstacleDensity = state.mission.active === 'tunnel' ? 76 : state.mission.active === 'warehouse' ? 68 : 42;

    // Throttle DOM updates to ~12 Hz to keep frame time fast
    uiAccum += dt;
    if (uiAccum < 0.082) return;
    uiAccum = 0;

    // 1. System Status
    dom.mode.textContent = state.mission.modeLabel;
    dom.power.textContent = `${Math.round(t.power)}%`;
    dom.barPower.style.width = `${Math.round(t.power)}%`;

    dom.temp.textContent = `${t.motorTemp.toFixed(1)} °C`;
    const tempPct = Math.min(100, Math.max(0, ((t.motorTemp - 20) / 80) * 100));
    dom.barTemp.style.width = `${Math.round(tempPct)}%`;
    dom.barTemp.className = `bar-fill ${t.motorTemp > 72 ? 'bar-error' : t.motorTemp > 58 ? 'bar-warn' : 'bar-cyan'}`;

    dom.hydraulic.textContent = `${Math.round(t.hydraulicPressure)} bar`;
    dom.barHydraulic.style.width = `${Math.min(100, Math.round((t.hydraulicPressure / 230) * 100))}%`;
    dom.barHydraulic.className = `bar-fill ${t.hydraulicPressure < 145 ? 'bar-warn' : 'bar-ok'}`;

    dom.cpu.textContent = `${Math.round(t.cpuLoad)}%`;
    dom.barCpu.style.width = `${Math.round(t.cpuLoad)}%`;
    dom.signal.textContent = `${t.signalStrength}%`;
    dom.damage.textContent = `${Math.round(t.damageLevel)}%`;
    dom.damage.style.color = t.damageLevel > 5 ? '#fca5a5' : '';

    // 2. Sensor Data
    setSensorPill(dom.pillLidar, state.sensors.lidar && !state.shutdown);
    setSensorPill(dom.pillThermal, state.sensors.thermal && !state.shutdown);
    setSensorPill(dom.pillLight, state.sensors.searchLight && !state.shutdown);

    const prob = state.sensors.survivorProbability;
    const scanBarWidth = state.sensors.survivorScanActive ? state.sensors.survivorScanProgress : prob;
    dom.survivorProb.textContent = state.sensors.survivorScanActive
      ? `SCAN ${Math.round(state.sensors.survivorScanProgress)}%`
      : `${prob}%`;
    dom.barSurvivor.style.width = `${Math.round(scanBarWidth)}%`;
    dom.targetDist.textContent = `${t.distanceToTarget.toFixed(2)} m`;
    dom.obstacleDensity.textContent = `${t.obstacleDensity}%`;

    // 3. Leg Status
    for (let i = 0; i < LEG_IDS.length; i++) {
      const id = LEG_IDS[i];
      const st = state.legs[id].status;
      const cell = dom.legCells[id];
      const lbl = dom.legLabels[id];
      if (lbl.textContent !== st) {
        lbl.textContent = st;
        cell.className = `leg-cell state-${st}`;
      }
    }

    // 4. Mini Map
    drawMinimap(state, elapsed);

    // 5. Bottom Bar & PIP readouts
    dom.bottomCmd.textContent = state.timeline.lastCommand;
    dom.timelineLabel.textContent = state.timeline.label;
    dom.timelineFill.style.width = `${state.timeline.progress}%`;
    dom.statPos.textContent = `POS ${state.world.x.toFixed(1)}, ${state.world.z.toFixed(1)}`;
    const sec = Math.floor(state.timeline.simTime);
    dom.statTime.textContent = `T+${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    dom.statFps.textContent = `${state.timeline.fps} FPS`;

    if (state.drone.cameraFeed) {
      dom.pipAlt.textContent = `ALT ${state.drone.altitude.toFixed(1)}m`;
      dom.pipState.textContent = state.drone.state.toUpperCase();
      dom.pipRad.textContent = `R ${state.drone.orbitRadius.toFixed(1)}m`;
    }
  }

  return {
    update,
  };
}
