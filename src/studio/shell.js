// Estructura HTML del estudio (cabecera, escenario, reproductor, código y ajustes).
import { CHAR_RAMPS } from '../sobelEngine.js';
import { STORY_ACTS } from './content.js';
import { L } from './i18n.js';
import { ICONS } from './icons.js';
import { buildCliArgs } from './pythonExport.js';
import { state } from './state.js';

// Nombres de las rampas de densidad en el idioma de la página
const RAMP_LABELS = {
  classic: L('Sobel + Clásica', 'Sobel + Classic'),
  highContrast: L('Alto Contraste', 'High Contrast'),
  botanical: L('Botánica Fina', 'Fine Botanical'),
  blocks: L('Bloques ANSI', 'ANSI Blocks')
};

export function buildShellHTML() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="studio-shell" id="studio-view">
      <header class="studio-header">
        <div class="brand-group">
          <div class="brand-emblem" aria-hidden="true">/|\\</div>
          <div class="brand-titles">
            <h1>
              ${L('Ave del Paraíso — Arte ASCII Vivo con cv2.Sobel', 'Bird of Paradise — Live ASCII Art with cv2.Sobel')}
              <span class="species-tag">Strelitzia reginae</span>
            </h1>
            <p class="brand-subtitle">
              ${L('De la fotografía real a vectores direccionales', 'From a real photo to directional vectors')} <code>(| / - \\)</code> ${L('y floración cinética en tiempo real', 'and a kinetic bloom in real time')}
            </p>
          </div>
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="btn btn-breeze${state.motionPlaying ? ' active' : ''}"
            id="btn-toggle-motion"
            aria-pressed="${state.motionPlaying}"
            title="${L('Activar/Pausar todo el movimiento de la flor', 'Play/pause all of the flower’s motion')}"
          >
            ${state.motionPlaying ? L('Flor Viva', 'Live Flower') : L('Flor en pausa', 'Flower paused')}
          </button>
          <button type="button" class="btn btn-vertical" id="btn-toggle-framing" aria-pressed="false" title="${L('Encuadre vertical 9:16 para móvil y redes', 'Vertical 9:16 framing for phones and social media')}">
            9:16
          </button>
          <button
            type="button"
            class="btn btn-vertical btn-lang"
            id="btn-language"
            data-lang="${L('en', 'es')}"
            lang="${L('en', 'es')}"
            aria-label="${L('EN · Read in English', 'ES · Ver en español')}"
            title="${L('Read in English', 'Ver en español')}"
          >
            ${L('EN', 'ES')}
          </button>

          <div class="menu-wrap" id="export-menu-wrap">
            <button
              type="button"
              class="btn btn-primary"
              id="btn-export-menu"
              aria-haspopup="menu"
              aria-expanded="false"
              aria-controls="export-menu"
            >
              ${L('Exportar', 'Export')} <span class="menu-caret" aria-hidden="true">▾</span>
            </button>
            <div class="menu-popover" id="export-menu" role="menu" hidden>
              <div class="menu-section-label">${L('Video vertical 9:16', 'Vertical 9:16 video')}</div>
              <button type="button" class="menu-item" role="menuitem" id="btn-export-webm">
                ${L('Grabar video WebM', 'Record WebM video')} <small>${L('historia completa', 'full story')}</small>
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-export-gif">
                ${L('Exportar GIF animado', 'Export animated GIF')} <small>432×768</small>
              </button>
              <div class="menu-section-label">${L('Copiar', 'Copy')}</div>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-link">
                ${L('Enlace con tus ajustes', 'Link with your settings')} <small>${L('para compartir', 'to share')}</small>
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-ascii">
                ${L('Arte ASCII (texto plano)', 'ASCII art (plain text)')}
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-ansi">
                ${L('ASCII con color ANSI', 'ASCII with ANSI color')} <small>${L('para terminal', 'for the terminal')}</small>
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-python">
                ${L('Script Python', 'Python script')} <small>${L('con tus parámetros', 'with your settings')}</small>
              </button>
              <div class="menu-section-label">${L('Descargar', 'Download')}</div>
              <button type="button" class="menu-item" role="menuitem" id="btn-export-png">
                ${L('Imagen PNG', 'PNG image')} <small>${L('alta resolución', 'high resolution')}</small>
              </button>
              <a
                class="menu-item"
                role="menuitem"
                id="btn-download-py"
                href="./ave_del_paraiso_sobel.py"
                download="ave_del_paraiso_sobel.py"
              >
                ave_del_paraiso_sobel.py
              </a>
            </div>
          </div>
        </div>
      </header>

      <main class="studio-workspace" id="studio-workspace" data-mobile-tab="escena">
        <!-- LEFT / MAIN: Split Stage (Story Explainer + Top ASCII Flower + Bottom Live Python Code) -->
        <section class="sobel-split-stage" id="sobel-split-stage" aria-label="${L('Terminal de Arte ASCII y Código en Vivo', 'ASCII art terminal and live code')}">
          <!-- ESCENARIO: barra flotante (modos + vistas + herramientas), flor ASCII y subtítulo del paso -->
          <div class="ascii-viewport-wrapper" id="ascii-viewport-wrapper">
            <div class="stage-control-bar" id="stage-control-bar">
              <div class="choreo-segment" role="radiogroup" aria-label="${L('Modo de animación', 'Animation mode')}">
                <button type="button" class="seg-btn active" data-choreo="story" role="radio" aria-checked="true" title="${L('Explicación guiada en 5 pasos', 'Guided explanation in 5 steps')}">
                  ${L('Historia', 'Story')}
                </button>
                <button type="button" class="seg-btn" data-choreo="bloom" role="radio" aria-checked="false" title="${L('Floración cinética + polen', 'Kinetic bloom + pollen')}">
                  ${L('Floración', 'Bloom')}
                </button>
                <button type="button" class="seg-btn" data-choreo="curtain" role="radio" aria-checked="false" title="${L('Compara Foto real ↔ Arte ASCII arrastrando ↔', 'Compare real photo ↔ ASCII art by dragging ↔')}">
                  ${L('Cortina', 'Curtain')}
                </button>
                <button type="button" class="seg-btn" data-choreo="pulse" role="radio" aria-checked="false" title="${L('Pulso bioluminiscente por las nervaduras', 'Bioluminescent pulse along the veins')}">
                  ${L('Pulso', 'Pulse')}
                </button>
              </div>

              <span class="float-divider" aria-hidden="true"></span>

              <div class="view-mode-tabs" role="group" aria-label="${L('Modo de visualización', 'View mode')}">
                <button type="button" class="mode-tab${state.viewMode === 'combined' ? ' active' : ''}" data-view-mode="combined" id="tab-mode-combined" aria-pressed="${state.viewMode === 'combined'}" aria-label="Sobel + Color" title="${L('Sobel + Color: bordes direccionales y relleno de luz a 24 bits', 'Sobel + Color: directional edges and 24-bit light fill')}">
                  <span class="view-glyph" aria-hidden="true">@</span><span class="view-label">Color</span>
                </button>
                <button type="button" class="mode-tab${state.viewMode === 'edges' ? ' active' : ''}" data-view-mode="edges" id="tab-mode-edges" aria-pressed="${state.viewMode === 'edges'}" aria-label="${L('Trazos', 'Strokes')} (/ | \\ -)" title="${L('Trazos: solo los bordes', 'Strokes: edges only')} (/ | \\ -)">
                  <span class="view-glyph" aria-hidden="true">/</span><span class="view-label">${L('Trazos', 'Strokes')}</span>
                </button>
                <button type="button" class="mode-tab${state.viewMode === 'vectors' ? ' active' : ''}" data-view-mode="vectors" id="tab-mode-vectors" aria-pressed="${state.viewMode === 'vectors'}" aria-label="${L('Flechas', 'Arrows')} ∇I" title="${L('Flechas: dirección del gradiente', 'Arrows: gradient direction')} ∇I (→ ↗ ↑)">
                  <span class="view-glyph" aria-hidden="true">↗</span><span class="view-label">${L('Flechas', 'Arrows')}</span>
                </button>
                <button type="button" class="mode-tab${state.viewMode === 'magnitude' ? ' active' : ''}" data-view-mode="magnitude" id="tab-mode-magnitude" aria-pressed="${state.viewMode === 'magnitude'}" aria-label="${L('Magnitud', 'Magnitude')} |G|" title="${L('Magnitud |G|: fuerza del borde', 'Magnitude |G|: edge strength')}">
                  <span class="view-glyph" aria-hidden="true">|G|</span><span class="view-label">${L('Magnitud', 'Magnitude')}</span>
                </button>
              </div>

              <span class="float-divider" aria-hidden="true"></span>

              <div class="stage-tools" role="group" aria-label="${L('Herramientas del escenario', 'Stage tools')}">
                <button type="button" class="tool-btn tool-camera" id="btn-toggle-camera" aria-pressed="false" aria-label="${L('Cámara en vivo', 'Live camera')}" title="${L('Cámara en vivo: tú en arte ASCII con cv2.Sobel', 'Live camera: you in ASCII art with cv2.Sobel')}">
                  ${ICONS.camera}
                </button>
                <button type="button" class="tool-btn" id="btn-trigger-shockwave" aria-label="${L('Onda: lanzar onda de choque vectorial', 'Wave: launch a vector shockwave')}" title="${L('Lanzar onda de choque vectorial', 'Launch a vector shockwave')}">
                  ${ICONS.wave}
                </button>
                <button type="button" class="tool-btn" id="btn-toggle-neon" aria-pressed="true" aria-label="${L('Brillo neón', 'Neon glow')}" title="${L('Brillo neón en los caracteres (N)', 'Neon glow on the characters (N)')}">
                  ${ICONS.neon}
                </button>
                <button type="button" class="tool-btn tool-zoom" id="btn-zoom" aria-pressed="false" aria-label="${L('Zoom', 'Zoom')} 1×" title="${L('Acercar la flor: 1× → 2× → 3× (teclas + y −, 0 para volver; Ctrl + rueda)', 'Zoom into the flower: 1× → 2× → 3× (+ and − keys, 0 to reset; Ctrl + wheel)')}">
                  ${ICONS.zoom}<span class="zoom-level" aria-hidden="true"></span>
                </button>
                <button type="button" class="tool-btn" id="btn-toggle-selectable" aria-pressed="false" aria-label="${L('Seleccionar texto', 'Select text')}" title="${L('Ver el arte como texto seleccionable', 'Show the art as selectable text')}">
                  ${ICONS.text}
                </button>
                <button type="button" class="tool-btn" id="btn-toggle-immersive" aria-pressed="false" aria-label="${L('Pantalla completa', 'Full screen')}" title="${L('Modo inmersivo a pantalla completa (F)', 'Immersive full-screen mode (F)')}">
                  <span class="icon-enter">${ICONS.expand}</span><span class="icon-exit">${ICONS.collapse}</span>
                </button>
              </div>
            </div>

            <div class="ascii-canvas-frame" id="ascii-canvas-frame">
              <canvas
                class="ascii-canvas"
                id="ascii-canvas"
                role="img"
                aria-label="${L('Arte ASCII direccional vivo de la flor Ave del Paraíso generado con cv2.Sobel', 'Live directional ASCII art of the Bird of Paradise flower made with cv2.Sobel')}"
              ></canvas>
              <canvas class="ascii-glow" id="ascii-glow" aria-hidden="true"></canvas>
              <div class="live-badge" id="live-camera-badge" hidden>
                <span class="live-dot" aria-hidden="true"></span>
                <span class="live-label">${L('En vivo', 'Live')}</span>
                <button type="button" class="live-btn" id="btn-camera-switch" hidden aria-label="${L('Cambiar de cámara', 'Switch camera')}" title="${L('Cambiar de cámara', 'Switch camera')}">
                  ${ICONS.switchCamera}
                </button>
                <button type="button" class="live-btn" id="btn-camera-stop" aria-label="${L('Apagar la cámara', 'Turn off the camera')}" title="${L('Apagar la cámara y volver a la flor', 'Turn off the camera and go back to the flower')}">
                  ${ICONS.close}
                </button>
              </div>
            </div>
            <div class="sr-only" id="ascii-sr-summary" aria-live="polite"></div>
            <pre class="ascii-pre-selectable" id="ascii-pre" hidden></pre>

            <!-- SUBTÍTULO DEL PASO (como en un video) -->
            <div class="story-caption" id="story-explainer-banner" aria-live="polite">
              <div class="story-caption-head">
                <span class="story-badge" id="story-banner-badge">${L('PASO 1 DE 5', 'STEP 1 OF 5')}</span>
                <strong class="story-title" id="story-banner-title">${STORY_ACTS[0].title}</strong>
              </div>
              <p class="story-subtitle" id="story-banner-subtitle">${STORY_ACTS[0].subtitle}</p>
            </div>

            <!-- Floating X-Ray Magnifier Lens on Hover/Touch -->
            <div class="xray-lens-card" id="xray-lens-card" hidden>
              <div class="xray-lens-header">
                <span>${L('Lupa Rayos X cv2.Sobel', 'cv2.Sobel X-ray lens')}</span>
                <code id="xray-coord-label">(0, 0)</code>
              </div>
              <div class="xray-lens-body">
                <canvas id="xray-patch-canvas" width="76" height="76"></canvas>
                <div class="xray-lens-math">
                  <div class="xray-glyph-row">
                    <span class="xray-big-arrow" id="xray-arrow-char">↗</span>
                    <span class="xray-equals">→</span>
                    <span class="xray-big-glyph" id="xray-edge-char">/</span>
                  </div>
                  <div class="xray-angle-line" id="xray-angle-text">${L('Ángulo', 'Angle')}: 45°</div>
                  <div class="xray-plain-explain" id="xray-plain-explain">
                    ${L('Borde diagonal detectado', 'Diagonal edge detected')}
                  </div>
                </div>
              </div>
            </div>

            <div class="coach-mark" id="coach-mark" hidden>
              <div class="coach-row"><span class="coach-ico">1.</span> <span>${L('Pasa el cursor <em>(o toca)</em> la flor: lupa Rayos X + viento', 'Hover <em>(or tap)</em> the flower: X-ray lens + wind')}</span></div>
              <div class="coach-row"><span class="coach-ico">2.</span> <span>${L('Clic en un pétalo = onda vectorial', 'Click a petal = vector wave')}</span></div>
              <div class="coach-row"><span class="coach-ico">3.</span> <span>${L('Arrastra la línea de tiempo para recorrer los 5 pasos', 'Drag the timeline to go through the 5 steps')}</span></div>
              <div class="coach-row coach-row-keys"><span class="coach-ico">4.</span> <span>${L('Tecla F = pantalla completa · Espacio = pausa · + / − = zoom', 'F key = full screen · Space = pause · + / − = zoom')}</span></div>
              <button type="button" class="btn btn-sm" id="btn-coach-dismiss">${L('Entendido', 'Got it')}</button>
            </div>

            <div class="reference-pip" id="reference-pip" title="${L('Haz clic para ampliar/reducir la foto original', 'Click to enlarge/shrink the original photo')}">
              <div class="reference-pip-header">
                <span id="pip-title">${L('Foto Original', 'Original Photo')}</span>
                <span id="pip-toggle-label">+/-</span>
              </div>
              <canvas id="pip-canvas" aria-label="${L('Miniatura de la imagen de referencia original', 'Thumbnail of the original reference image')}"></canvas>
            </div>
          </div>

          <!-- REPRODUCTOR: play/pausa, línea de tiempo con 5 capítulos arrastrable y datos de cv2.Sobel -->
          <div class="story-player" id="story-player">
            <button
              type="button"
              class="player-btn player-play"
              id="btn-story-autoplay"
              aria-label="${L('Pausar avance automático', 'Pause autoplay')}"
              aria-pressed="true"
              title="${L('Reproducir / pausar la historia (Espacio)', 'Play / pause the story (Space)')}"
            >
              <span class="icon-pause">${ICONS.pause}</span><span class="icon-play">${ICONS.play}</span>
            </button>
            <button type="button" class="player-btn" id="btn-story-prev" aria-label="${L('Paso anterior', 'Previous step')}" title="${L('Paso anterior', 'Previous step')} (←)">
              ${ICONS.prev}
            </button>

            <div
              class="story-timeline"
              id="story-timeline"
              role="slider"
              tabindex="0"
              aria-label="${L('Línea de tiempo de la historia en 5 pasos', 'Timeline of the 5-step story')}"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="0"
              aria-valuetext="${L('Paso', 'Step')} 1 ${L('de', 'of')} 5: ${STORY_ACTS[0].chapter}"
            >
              <div class="timeline-track">
                ${STORY_ACTS.map(
                  s =>
                    `<div class="timeline-chapter" data-chapter="${s.act}"><div class="chapter-fill" id="chapter-fill-${s.act}"></div></div>`
                ).join('')}
                <div class="timeline-playhead" id="timeline-playhead" aria-hidden="true"></div>
              </div>
              <div class="timeline-labels" aria-hidden="true">
                ${STORY_ACTS.map(
                  s =>
                    `<span class="chapter-label" data-chapter="${s.act}" id="chapter-label-${s.act}"><span class="chapter-num">${s.act}</span><span class="chapter-name">${s.chapter}</span></span>`
                ).join('')}
              </div>
            </div>

            <button type="button" class="player-btn" id="btn-story-next" aria-label="${L('Paso siguiente', 'Next step')}" title="${L('Paso siguiente', 'Next step')} (→)">
              ${ICONS.next}
            </button>

            <div class="player-stats" id="sobel-hud-bar">
              <span class="hud-pill" id="pyodide-runtime-pill" hidden>WASM <strong id="stat-pyodide-ms">-- ms</strong></span>
              <span class="hud-pill" title="${L('Celdas que cv2.Sobel marcó como borde', 'Cells cv2.Sobel marked as edges')}">${L('Bordes', 'Edges')} <strong id="stat-edge-ratio">--%</strong></span>
              <span class="hud-pill" title="${L('Celdas con carácter dibujado', 'Cells with a character drawn')}">${L('Celdas', 'Cells')} <strong id="stat-active-cells">--</strong></span>
              <span class="hud-pill" title="${L('Columnas × filas de la rejilla ASCII', 'Columns × rows of the ASCII grid')}"><strong id="terminal-dim-label">88×53</strong></span>
            </div>
          </div>

          <!-- LOWER VIEWPORT: LIVE PYTHON CODE DOCK ("con código en vivo abajo") -->
          <div class="live-code-dock" id="live-code-dock">
            <div class="code-dock-header">
              <div class="code-dock-title">
                <span class="code-live-indicator"></span>
                <span>ave_del_paraiso_sobel.py — ${L('Código en Vivo Sincronizado', 'Synced Live Code')}</span>
              </div>
              <div class="header-actions">
                <button
                  type="button"
                  class="btn btn-sm btn-pyodide"
                  id="btn-run-pyodide"
                  title="${L('Ejecuta el script real con OpenCV (cv2.Sobel) compilado a WebAssembly mediante Pyodide', 'Runs the real script with OpenCV (cv2.Sobel) compiled to WebAssembly through Pyodide')}"
                >
                  ${L('Ejecutar Python Real', 'Run Real Python')}
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  id="btn-toggle-code-focus"
                  aria-pressed="false"
                  aria-controls="live-code-lines"
                  title="${L('Alternar entre ver solo la línea activa o las 12 líneas', 'Switch between only the active line and all 12 lines')}"
                >
                  ▾ ${L('Ver 12 líneas', 'Show 12 lines')}
                </button>
                <button type="button" class="btn btn-sm sheet-close" data-close-sheet aria-label="${L('Cerrar panel de código', 'Close code panel')}">${L('Cerrar', 'Close')}</button>
              </div>
            </div>

            <!-- PLAIN-SPANISH TRANSLATION OF ACTIVE CODE LINE -->
            <div class="code-plain-explainer" id="code-plain-explainer">
              <span class="explainer-icon">${L('Nota:', 'Note:')}</span>
              <span id="code-plain-explainer-text">
                ${L('Haz clic en cualquier línea de código para ver qué hace en español sencillo y resaltar su efecto en la flor.', 'Click any line of code to see what it does in plain English and highlight its effect on the flower.')}
              </span>
            </div>

            <div class="code-lines-container" id="live-code-lines"></div>

            <div class="cli-command-bar">
              <code class="cli-prompt" id="live-cli-command">$ python3 ave_del_paraiso_sobel.py ${buildCliArgs(state)}</code>
              <button type="button" class="btn btn-sm" id="btn-copy-cli">${L('Copiar CLI', 'Copy CLI')}</button>
            </div>
          </div>
        </section>

        <!-- RIGHT SIDEBAR: Image Source, Interactive Parameters & Sobel Kernel Matrices -->
        <aside class="controls-sidebar" id="controls-sidebar" aria-label="${L('Ajustes del Pipeline cv2.Sobel', 'cv2.Sobel pipeline settings')}">
          <div class="sheet-header">
            <strong>${L('Ajustes cv2.Sobel', 'cv2.Sobel settings')}</strong>
            <button type="button" class="btn btn-sm sheet-close" data-close-sheet aria-label="${L('Cerrar ajustes', 'Close settings')}">${L('Cerrar', 'Close')}</button>
          </div>

          <div class="panel-card">
            <div class="panel-heading">
              <h2>${L('Fuente Botánica', 'Botanical Source')}</h2>
              <span class="panel-tag">Strelitzia</span>
            </div>
            <div class="source-grid">
              <button type="button" class="source-btn active" data-source="photo" id="btn-src-photo">
                ${L('Foto Estudio HD', 'HD Studio Photo')}
              </button>
              <button type="button" class="source-btn" data-source="procedural" id="btn-src-procedural">
                ${L('Flor Cinética 2D', 'Kinetic 2D Flower')}
              </button>
              <button type="button" class="source-btn source-btn-camera" data-source="camera" id="btn-src-camera">
                ${ICONS.camera}<span>${L('Cámara en vivo', 'Live camera')}</span>
              </button>
            </div>
            <p class="source-note" id="camera-privacy-note">${L('La cámara se procesa solo en tu navegador: no se graba ni se envía nada.', 'The camera is processed only in your browser: nothing is recorded or sent.')}</p>
            <label class="upload-label" for="input-upload-image">
              <span>${L('Subir otra flor / imagen...', 'Upload another flower / image...')}</span>
              <input type="file" id="input-upload-image" accept="image/*" hidden />
            </label>
            <p class="source-note upload-hint">${L('También puedes arrastrar una imagen a la página o pegarla con Ctrl+V.', 'You can also drag an image onto the page or paste it with Ctrl+V.')}</p>
          </div>

          <div class="panel-card">
            <div class="panel-heading">
              <h2>${L('Parámetros cv2.Sobel', 'cv2.Sobel Parameters')}</h2>
              <span class="panel-tag">${L('Tiempo Real', 'Real Time')}</span>
            </div>

            <div class="control-group">
              <div class="control-item">
                <div class="control-label">
                  <label for="slider-cols">${L('Resolución Columnas', 'Column Resolution')} (<code>WIDTH</code>)</label>
                  <code id="val-cols">${state.cols} cols</code>
                </div>
                <input type="range" id="slider-cols" min="48" max="140" step="2" value="${state.cols}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="slider-threshold">${L('Umbral de Borde', 'Edge Threshold')} (<code>EDGE_THRESH</code>)</label>
                  <code id="val-threshold">${state.edgeThreshold}</code>
                </div>
                <input type="range" id="slider-threshold" min="14" max="150" step="1" value="${state.edgeThreshold}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="select-kernel">${L('Operador Derivativo', 'Derivative Operator')} (<code>ksize</code>)</label>
                </div>
                <select class="select-input" id="select-kernel">
                  ${[
                    ['3', `cv2.Sobel (ksize=3) — ${L('Estándar 3×3', 'Standard 3×3')}`],
                    ['5', `cv2.Sobel (ksize=5) — ${L('Suavizado 5×5 Real', 'Real 5×5 smoothing')}`],
                    ['scharr', `cv2.Sobel (ksize=-1) — ${L('Filtro Scharr', 'Scharr filter')}`]
                  ]
                    .map(
                      ([k, label]) =>
                        `<option value="${k}"${k === state.kernelKey ? ' selected' : ''}>${label}</option>`
                    )
                    .join('')}
                </select>
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="slider-saturation">${L('Saturación Botánica HSV', 'Botanical HSV Saturation')}</label>
                  <code id="val-saturation">${state.saturationBoost.toFixed(2)}×</code>
                </div>
                <input type="range" id="slider-saturation" min="0.5" max="2.2" step="0.02" value="${state.saturationBoost}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="slider-contrast">${L('Contraste / Brillo', 'Contrast / Brightness')}</label>
                  <code id="val-contrast">${state.contrastBoost.toFixed(2)}×</code>
                </div>
                <input type="range" id="slider-contrast" min="0.7" max="1.8" step="0.02" value="${state.contrastBoost}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="select-ramp">${L('Rampa de Densidad ASCII', 'ASCII Density Ramp')}</label>
                </div>
                <select class="select-input" id="select-ramp">
                  ${Object.entries(CHAR_RAMPS)
                    .map(
                      ([k, v]) =>
                        `<option value="${k}"${k === state.rampKey ? ' selected' : ''}>${RAMP_LABELS[k] || k} (${v.ramp})</option>`
                    )
                    .join('')}
                </select>
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="slider-bg-cutoff">${L('Recorte de fondo', 'Background cutoff')} (<code>BG_CUTOFF</code>)</label>
                  <code id="val-bg-cutoff">${state.bgCutoff}</code>
                </div>
                <input
                  type="range"
                  id="slider-bg-cutoff"
                  min="0"
                  max="160"
                  step="1"
                  value="${state.bgCutoff}"
                  title="${L('Súbelo para borrar el fondo de la cámara o de tus fotos', 'Raise it to erase the background of the camera or your photos')}"
                />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="select-background">${L('Tipo de fondo', 'Background type')}</label>
                </div>
                <select class="select-input" id="select-background">
                  ${[
                    ['dark', L('Oscuro — se borra lo más oscuro', 'Dark — the darkest parts are erased')],
                    [
                      'light',
                      L(
                        'Claro (papel, pared blanca) — se borra lo más claro',
                        'Light (paper, white wall) — the lightest parts are erased'
                      )
                    ]
                  ]
                    .map(
                      ([k, label]) =>
                        `<option value="${k}"${k === state.background ? ' selected' : ''}>${label}</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-heading">
              <h2>${L('¿Por qué cv2.Sobel?', 'Why cv2.Sobel?')}</h2>
              <span class="panel-tag" id="kernel-tag-label">ksize=3</span>
            </div>
            <p style="font-size: 0.76rem; color: var(--text-secondary);">
              ${L('Un ASCII común solo mide brillo.', 'Ordinary ASCII art only measures brightness.')} <strong>cv2.Sobel</strong> ${L('mide hacia dónde apunta cada borde', 'measures which way each edge points')} (<code style="color: var(--strelitzia-orange);">Gx</code>, <code style="color: var(--strelitzia-blue);">Gy</code>) ${L('para dibujar la silueta exacta:', 'to draw the exact outline:')}
            </p>
            <div class="compass-legend" style="margin-bottom: 10px;">
              <div class="compass-item">
                <div class="compass-glyph">|</div>
                <div class="compass-angle">${L('Vertical', 'Vertical')}</div>
              </div>
              <div class="compass-item">
                <div class="compass-glyph">/</div>
                <div class="compass-angle">Diagonal 45°</div>
              </div>
              <div class="compass-item">
                <div class="compass-glyph">-</div>
                <div class="compass-angle">${L('Horizontal', 'Horizontal')}</div>
              </div>
              <div class="compass-item">
                <div class="compass-glyph">\\</div>
                <div class="compass-angle">Diagonal 135°</div>
              </div>
            </div>
            <div class="kernels-grid" id="kernels-matrix-view"></div>
          </div>
        </aside>
      </main>

      <nav class="mobile-tabbar" id="mobile-tabbar" aria-label="${L('Secciones', 'Sections')}">
        <button type="button" class="mobile-tab active" data-mobile-tab="escena" aria-pressed="true">
          ${L('Escena', 'Stage')}
        </button>
        <button type="button" class="mobile-tab" data-mobile-tab="ajustes" aria-pressed="false">
          ${L('Ajustes', 'Settings')}
        </button>
        <button type="button" class="mobile-tab" data-mobile-tab="codigo" aria-pressed="false">
          ${L('Código', 'Code')}
        </button>
      </nav>

      <div class="toast-msg" id="toast-msg" role="status" aria-live="polite"></div>
      <div class="drop-overlay" id="drop-overlay" hidden>
        <div class="drop-overlay-card">
          <strong>${L('Suelta la imagen', 'Drop the image')}</strong>
          <span>${L('y cv2.Sobel la convierte en arte ASCII', 'and cv2.Sobel turns it into ASCII art')}</span>
        </div>
      </div>
    </div>
  `;
}
