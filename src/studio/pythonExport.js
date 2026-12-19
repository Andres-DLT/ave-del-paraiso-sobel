// Texto de Python que se copia desde el estudio: los argumentos para ave_del_paraiso_sobel.py y un
// script independiente. Son funciones puras de los parámetros (sin DOM), así se prueban con Node.
import { CHAR_RAMPS, DEFAULT_PARAMS, KERNEL_PRESETS } from '../sobelEngine.js';

const sameValue = (a, b) => Math.abs(a - b) < 0.005;

/**
 * Argumentos del script de terminal que reproducen los parámetros del estudio. Siempre lleva
 * --width y --threshold; los demás solo si cambian respecto a los valores por defecto del script.
 */
export function buildCliArgs({
  cols,
  edgeThreshold,
  kernelKey,
  saturationBoost,
  contrastBoost,
  rampKey,
  viewMode,
  bgCutoff = DEFAULT_PARAMS.bgCutoff,
  background = DEFAULT_PARAMS.background
}) {
  const kFlag = kernelKey === '5' ? ' --ksize 5' : kernelKey === 'scharr' ? ' --ksize -1' : '';
  const sFlag = sameValue(saturationBoost, DEFAULT_PARAMS.saturationBoost) ? '' : ` --saturation ${saturationBoost}`;
  const cFlag = sameValue(contrastBoost, DEFAULT_PARAMS.contrastBoost) ? '' : ` --contrast ${contrastBoost}`;
  const rFlag = rampKey !== DEFAULT_PARAMS.rampKey ? ` --ramp ${rampKey}` : '';
  const mFlag = viewMode !== DEFAULT_PARAMS.viewMode ? ` --mode ${viewMode}` : '';
  const bFlag = bgCutoff !== DEFAULT_PARAMS.bgCutoff ? ` --bg-cutoff ${bgCutoff}` : '';
  const fFlag = background !== DEFAULT_PARAMS.background ? ` --background ${background}` : '';
  return `--width ${cols} --threshold ${edgeThreshold}${kFlag}${sFlag}${cFlag}${rFlag}${mFlag}${bFlag}${fFlag}`;
}

/** Script de Python independiente con los parámetros dados (menú Exportar → Script Python). */
export function buildStandalonePythonScript({
  cols,
  edgeThreshold,
  kernelKey,
  saturationBoost,
  contrastBoost,
  rampKey,
  viewMode,
  bgCutoff = DEFAULT_PARAMS.bgCutoff,
  background = DEFAULT_PARAMS.background
}) {
  const preset = KERNEL_PRESETS[kernelKey] || KERNEL_PRESETS['3'];
  const rampStr = (CHAR_RAMPS[rampKey] || CHAR_RAMPS.classic).ramp;

  return `#!/usr/bin/env python3
"""
Ave del Paraíso (Strelitzia reginae) — Arte ASCII con cv2.Sobel
Configuración exportada en vivo desde Sobel ASCII Studio
"""
import sys
import cv2
import numpy as np

WIDTH = ${cols}
EDGE_THRESHOLD = ${edgeThreshold}
SOBEL_KSIZE = ${preset.ksize}  # ${preset.label}
SATURATION_BOOST = ${saturationBoost}
CONTRAST_BOOST = ${contrastBoost}
DENSITY_RAMP = ${JSON.stringify(rampStr)}
VIEW_MODE = ${JSON.stringify(viewMode)}
BG_CUTOFF = ${bgCutoff}  # recorte de fondo
BACKGROUND = ${JSON.stringify(background)}  # "dark" o "light"

def render_strelitzia_sobel(image_path="public/ave-del-paraiso.jpg"):
    img = cv2.imread(image_path)
    if img is None:
        raise FileNotFoundError(f"No se encontró la imagen: {image_path}")

    h, w = img.shape[:2]
    rows = max(16, int((h / w) * WIDTH * 0.5))
    resized = cv2.resize(img, (WIDTH, rows), interpolation=cv2.INTER_AREA)

    # Realce botánico HSV
    hsv = cv2.cvtColor(resized, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * SATURATION_BOOST, 0, 255)
    hsv[:, :, 2] = np.clip(hsv[:, :, 2] * CONTRAST_BOOST, 0, 255)
    rgb = cv2.cvtColor(cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR), cv2.COLOR_BGR2RGB)
    edge_rgb = cv2.dilate(rgb, np.ones((3, 3), dtype=np.uint8))

    # Derivadas direccionales con cv2.Sobel
    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (3, 3), 0)
    gx = cv2.Sobel(blurred, cv2.CV_64F, 1, 0, ksize=SOBEL_KSIZE)
    gy = cv2.Sobel(blurred, cv2.CV_64F, 0, 1, ksize=SOBEL_KSIZE)

    mag_raw = np.hypot(gx, gy)
    mag = (mag_raw / (float(mag_raw.max()) + 1e-6)) * 255.0
    angle = (np.degrees(np.arctan2(gy, gx)) + 180.0) % 180.0

    glyphs = np.select(
        [angle < 22.5, angle < 67.5, angle < 112.5, angle < 157.5],
        ["|", "/", "-", "\\\\"],
        default="|",
    )
    ramp_arr = np.array(list(DENSITY_RAMP))
    lum = gray.astype(np.int32)
    is_background = (lum > 255 - BG_CUTOFF) if BACKGROUND == "light" else (lum < BG_CUTOFF)
    active = ~(is_background & (mag < EDGE_THRESHOLD))
    edge_boost = np.minimum(255, (edge_rgb.astype(np.float64) * 1.12 + 14).astype(np.int32))

    is_edge = active & (mag >= EDGE_THRESHOLD)
    idx = np.minimum(len(DENSITY_RAMP) - 1, np.maximum(1, (lum / 255.0 * (len(DENSITY_RAMP) - 1)).astype(np.int32)))
    chars = np.where(active, np.where(is_edge, glyphs, ramp_arr[idx]), " ")
    out_rgb = np.where(active[..., None], np.where(is_edge[..., None], edge_boost, rgb.astype(np.int32)), 0)

    for char_row, rgb_row in zip(chars.tolist(), out_rgb.tolist()):
        sys.stdout.write(
            "".join(" " if c == " " else f"\\033[38;2;{r};{g};{b}m{c}\\033[0m" for c, (r, g, b) in zip(char_row, rgb_row))
            + "\\n"
        )

if __name__ == "__main__":
    render_strelitzia_sobel(sys.argv[1] if len(sys.argv) > 1 else "public/ave-del-paraiso.jpg")
`;
}
