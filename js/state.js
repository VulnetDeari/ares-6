export const LEG_IDS = ['FL', 'ML', 'RL', 'FR', 'MR', 'RR'];

function createDefaultLegOverrides() {
  const map = {};
  for (const id of LEG_IDS) {
    map[id] = {
      hip: 0,
      knee: 0,
      ankle: 0,
      lifted: false,
      manual: false,
      status: 'grounded',
    };
  }
  return map;
}

export function createInitialState() {
  return {
    // Robot State (Sec 1)
    shutdown: false,
    rebooting: false,
    autonomous: false,
    showDebugFrames: false,
    showWireframe: false,
    showSensorCones: true,

    // Body Controls (Sec 2)
    body: {
      height: 0.68,
      yaw: 0,
      pitch: 0,
      roll: 0,
      targetHeight: 0.68,
      targetYaw: 0,
      targetPitch: 0,
      targetRoll: 0,
    },

    // World Root Transform
    world: {
      x: 0,
      z: 0,
      heading: 0, // radians, 0 faces +Z
    },

    // Locomotion (Sec 3)
    locomotion: {
      mode: 'idle', // 'idle' | 'walk' | 'crawl' | 'rotate' | 'climb'
      walkSpeed: 60,
      stepHeight: 55,
      phase: 0,
      climbProgress: 0,
      targetGoal: null,
    },

    // Individual Leg Control (Sec 4)
    selectedLeg: 'FL',
    legs: createDefaultLegOverrides(),

    // Robotic Arm (Sec 5)
    arm: {
      shoulder: 0,
      elbow: 38,
      wrist: 0,
      targetShoulder: 0,
      targetElbow: 38,
      targetWrist: 0,
      clawOpen: 1, // 1 = open, 0 = closed
      targetClawOpen: 1,
      grabSequence: 'idle', // 'idle' | 'approaching' | 'grasping' | 'lifting' | 'moving' | 'releasing' | 'returning'
      grabTimer: 0,
      holdingDebris: false,
    },

    // Sensors (Sec 6)
    sensors: {
      headYaw: 0,
      headPitch: 0,
      targetHeadYaw: 0,
      targetHeadPitch: 0,
      mastHeight: 25,
      targetMastHeight: 25,
      lidar: false,
      thermal: false,
      searchLight: false,
      survivorScanActive: false,
      survivorScanProgress: 0,
      survivorProbability: 0,
      targetMarked: false,
    },

    // Scout Drone (Sec 7)
    drone: {
      state: 'docked', // 'docked' | 'launching' | 'hovering' | 'orbiting' | 'recalling'
      orbitRadius: 2.8,
      orbitAngle: 0,
      altitude: 0,
      cameraFeed: false,
      worldPos: { x: 0, y: 0.9, z: -0.1 },
    },

    // Mission & Failure State (Sec 8)
    mission: {
      active: 'standby', // 'standby' | 'tunnel' | 'warehouse' | 'survivor' | 'debris' | 'failure'
      modeLabel: 'STANDBY',
      faultActive: false,
      faultSeverity: 0,
      stabilizing: false,
      stabilizeProgress: 0,
      highlightZone: 'none', // 'none' | 'tunnel' | 'warehouse' | 'survivor' | 'debris' | 'failure'
    },

    // Debris & Target Positions (synced with 3D scene for Minimap & Telemetry)
    environment: {
      debrisBlocks: [
        { id: 'grabbable', x: 0.42, z: 1.56, grabbable: true },
        { id: 'slab', x: 0.0, z: 2.65, grabbable: false },
        { id: 'b1', x: -2.4, z: 1.8, grabbable: false },
        { id: 'b2', x: 2.6, z: 1.4, grabbable: false },
        { id: 'b3', x: -2.9, z: -1.9, grabbable: false },
        { id: 'b4', x: 1.55, z: -2.35, grabbable: false },
      ],
      targetPos: { x: 1.55, z: -2.25 },
    },

    // Live Telemetry
    telemetry: {
      power: 96,
      motorTemp: 41.2,
      hydraulicPressure: 185,
      cpuLoad: 28,
      signalStrength: 94,
      damageLevel: 0,
      distanceToTarget: 2.73,
      obstacleDensity: 42,
    },

    // Timeline / Bottom Bar Feedback
    timeline: {
      label: 'IDLE',
      progress: 0,
      lastCommand: 'ARES-6 initialized — ready for operator input',
      simTime: 0,
      fps: 60,
    },

    // Mission Log entries (newest first)
    logs: [],
  };
}

class StateStore {
  constructor() {
    this.state = createInitialState();
    this._listeners = new Set();
    this._logListeners = new Set();
    this.log('ARES-6 initialized', 'ok');
  }

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  onLog(fn) {
    this._logListeners.add(fn);
    return () => this._logListeners.delete(fn);
  }

  notify(reason = 'update') {
    for (const fn of this._listeners) {
      fn(this.state, reason);
    }
  }

  setCommandFeedback(text) {
    this.state.timeline.lastCommand = text;
  }

  log(message, level = 'info') {
    const t = Math.floor(this.state.timeline.simTime);
    const mm = String(Math.floor(t / 60)).padStart(2, '0');
    const ss = String(t % 60).padStart(2, '0');
    const entry = { ts: `T+${mm}:${ss}`, message, level };
    this.state.logs.unshift(entry);
    if (this.state.logs.length > 48) {
      this.state.logs.length = 48;
    }
    this.state.timeline.lastCommand = message;
    for (const fn of this._logListeners) {
      fn(entry, this.state.logs);
    }
  }

  reset() {
    const fresh = createInitialState();
    Object.assign(this.state, fresh);
    this.log('Simulation reset to nominal lab state', 'ok');
    this.notify('reset');
  }
}

export const store = new StateStore();
