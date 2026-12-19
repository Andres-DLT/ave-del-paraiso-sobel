// Fuentes de imagen: foto de estudio, flor cinética 2D, imagen subida y cámara en vivo.
import { createLiveCamera, describeCameraError, isCameraSupported } from '../camera.js';
import { extractCroppedImageCanvas } from '../sobelEngine.js';
import { flashCodeStages } from './codeDock.js';
import { recomputeAndRender, renderProceduralFrame } from './frame.js';
import { measureLiveBadge } from './layout.js';
import { prefersReducedMotion } from './preferences.js';
import { renderPipPreview } from './renderer.js';
import { state } from './state.js';
import { invalidateStoryBanner, selectStoryAct, setChoreography } from './story.js';
import { showToast } from './toast.js';

export function loadPhotoPreset(autoStart = !prefersReducedMotion()) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    releaseCamera();
    state.sourceType = 'photo';
    state.sourceCanvas = extractCroppedImageCanvas(img);
    state.sourceVersion++;
    renderPipPreview();
    recomputeAndRender(state.phase, state.bloomFactor);
    if (autoStart) {
      state.motionPlaying = true;
      selectStoryAct(1, true);
    }
  };
  img.onerror = () => {
    loadProceduralPreset(autoStart);
  };
  img.src = './ave-del-paraiso.jpg';
}

export function loadProceduralPreset(autoStart = !prefersReducedMotion()) {
  releaseCamera();
  state.sourceType = 'procedural';
  state.sourceCanvas = renderProceduralFrame(state.phase, state.bloomFactor);
  state.sourceVersion++;
  renderPipPreview();
  recomputeAndRender(state.phase, state.bloomFactor);
  if (autoStart) {
    state.motionPlaying = true;
    setChoreography('bloom');
  }
}

// Carga una imagen elegida por el usuario y arranca la historia en 5 pasos sobre ella
export function loadUploadedImage(file) {
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      releaseCamera();
      state.sourceType = 'upload';
      document.querySelectorAll('[data-source]').forEach(b => b.classList.remove('active'));
      state.sourceCanvas = extractCroppedImageCanvas(img);
      state.sourceVersion++;
      renderPipPreview();
      recomputeAndRender(state.phase, state.bloomFactor);
      selectStoryAct(1, true);
      flashCodeStages(['input']);
      showToast('Imagen cargada: iniciando transformación cv2.Sobel en 5 pasos');
    };
    img.onerror = () => showToast('No se pudo abrir esa imagen: prueba con un JPG, PNG o WebP', 4200);
    img.src = ev.target.result;
  };
  reader.onerror = () => showToast('No se pudo leer el archivo', 3600);
  reader.readAsDataURL(file);
}

// --- Cámara en vivo --------------------------------------------------------------------------------
// La cámara es una fuente más: cada cuadro nuevo se copia a un lienzo que pasa por el mismo cv2.Sobel.
let liveCamera = null;
let cameraStarting = false;
let cameraFrameCount = 0;

export async function startCameraSource() {
  if (cameraStarting || (state.sourceType === 'camera' && liveCamera?.active)) return;
  if (!isCameraSupported()) {
    showToast(describeCameraError({ name: 'NotSupportedError' }), 4800);
    return;
  }
  cameraStarting = true;
  syncCameraUI();
  try {
    if (!liveCamera) {
      liveCamera = createLiveCamera({
        onEnded: () => {
          if (state.sourceType !== 'camera') return;
          showToast('La cámara se desconectó: volvemos a la flor', 3600);
          stopCameraSource();
        }
      });
    }
    await liveCamera.start();
  } catch (err) {
    cameraStarting = false;
    liveCamera?.stop();
    syncCameraUI();
    showToast(describeCameraError(err), 5200);
    return;
  }

  cameraStarting = false;
  state.sourceType = 'camera';
  state.sourceCanvas = liveCamera.canvas;
  state.sourceVersion++;
  cameraFrameCount = 0;
  invalidateStoryBanner();
  document
    .querySelectorAll('[data-source]')
    .forEach(b => b.classList.toggle('active', b.getAttribute('data-source') === 'camera'));
  syncCameraUI();
  renderPipPreview();
  flashCodeStages(['input']);
  // La cortina recorre tu imagen: de un lado la cámara, del otro lo que ve cv2.Sobel
  setChoreography('curtain');
  showToast('Cámara en vivo: se procesa solo en tu navegador. Arrastra el asa ↔ para comparar.', 4200);
}

// Apaga la cámara sin cambiar de fuente (lo usan las demás fuentes al cargarse)
export function releaseCamera() {
  if (!liveCamera?.active) return;
  liveCamera.stop();
  invalidateStoryBanner();
  syncCameraUI();
}

// Apaga la cámara y vuelve a la foto de la flor
export function stopCameraSource() {
  releaseCamera();
  document
    .querySelectorAll('[data-source]')
    .forEach(b => b.classList.toggle('active', b.getAttribute('data-source') === 'photo'));
  loadPhotoPreset(true);
}

// Copia el cuadro más reciente de la cámara (si hay uno nuevo) a la fuente de cv2.Sobel
export function pullCameraFrame(force = false) {
  if (!liveCamera?.active || !liveCamera.captureFrame(force)) return false;
  state.sourceVersion++;
  cameraFrameCount++;
  if (force || cameraFrameCount % 3 === 0) renderPipPreview();
  return true;
}

export function syncCameraUI() {
  const on = state.sourceType === 'camera' && Boolean(liveCamera?.active);
  const toolBtn = document.getElementById('btn-toggle-camera');
  if (toolBtn) {
    toolBtn.classList.toggle('active', on);
    toolBtn.classList.toggle('is-busy', cameraStarting);
    toolBtn.setAttribute('aria-pressed', String(on));
    toolBtn.setAttribute('aria-label', on ? 'Apagar la cámara' : 'Cámara en vivo');
    toolBtn.title = on ? 'Apagar la cámara y volver a la flor' : 'Cámara en vivo: tú en arte ASCII con cv2.Sobel';
  }
  document.getElementById('btn-src-camera')?.classList.toggle('is-busy', cameraStarting);
  const badge = document.getElementById('live-camera-badge');
  if (badge) {
    badge.hidden = !on;
    badge.classList.toggle('is-paused', on && !state.motionPlaying);
  }
  const label = badge?.querySelector('.live-label');
  if (label) label.textContent = state.motionPlaying ? 'En vivo' : 'En pausa';
  const switchBtn = document.getElementById('btn-camera-switch');
  if (switchBtn) switchBtn.hidden = !(on && liveCamera.canSwitch);
  const pipTitle = document.getElementById('pip-title');
  if (pipTitle) pipTitle.textContent = on ? 'Tu cámara' : 'Foto Original';
  document.body.classList.toggle('is-live-camera', on);
  // El ancho de la insignia cambia con "En vivo"/"En pausa" y con el botón de cambiar cámara
  measureLiveBadge();
}

// Botón de cámara de la barra flotante, indicador EN VIVO (cambiar / apagar) y pestaña oculta
export function bindCameraControls() {
  document.getElementById('btn-toggle-camera')?.addEventListener('click', () => {
    if (state.sourceType === 'camera' && liveCamera?.active) stopCameraSource();
    else startCameraSource();
  });
  document.getElementById('btn-camera-stop')?.addEventListener('click', stopCameraSource);
  document.getElementById('btn-camera-switch')?.addEventListener('click', async () => {
    try {
      await liveCamera?.switchCamera();
      pullCameraFrame(true);
      syncCameraUI();
      showToast(liveCamera?.facing === 'environment' ? 'Cámara trasera' : 'Cámara frontal', 1600);
    } catch (err) {
      showToast(describeCameraError(err), 4200);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (state.sourceType === 'camera' && liveCamera?.active) liveCamera.setPaused(document.hidden);
  });
}
