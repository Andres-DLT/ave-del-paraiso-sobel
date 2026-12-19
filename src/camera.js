// Cámara en vivo como fuente de cv2.Sobel. Todo ocurre en el navegador: los cuadros se dibujan en un
// lienzo local y ninguno se graba ni se envía a ningún servidor.
import { L } from './studio/i18n.js';

// La rejilla ASCII se ve mejor sin formatos extremos: el cuadro se recorta al centro entre 3:4 y 4:3.
export const CAMERA_MIN_ASPECT = 3 / 4;
export const CAMERA_MAX_ASPECT = 4 / 3;
// Ancho máximo del cuadro recortado: suficiente para la foto nítida de la cortina sin gastar de más.
const CAMERA_MAX_WIDTH = 960;

export function isCameraSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
}

/** Recorte centrado (en píxeles del video) cuya proporción ancho/alto queda entre 3:4 y 4:3. */
export function computeCameraCrop(videoW, videoH, minAspect = CAMERA_MIN_ASPECT, maxAspect = CAMERA_MAX_ASPECT) {
  if (!(videoW > 0) || !(videoH > 0)) return { sx: 0, sy: 0, sw: 0, sh: 0 };
  let sw = videoW;
  let sh = videoH;
  const aspect = videoW / videoH;
  if (aspect > maxAspect) sw = Math.round(videoH * maxAspect);
  else if (aspect < minAspect) sh = Math.round(videoW / minAspect);
  return { sx: Math.round((videoW - sw) / 2), sy: Math.round((videoH - sh) / 2), sw, sh };
}

/** Mensaje sencillo (en el idioma de la página) para cada error de getUserMedia. */
export function describeCameraError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return L(
      'Permiso de cámara denegado. Puedes activarlo en los permisos del sitio de tu navegador.',
      'Camera permission denied. You can allow it in your browser’s site permissions.'
    );
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') {
    return L('No se encontró ninguna cámara en este dispositivo.', 'No camera was found on this device.');
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return L(
      'La cámara está ocupada por otra aplicación. Ciérrala e inténtalo de nuevo.',
      'The camera is in use by another app. Close it and try again.'
    );
  }
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return L('La cámara solo funciona en páginas seguras (https).', 'The camera only works on secure pages (https).');
  }
  if (name === 'NotSupportedError' || name === 'TypeError') {
    return L(
      'Este navegador no permite usar la cámara en esta página.',
      'This browser does not allow the camera on this page.'
    );
  }
  return `${L('No se pudo abrir la cámara', 'Could not open the camera')}${err?.message ? `: ${err.message}` : '.'}`;
}

/**
 * Controlador de la cámara: abre el flujo, copia cada cuadro nuevo a `canvas` (recortado y, con la
 * cámara frontal, en espejo) y permite cambiar de cámara, pausar y detener.
 */
export function createLiveCamera({ onEnded = null } = {}) {
  const canvas = document.createElement('canvas');
  // Sin willReadFrequently: nadie lee sus píxeles y así el video se copia en la GPU, no en la CPU
  const ctx = canvas.getContext('2d', { alpha: false });
  let video = null;
  let stream = null;
  let mirror = true;
  let facing = 'user';
  let devices = [];
  let currentDeviceId = null;
  let frameReady = false;
  let lastTime = -1;
  let generation = 0;

  const stopTracks = () => {
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
  };

  // Con requestVideoFrameCallback solo se copia un cuadro cuando la cámara entrega uno nuevo
  const watchFrames = gen => {
    if (!video?.requestVideoFrameCallback) return;
    video.requestVideoFrameCallback(() => {
      if (gen !== generation || !stream) return;
      frameReady = true;
      watchFrames(gen);
    });
  };

  async function start(deviceId = null) {
    if (!isCameraSupported()) {
      const err = new Error('getUserMedia no disponible');
      err.name = 'NotSupportedError';
      throw err;
    }
    const size = { width: { ideal: 1280 }, height: { ideal: 720 } };
    const video_ = deviceId ? { deviceId: { exact: deviceId }, ...size } : { facingMode: 'user', ...size };
    const newStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: video_ });

    generation++;
    stopTracks();
    stream = newStream;
    if (!video) {
      video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('aria-hidden', 'true');
      // Safari en iPhone solo decodifica cuadros de un video que está en la página (aunque no se vea)
      video.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(video);
    }
    video.srcObject = stream;
    if (!video.videoWidth) {
      await new Promise(resolve => video.addEventListener('loadedmetadata', resolve, { once: true }));
    }
    await video.play().catch(() => {});

    const track = stream.getVideoTracks()[0];
    const settings = track?.getSettings?.() || {};
    facing = settings.facingMode || 'user';
    // La cámara frontal se ve en espejo, como en una videollamada; la trasera, tal cual
    mirror = facing !== 'environment';
    currentDeviceId = settings.deviceId || deviceId || null;
    track?.addEventListener('ended', () => {
      if (track === stream?.getVideoTracks()[0]) onEnded?.();
    });

    try {
      devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    } catch {
      devices = [];
    }

    lastTime = -1;
    frameReady = true;
    watchFrames(generation);
    captureFrame(true);
  }

  /** Copia el cuadro actual al lienzo. Devuelve true si había uno nuevo. */
  function captureFrame(force = false) {
    if (!video || !stream || video.readyState < 2 || !video.videoWidth) return false;
    if (!force) {
      if (video.requestVideoFrameCallback) {
        if (!frameReady) return false;
      } else if (video.currentTime === lastTime) {
        return false;
      }
    }
    frameReady = false;
    lastTime = video.currentTime;

    const crop = computeCameraCrop(video.videoWidth, video.videoHeight);
    const scale = Math.min(1, CAMERA_MAX_WIDTH / crop.sw);
    const w = Math.max(1, Math.round(crop.sw * scale));
    const h = Math.max(1, Math.round(crop.sh * scale));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? w : 0, 0);
    ctx.drawImage(video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return true;
  }

  /** Pasa a la siguiente cámara del dispositivo (frontal ↔ trasera en el teléfono). */
  async function switchCamera() {
    if (devices.length < 2) return false;
    const previous = currentDeviceId;
    const idx = devices.findIndex(d => d.deviceId === currentDeviceId);
    const next = devices[(idx + 1) % devices.length];
    // Muchos teléfonos no abren la cámara trasera mientras la frontal sigue encendida
    stopTracks();
    try {
      await start(next.deviceId);
    } catch (err) {
      if (previous) await start(previous).catch(() => {});
      throw err;
    }
    return true;
  }

  // Al ocultar la pestaña se apaga la imagen (y la luz de la cámara) sin pedir permiso otra vez al volver
  function setPaused(paused) {
    stream?.getVideoTracks().forEach(track => {
      track.enabled = !paused;
    });
    if (!paused) frameReady = true;
  }

  function stop() {
    generation++;
    stopTracks();
    if (video) {
      video.pause();
      video.srcObject = null;
      video.remove();
      video = null;
    }
    devices = [];
    currentDeviceId = null;
  }

  return {
    canvas,
    start,
    stop,
    captureFrame,
    switchCamera,
    setPaused,
    get active() {
      return Boolean(stream);
    },
    get canSwitch() {
      return devices.length > 1;
    },
    get facing() {
      return facing;
    }
  };
}
