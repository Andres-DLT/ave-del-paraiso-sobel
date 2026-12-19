// Estado compartido del estudio: parámetros de cv2.Sobel, modo, historia, cortina y fuente.

export const state = {
  sourceType: 'photo', // 'photo' | 'procedural' | 'upload' | 'camera'
  viewMode: 'combined', // 'combined' | 'edges' | 'vectors' | 'magnitude'
  renderTarget: 'canvas', // 'canvas' | 'pre'
  verticalFraming: false,
  pipExpanded: false,

  // cv2.Sobel & ASCII pipeline parameters
  cols: 88,
  edgeThreshold: 52,
  kernelKey: '3',
  saturationBoost: 1.38,
  contrastBoost: 1.16,
  rampKey: 'classic',

  // Choreography & Story state (Always alive by default!)
  choreography: 'story', // 'story' | 'bloom' | 'curtain' | 'pulse'
  motionPlaying: true,
  storyAutoCycle: true,
  storyAct: 1, // 1..5
  storyActProgress: 0, // 0..1 within current act
  phase: 0,
  bloomFactor: 1.0,

  // Split-Screen X-Ray Curtain (Foto Real <-> Arte ASCII)
  curtainEnabled: false,
  curtainPos: 0.42, // 0..1
  isDraggingCurtain: false,

  // Interactive Pointer Wind & Click Shockwaves
  pointerWind: {
    active: false,
    normX: 0.5,
    normY: 0.5,
    forceX: 0
  },
  shockwaves: [],
  pollenParticles: [],

  // Live code dock state
  activeCodeLine: 0, // 0..11
  flashedStages: new Set(),
  codeFocus: false, // true = solo la línea activa ±1 (pantallas compactas)

  // UX state
  mobileTab: 'escena', // 'escena' | 'ajustes' | 'codigo'
  immersive: false, // pantalla completa solo con la flor
  neonGlow: true, // resplandor neón sobre los caracteres
  lastPointer: null, // { clientX, clientY, isTouch }
  curtainHintSeen: false,

  // Pyodide WebAssembly state
  pyodideBusy: false,
  lastPyodideMs: null,

  // Export state
  exportBusy: false,

  // Hover cell inspector
  hoveredCell: null,

  // Cached source canvas & computed grid
  sourceCanvas: null,
  sourceVersion: 0,
  gridData: null,
  gridWarp: null
};
