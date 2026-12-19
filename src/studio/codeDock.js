// Panel de código en vivo: las 12 líneas de Python sincronizadas con la flor, la nota de cada línea,
// el comando de terminal y las matrices del kernel de cv2.Sobel.
import { CHAR_RAMPS, KERNEL_PRESETS } from '../sobelEngine.js';
import { L } from './i18n.js';
import { buildCliArgs } from './pythonExport.js';
import { state } from './state.js';

let lastCodeDockSig = '';

export function renderKernelMatrices() {
  const container = document.getElementById('kernels-matrix-view');
  const tag = document.getElementById('kernel-tag-label');
  const preset = KERNEL_PRESETS[state.kernelKey] || KERNEL_PRESETS['3'];
  const dim = preset.size || preset.gx.length;
  if (tag) tag.textContent = `${preset.pyArg} (${dim}×${dim})`;

  const formatMatrix = (mat, title) => `
    <div class="kernel-box">
      <div class="kernel-title"><span>${title}</span><span>${dim}×${dim}</span></div>
      <div class="matrix-grid matrix-${dim}x${dim}" style="grid-template-columns: repeat(${dim}, 1fr);">
        ${mat
          .flat()
          .map(v => {
            const cls = v < 0 ? 'neg' : v > 0 ? 'pos' : '';
            return `<div class="matrix-cell ${dim === 5 ? 'cell-5x5' : ''} ${cls}">${v > 0 ? `+${v}` : v}</div>`;
          })
          .join('')}
      </div>
    </div>
  `;

  container.innerHTML = formatMatrix(preset.gx, 'Gx (Horizontal)') + formatMatrix(preset.gy, 'Gy (Vertical)');
}

export function getLivePythonLines() {
  const preset = KERNEL_PRESETS[state.kernelKey] || KERNEL_PRESETS['3'];
  const rampStr = (CHAR_RAMPS[state.rampKey] || CHAR_RAMPS.classic).ramp;
  const imgName =
    state.sourceType === 'procedural'
      ? 'procedural_strelitzia()'
      : state.sourceType === 'upload'
        ? "'custom_flower.jpg'"
        : "'public/ave-del-paraiso.jpg'";

  return [
    {
      num: '01',
      stage: 'import',
      badge: 'import',
      explain: L(
        'Importamos OpenCV (cv2) para visión artificial y NumPy (np) para cálculo matricial rápido.',
        'We import OpenCV (cv2) for computer vision and NumPy (np) for fast matrix math.'
      ),
      html: `<span class="tok-kw">import</span> cv2, numpy <span class="tok-kw">as</span> np, sys`
    },
    {
      num: '02',
      stage: 'input',
      badge: L('foto real', 'real photo'),
      explain:
        state.sourceType === 'camera'
          ? L(
              'Leemos un cuadro en vivo de tu cámara (cv2.VideoCapture). Se procesa solo en tu navegador.',
              'We read a live frame from your camera (cv2.VideoCapture). It is processed only in your browser.'
            )
          : L(
              'Cargamos la fotografía real de la flor Ave del Paraíso (o el modelo cinético 2D).',
              'We load the real photo of the Bird of Paradise flower (or the 2D kinetic model).'
            ),
      html:
        state.sourceType === 'camera'
          ? `ok, img = cv2.<span class="tok-fn">VideoCapture</span>(<span class="tok-num">0</span>).<span class="tok-fn">read</span>()  <span class="tok-cmt"># ${L('tu cámara en vivo', 'your live camera')}</span>`
          : `img = cv2.<span class="tok-fn">imread</span>(<span class="tok-str">${imgName}</span>)  <span class="tok-cmt"># Strelitzia reginae</span>`
    },
    {
      num: '03',
      stage: 'resize',
      badge: L('rejilla', 'grid'),
      explain: L(
        `Ajustamos la imagen a una cuadrícula de ${state.cols} columnas × ${state.gridData ? state.gridData.rows : 53} filas de caracteres ASCII.`,
        `We fit the image to a grid of ${state.cols} columns × ${state.gridData ? state.gridData.rows : 53} rows of ASCII characters.`
      ),
      html: `resized = cv2.<span class="tok-fn">resize</span>(img, (<span class="tok-live-val">${state.cols}</span>, <span class="tok-num">${
        state.gridData ? state.gridData.rows : 53
      }</span>), interpolation=cv2.INTER_AREA)`
    },
    {
      num: '04',
      stage: 'hsv',
      badge: L('color vivo', 'vivid color'),
      explain: L(
        `Multiplicamos la saturación (${state.saturationBoost.toFixed(2)}×) y el brillo (${state.contrastBoost.toFixed(2)}×) para encender el naranja y azul cobalto.`,
        `We multiply the saturation (${state.saturationBoost.toFixed(2)}×) and the brightness (${state.contrastBoost.toFixed(2)}×) to light up the orange and cobalt blue.`
      ),
      html: `hsv = cv2.<span class="tok-fn">cvtColor</span>(resized, cv2.COLOR_BGR2HSV) * [<span class="tok-num">1</span>, <span class="tok-live-val">${state.saturationBoost.toFixed(
        2
      )}</span>, <span class="tok-live-val">${state.contrastBoost.toFixed(2)}</span>]`
    },
    {
      num: '05',
      stage: 'blur',
      badge: L('suavizado', 'smoothing'),
      explain: L(
        'Convertimos a escala de grises y aplicamos un filtro Gaussiano 3×3 para limpiar ruido antes de medir bordes.',
        'We convert to grayscale and apply a 3×3 Gaussian filter to clean up noise before measuring edges.'
      ),
      html: `gray = cv2.<span class="tok-fn">GaussianBlur</span>(cv2.<span class="tok-fn">cvtColor</span>(resized, cv2.COLOR_BGR2GRAY), (<span class="tok-num">3</span>, <span class="tok-num">3</span>), <span class="tok-num">0</span>)`
    },
    {
      num: '06',
      stage: 'sobel_x',
      badge: 'Sobel Gx (|)',
      explain: L(
        'Derivada horizontal Gx: detecta dónde cambia la luz de izquierda a derecha (bordes verticales "|").',
        'Horizontal derivative Gx: finds where the light changes from left to right (vertical edges "|").'
      ),
      html: `gx = cv2.<span class="tok-fn">Sobel</span>(gray, cv2.CV_64F, <span class="tok-num">1</span>, <span class="tok-num">0</span>, <span class="tok-live-val">${preset.pyArg}</span>)  <span class="tok-cmt"># ∂I/∂x → |</span>`
    },
    {
      num: '07',
      stage: 'sobel_y',
      badge: 'Sobel Gy (-)',
      explain: L(
        'Derivada vertical Gy: detecta dónde cambia la luz de arriba a abajo (bordes horizontales "-").',
        'Vertical derivative Gy: finds where the light changes from top to bottom (horizontal edges "-").'
      ),
      html: `gy = cv2.<span class="tok-fn">Sobel</span>(gray, cv2.CV_64F, <span class="tok-num">0</span>, <span class="tok-num">1</span>, <span class="tok-live-val">${preset.pyArg}</span>)  <span class="tok-cmt"># ∂I/∂y → -</span>`
    },
    {
      num: '08',
      stage: 'mag',
      badge: L('fuerza |G|', 'strength |G|'),
      explain: L(
        'Teorema de Pitágoras hypot(Gx, Gy): calcula qué tan fuerte es el borde de cada pétalo de 0 a 255.',
        'Pythagorean theorem hypot(Gx, Gy): measures how strong each petal edge is, from 0 to 255.'
      ),
      html: `mag = np.<span class="tok-fn">hypot</span>(gx, gy) / np.<span class="tok-fn">hypot</span>(gx, gy).<span class="tok-fn">max</span>() * <span class="tok-num">255.0</span>`
    },
    {
      num: '09',
      stage: 'angle',
      badge: L('ángulo θ°', 'angle θ°'),
      explain: L(
        'Arcotangente arctan2(Gy, Gx): calcula el ángulo exacto (0° a 180°) hacia donde se inclina cada pétalo.',
        'Arctangent arctan2(Gy, Gx): finds the exact angle (0° to 180°) each petal leans toward.'
      ),
      html: `angle = (np.<span class="tok-fn">degrees</span>(np.<span class="tok-fn">arctan2</span>(gy, gx)) + <span class="tok-num">180.0</span>) % <span class="tok-num">180.0</span>`
    },
    {
      num: '10',
      stage: 'map_edge',
      badge: L('brújula /|\\-', 'compass /|\\-'),
      explain: L(
        "Traduce el ángulo θ° al símbolo ASCII que dibuja la inclinación real del pétalo: '|', '/', '-' o '\\'.",
        "Turns the angle θ° into the ASCII symbol that draws the petal's real slant: '|', '/', '-' or '\\'."
      ),
      html: `edge_ch = np.<span class="tok-fn">select</span>([angle&lt;<span class="tok-num">22.5</span>, angle&lt;<span class="tok-num">67.5</span>, angle&lt;<span class="tok-num">112.5</span>, angle&lt;<span class="tok-num">157.5</span>], [<span class="tok-str">'|'</span>,<span class="tok-str">'/'</span>,<span class="tok-str">'-'</span>,<span class="tok-str">'\\\\'</span>], <span class="tok-str">'|'</span>)`
    },
    {
      num: '11',
      stage: 'compose',
      badge: L('contorno+luz', 'outline+light'),
      explain: L(
        `Si la fuerza del borde supera ${state.edgeThreshold}, dibuja el trazo direccional (/|\\-); si es interior, sombrea por brillo.`,
        `If the edge strength is above ${state.edgeThreshold}, it draws the directional stroke (/|\\-); inside, it shades by brightness.`
      ),
      html: `glyph = np.<span class="tok-fn">where</span>(mag &gt;= <span class="tok-live-val">${state.edgeThreshold}</span>, edge_ch, <span class="tok-str">"${rampStr}"</span>[lum_idx])`
    },
    {
      num: '12',
      stage: 'render',
      badge: 'ANSI 24-bit',
      explain: L(
        'Imprime cada carácter coloreado con su código RGB real de 24 bits y anima la flor en tiempo real.',
        'Prints each character colored with its real 24-bit RGB code and animates the flower in real time.'
      ),
      html: `sys.stdout.<span class="tok-fn">write</span>(<span class="tok-str">f"\\033[38;2;{r};{g};{b}m{glyph}\\033[0m"</span>)  <span class="tok-cmt"># ${L('modo', 'mode')}=${state.viewMode}</span>`
    }
  ];
}

export function renderLiveCodeDock(force = false) {
  const container = document.getElementById('live-code-lines');
  if (!container) return;

  const rows = state.gridData ? state.gridData.rows : 53;
  const flashedKey = Array.from(state.flashedStages).sort().join(',');
  const sig = `${state.sourceType}|${state.cols}x${rows}|${state.edgeThreshold}|${state.kernelKey}|${state.saturationBoost}|${state.contrastBoost}|${state.rampKey}|${state.bgCutoff}|${state.background}|${state.viewMode}|${state.activeCodeLine}|${flashedKey}|${state.codeFocus}`;

  if (!force && sig === lastCodeDockSig) return;
  lastCodeDockSig = sig;

  const lines = getLivePythonLines();
  const activeLineObj = lines[Math.max(0, Math.min(lines.length - 1, state.activeCodeLine))];

  const explainerTextEl = document.getElementById('code-plain-explainer-text');
  if (explainerTextEl && activeLineObj) {
    explainerTextEl.innerHTML = `<strong>${L('Línea', 'Line')} ${activeLineObj.num} (${activeLineObj.badge}):</strong> ${activeLineObj.explain}`;
  }

  container.classList.toggle('is-focus', state.codeFocus);
  container.innerHTML = lines
    .map((line, idx) => {
      const isActive = idx === state.activeCodeLine;
      const isFlashed = state.flashedStages.has(line.stage);
      const isOutOfFocus = state.codeFocus && Math.abs(idx - state.activeCodeLine) > 1;
      return `
        <div
          class="code-line ${isActive ? 'active-step' : ''} ${isFlashed ? 'param-flash' : ''} ${isOutOfFocus ? 'out-of-focus' : ''}"
          data-code-idx="${idx}"
          data-stage="${line.stage}"
        >
          <span class="line-num">${isActive ? '▶ ' : ''}${line.num}</span>
          <span class="line-content">${line.html}</span>
          <span class="line-badge">${line.badge}</span>
        </div>
      `;
    })
    .join('');

  const cliEl = document.getElementById('live-cli-command');
  if (cliEl) {
    cliEl.innerHTML = `$ python3 ave_del_paraiso_sobel.py <span>${buildCliArgs(state)}</span>`;
  }
}

export function flashCodeStages(stages) {
  stages.forEach(s => state.flashedStages.add(s));
  renderLiveCodeDock(true);
  setTimeout(() => {
    stages.forEach(s => state.flashedStages.delete(s));
    renderLiveCodeDock(true);
  }, 420);
}

export function setCodeFocus(focus) {
  state.codeFocus = focus;
  const btn = document.getElementById('btn-toggle-code-focus');
  if (btn) {
    btn.textContent = focus ? L('▾ Ver 12 líneas', '▾ Show 12 lines') : L('▴ Solo línea activa', '▴ Active line only');
    btn.setAttribute('aria-pressed', String(!focus));
  }
  renderLiveCodeDock(true);
}
