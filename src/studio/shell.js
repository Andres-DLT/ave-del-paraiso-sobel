// Estructura HTML del estudio (cabecera, escenario, reproductor, código y ajustes).
import { CHAR_RAMPS } from '../sobelEngine.js';
import { STORY_ACTS } from './content.js';
import { ICONS } from './icons.js';
import { buildCliArgs } from './pythonExport.js';
import { state } from './state.js';

export function buildShellHTML() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="studio-shell" id="studio-view">
      <header class="studio-header">
        <div class="brand-group">
          <div class="brand-emblem" aria-hidden="true">/|\\</div>
          <div class="brand-titles">
            <h1>
              Ave del Paraíso — Arte ASCII Vivo con cv2.Sobel
              <span class="species-tag">Strelitzia reginae</span>
            </h1>
            <p class="brand-subtitle">
              De la fotografía real a vectores direccionales <code>(| / - \\)</code> y floración cinética en tiempo real
            </p>
          </div>
        </div>

        <div class="header-actions">
          <button
            type="button"
            class="btn btn-breeze${state.motionPlaying ? ' active' : ''}"
            id="btn-toggle-motion"
            aria-pressed="${state.motionPlaying}"
            title="Activar/Pausar todo el movimiento de la flor"
          >
            ${state.motionPlaying ? 'Flor Viva' : 'Flor en pausa'}
          </button>
          <button type="button" class="btn btn-vertical" id="btn-toggle-framing" aria-pressed="false" title="Encuadre vertical 9:16 para móvil y redes">
            9:16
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
              Exportar <span class="menu-caret" aria-hidden="true">▾</span>
            </button>
            <div class="menu-popover" id="export-menu" role="menu" hidden>
              <div class="menu-section-label">Video vertical 9:16</div>
              <button type="button" class="menu-item" role="menuitem" id="btn-export-webm">
                Grabar video WebM <small>historia completa</small>
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-export-gif">
                Exportar GIF animado <small>432×768</small>
              </button>
              <div class="menu-section-label">Copiar</div>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-link">
                Enlace con tus ajustes <small>para compartir</small>
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-ascii">
                Arte ASCII (texto plano)
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-ansi">
                ASCII con color ANSI <small>para terminal</small>
              </button>
              <button type="button" class="menu-item" role="menuitem" id="btn-copy-python">
                Script Python <small>con tus parámetros</small>
              </button>
              <div class="menu-section-label">Descargar</div>
              <button type="button" class="menu-item" role="menuitem" id="btn-export-png">
                Imagen PNG <small>alta resolución</small>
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
        <section class="sobel-split-stage" id="sobel-split-stage" aria-label="Terminal de Arte ASCII y Código en Vivo">
          <!-- ESCENARIO: barra flotante (modos + vistas + herramientas), flor ASCII y subtítulo del paso -->
          <div class="ascii-viewport-wrapper" id="ascii-viewport-wrapper">
            <div class="stage-control-bar" id="stage-control-bar">
              <div class="choreo-segment" role="radiogroup" aria-label="Modo de animación">
                <button type="button" class="seg-btn active" data-choreo="story" role="radio" aria-checked="true" title="Explicación guiada en 5 pasos">
                  Historia
                </button>
                <button type="button" class="seg-btn" data-choreo="bloom" role="radio" aria-checked="false" title="Floración cinética + polen">
                  Floración
                </button>
                <button type="button" class="seg-btn" data-choreo="curtain" role="radio" aria-checked="false" title="Compara Foto real ↔ Arte ASCII arrastrando ↔">
                  Cortina
                </button>
                <button type="button" class="seg-btn" data-choreo="pulse" role="radio" aria-checked="false" title="Pulso bioluminiscente por las nervaduras">
                  Pulso
                </button>
              </div>

              <span class="float-divider" aria-hidden="true"></span>

              <div class="view-mode-tabs" role="group" aria-label="Modo de visualización">
                <button type="button" class="mode-tab${state.viewMode === 'combined' ? ' active' : ''}" data-view-mode="combined" id="tab-mode-combined" aria-pressed="${state.viewMode === 'combined'}" aria-label="Sobel + Color" title="Sobel + Color: bordes direccionales y relleno de luz a 24 bits">
                  <span class="view-glyph" aria-hidden="true">@</span><span class="view-label">Color</span>
                </button>
                <button type="button" class="mode-tab${state.viewMode === 'edges' ? ' active' : ''}" data-view-mode="edges" id="tab-mode-edges" aria-pressed="${state.viewMode === 'edges'}" aria-label="Trazos (/ | \\ -)" title="Trazos: solo los bordes (/ | \\ -)">
                  <span class="view-glyph" aria-hidden="true">/</span><span class="view-label">Trazos</span>
                </button>
                <button type="button" class="mode-tab${state.viewMode === 'vectors' ? ' active' : ''}" data-view-mode="vectors" id="tab-mode-vectors" aria-pressed="${state.viewMode === 'vectors'}" aria-label="Flechas ∇I" title="Flechas: dirección del gradiente ∇I (→ ↗ ↑)">
                  <span class="view-glyph" aria-hidden="true">↗</span><span class="view-label">Flechas</span>
                </button>
                <button type="button" class="mode-tab${state.viewMode === 'magnitude' ? ' active' : ''}" data-view-mode="magnitude" id="tab-mode-magnitude" aria-pressed="${state.viewMode === 'magnitude'}" aria-label="Magnitud |G|" title="Magnitud |G|: fuerza del borde">
                  <span class="view-glyph" aria-hidden="true">|G|</span><span class="view-label">Magnitud</span>
                </button>
              </div>

              <span class="float-divider" aria-hidden="true"></span>

              <div class="stage-tools" role="group" aria-label="Herramientas del escenario">
                <button type="button" class="tool-btn tool-camera" id="btn-toggle-camera" aria-pressed="false" aria-label="Cámara en vivo" title="Cámara en vivo: tú en arte ASCII con cv2.Sobel">
                  ${ICONS.camera}
                </button>
                <button type="button" class="tool-btn" id="btn-trigger-shockwave" aria-label="Onda: lanzar onda de choque vectorial" title="Lanzar onda de choque vectorial">
                  ${ICONS.wave}
                </button>
                <button type="button" class="tool-btn" id="btn-toggle-neon" aria-pressed="true" aria-label="Brillo neón" title="Brillo neón en los caracteres (N)">
                  ${ICONS.neon}
                </button>
                <button type="button" class="tool-btn" id="btn-toggle-selectable" aria-pressed="false" aria-label="Seleccionar texto" title="Ver el arte como texto seleccionable">
                  ${ICONS.text}
                </button>
                <button type="button" class="tool-btn" id="btn-toggle-immersive" aria-pressed="false" aria-label="Pantalla completa" title="Modo inmersivo a pantalla completa (F)">
                  <span class="icon-enter">${ICONS.expand}</span><span class="icon-exit">${ICONS.collapse}</span>
                </button>
              </div>
            </div>

            <div class="ascii-canvas-frame" id="ascii-canvas-frame">
              <canvas
                class="ascii-canvas"
                id="ascii-canvas"
                role="img"
                aria-label="Arte ASCII direccional vivo de la flor Ave del Paraíso generado con cv2.Sobel"
              ></canvas>
              <canvas class="ascii-glow" id="ascii-glow" aria-hidden="true"></canvas>
              <div class="live-badge" id="live-camera-badge" hidden>
                <span class="live-dot" aria-hidden="true"></span>
                <span class="live-label">En vivo</span>
                <button type="button" class="live-btn" id="btn-camera-switch" hidden aria-label="Cambiar de cámara" title="Cambiar de cámara">
                  ${ICONS.switchCamera}
                </button>
                <button type="button" class="live-btn" id="btn-camera-stop" aria-label="Apagar la cámara" title="Apagar la cámara y volver a la flor">
                  ${ICONS.close}
                </button>
              </div>
            </div>
            <div class="sr-only" id="ascii-sr-summary" aria-live="polite"></div>
            <pre class="ascii-pre-selectable" id="ascii-pre" hidden></pre>

            <!-- SUBTÍTULO DEL PASO (como en un video) -->
            <div class="story-caption" id="story-explainer-banner" aria-live="polite">
              <div class="story-caption-head">
                <span class="story-badge" id="story-banner-badge">PASO 1 DE 5</span>
                <strong class="story-title" id="story-banner-title">${STORY_ACTS[0].title}</strong>
              </div>
              <p class="story-subtitle" id="story-banner-subtitle">${STORY_ACTS[0].subtitle}</p>
            </div>

            <!-- Floating X-Ray Magnifier Lens on Hover/Touch -->
            <div class="xray-lens-card" id="xray-lens-card" hidden>
              <div class="xray-lens-header">
                <span>Lupa Rayos X cv2.Sobel</span>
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
                  <div class="xray-angle-line" id="xray-angle-text">Ángulo: 45°</div>
                  <div class="xray-plain-explain" id="xray-plain-explain">
                    Borde diagonal detectado
                  </div>
                </div>
              </div>
            </div>

            <div class="coach-mark" id="coach-mark" hidden>
              <div class="coach-row"><span class="coach-ico">1.</span> <span>Pasa el cursor <em>(o toca)</em> la flor: lupa Rayos X + viento</span></div>
              <div class="coach-row"><span class="coach-ico">2.</span> <span>Clic en un pétalo = onda vectorial</span></div>
              <div class="coach-row"><span class="coach-ico">3.</span> <span>Arrastra la línea de tiempo para recorrer los 5 pasos</span></div>
              <div class="coach-row coach-row-keys"><span class="coach-ico">4.</span> <span>Tecla F = pantalla completa · Espacio = pausa</span></div>
              <button type="button" class="btn btn-sm" id="btn-coach-dismiss">Entendido</button>
            </div>

            <div class="reference-pip" id="reference-pip" title="Haz clic para ampliar/reducir la foto original">
              <div class="reference-pip-header">
                <span id="pip-title">Foto Original</span>
                <span id="pip-toggle-label">+/-</span>
              </div>
              <canvas id="pip-canvas" aria-label="Miniatura de la imagen de referencia original"></canvas>
            </div>
          </div>

          <!-- REPRODUCTOR: play/pausa, línea de tiempo con 5 capítulos arrastrable y datos de cv2.Sobel -->
          <div class="story-player" id="story-player">
            <button
              type="button"
              class="player-btn player-play"
              id="btn-story-autoplay"
              aria-label="Pausar avance automático"
              aria-pressed="true"
              title="Reproducir / pausar la historia (Espacio)"
            >
              <span class="icon-pause">${ICONS.pause}</span><span class="icon-play">${ICONS.play}</span>
            </button>
            <button type="button" class="player-btn" id="btn-story-prev" aria-label="Paso anterior" title="Paso anterior (←)">
              ${ICONS.prev}
            </button>

            <div
              class="story-timeline"
              id="story-timeline"
              role="slider"
              tabindex="0"
              aria-label="Línea de tiempo de la historia en 5 pasos"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow="0"
              aria-valuetext="Paso 1 de 5: ${STORY_ACTS[0].chapter}"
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

            <button type="button" class="player-btn" id="btn-story-next" aria-label="Paso siguiente" title="Paso siguiente (→)">
              ${ICONS.next}
            </button>

            <div class="player-stats" id="sobel-hud-bar">
              <span class="hud-pill" id="pyodide-runtime-pill" hidden>WASM <strong id="stat-pyodide-ms">-- ms</strong></span>
              <span class="hud-pill" title="Celdas que cv2.Sobel marcó como borde">Bordes <strong id="stat-edge-ratio">--%</strong></span>
              <span class="hud-pill" title="Celdas con carácter dibujado">Celdas <strong id="stat-active-cells">--</strong></span>
              <span class="hud-pill" title="Columnas × filas de la rejilla ASCII"><strong id="terminal-dim-label">88×53</strong></span>
            </div>
          </div>

          <!-- LOWER VIEWPORT: LIVE PYTHON CODE DOCK ("con código en vivo abajo") -->
          <div class="live-code-dock" id="live-code-dock">
            <div class="code-dock-header">
              <div class="code-dock-title">
                <span class="code-live-indicator"></span>
                <span>ave_del_paraiso_sobel.py — Código en Vivo Sincronizado</span>
              </div>
              <div class="header-actions">
                <button
                  type="button"
                  class="btn btn-sm btn-pyodide"
                  id="btn-run-pyodide"
                  title="Ejecuta el script real con OpenCV (cv2.Sobel) compilado a WebAssembly mediante Pyodide"
                >
                  Ejecutar Python Real
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  id="btn-toggle-code-focus"
                  aria-pressed="false"
                  aria-controls="live-code-lines"
                  title="Alternar entre ver solo la línea activa o las 12 líneas"
                >
                  ▾ Ver 12 líneas
                </button>
                <button type="button" class="btn btn-sm sheet-close" data-close-sheet aria-label="Cerrar panel de código">Cerrar</button>
              </div>
            </div>

            <!-- PLAIN-SPANISH TRANSLATION OF ACTIVE CODE LINE -->
            <div class="code-plain-explainer" id="code-plain-explainer">
              <span class="explainer-icon">Nota:</span>
              <span id="code-plain-explainer-text">
                Haz clic en cualquier línea de código para ver qué hace en español sencillo y resaltar su efecto en la flor.
              </span>
            </div>

            <div class="code-lines-container" id="live-code-lines"></div>

            <div class="cli-command-bar">
              <code class="cli-prompt" id="live-cli-command">$ python3 ave_del_paraiso_sobel.py ${buildCliArgs(state)}</code>
              <button type="button" class="btn btn-sm" id="btn-copy-cli">Copiar CLI</button>
            </div>
          </div>
        </section>

        <!-- RIGHT SIDEBAR: Image Source, Interactive Parameters & Sobel Kernel Matrices -->
        <aside class="controls-sidebar" id="controls-sidebar" aria-label="Ajustes del Pipeline cv2.Sobel">
          <div class="sheet-header">
            <strong>Ajustes cv2.Sobel</strong>
            <button type="button" class="btn btn-sm sheet-close" data-close-sheet aria-label="Cerrar ajustes">Cerrar</button>
          </div>

          <div class="panel-card">
            <div class="panel-heading">
              <h2>Fuente Botánica</h2>
              <span class="panel-tag">Strelitzia</span>
            </div>
            <div class="source-grid">
              <button type="button" class="source-btn active" data-source="photo" id="btn-src-photo">
                Foto Estudio HD
              </button>
              <button type="button" class="source-btn" data-source="procedural" id="btn-src-procedural">
                Flor Cinética 2D
              </button>
              <button type="button" class="source-btn source-btn-camera" data-source="camera" id="btn-src-camera">
                ${ICONS.camera}<span>Cámara en vivo</span>
              </button>
            </div>
            <p class="source-note" id="camera-privacy-note">La cámara se procesa solo en tu navegador: no se graba ni se envía nada.</p>
            <label class="upload-label" for="input-upload-image">
              <span>Subir otra flor / imagen...</span>
              <input type="file" id="input-upload-image" accept="image/*" hidden />
            </label>
            <p class="source-note upload-hint">También puedes arrastrar una imagen a la página o pegarla con Ctrl+V.</p>
          </div>

          <div class="panel-card">
            <div class="panel-heading">
              <h2>Parámetros cv2.Sobel</h2>
              <span class="panel-tag">Tiempo Real</span>
            </div>

            <div class="control-group">
              <div class="control-item">
                <div class="control-label">
                  <label for="slider-cols">Resolución Columnas (<code>WIDTH</code>)</label>
                  <code id="val-cols">${state.cols} cols</code>
                </div>
                <input type="range" id="slider-cols" min="48" max="140" step="2" value="${state.cols}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="slider-threshold">Umbral de Borde (<code>EDGE_THRESH</code>)</label>
                  <code id="val-threshold">${state.edgeThreshold}</code>
                </div>
                <input type="range" id="slider-threshold" min="14" max="150" step="1" value="${state.edgeThreshold}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="select-kernel">Operador Derivativo (<code>ksize</code>)</label>
                </div>
                <select class="select-input" id="select-kernel">
                  ${[
                    ['3', 'cv2.Sobel (ksize=3) — Estándar 3×3'],
                    ['5', 'cv2.Sobel (ksize=5) — Suavizado 5×5 Real'],
                    ['scharr', 'cv2.Sobel (ksize=-1) — Filtro Scharr']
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
                  <label for="slider-saturation">Saturación Botánica HSV</label>
                  <code id="val-saturation">${state.saturationBoost.toFixed(2)}×</code>
                </div>
                <input type="range" id="slider-saturation" min="0.5" max="2.2" step="0.02" value="${state.saturationBoost}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="slider-contrast">Contraste / Brillo</label>
                  <code id="val-contrast">${state.contrastBoost.toFixed(2)}×</code>
                </div>
                <input type="range" id="slider-contrast" min="0.7" max="1.8" step="0.02" value="${state.contrastBoost}" />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="select-ramp">Rampa de Densidad ASCII</label>
                </div>
                <select class="select-input" id="select-ramp">
                  ${Object.entries(CHAR_RAMPS)
                    .map(([k, v]) => `<option value="${k}"${k === state.rampKey ? ' selected' : ''}>${v.name}</option>`)
                    .join('')}
                </select>
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="slider-bg-cutoff">Recorte de fondo (<code>BG_CUTOFF</code>)</label>
                  <code id="val-bg-cutoff">${state.bgCutoff}</code>
                </div>
                <input
                  type="range"
                  id="slider-bg-cutoff"
                  min="0"
                  max="160"
                  step="1"
                  value="${state.bgCutoff}"
                  title="Súbelo para borrar el fondo de la cámara o de tus fotos"
                />
              </div>

              <div class="control-item">
                <div class="control-label">
                  <label for="select-background">Tipo de fondo</label>
                </div>
                <select class="select-input" id="select-background">
                  ${[
                    ['dark', 'Oscuro — se borra lo más oscuro'],
                    ['light', 'Claro (papel, pared blanca) — se borra lo más claro']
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
              <h2>¿Por qué cv2.Sobel?</h2>
              <span class="panel-tag" id="kernel-tag-label">ksize=3</span>
            </div>
            <p style="font-size: 0.76rem; color: var(--text-secondary);">
              Un ASCII común solo mide brillo. <strong>cv2.Sobel</strong> mide hacia dónde apunta cada borde (<code style="color: var(--strelitzia-orange);">Gx</code>, <code style="color: var(--strelitzia-blue);">Gy</code>) para dibujar la silueta exacta:
            </p>
            <div class="compass-legend" style="margin-bottom: 10px;">
              <div class="compass-item">
                <div class="compass-glyph">|</div>
                <div class="compass-angle">Vertical</div>
              </div>
              <div class="compass-item">
                <div class="compass-glyph">/</div>
                <div class="compass-angle">Diagonal 45°</div>
              </div>
              <div class="compass-item">
                <div class="compass-glyph">-</div>
                <div class="compass-angle">Horizontal</div>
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

      <nav class="mobile-tabbar" id="mobile-tabbar" aria-label="Secciones">
        <button type="button" class="mobile-tab active" data-mobile-tab="escena" aria-pressed="true">
          Escena
        </button>
        <button type="button" class="mobile-tab" data-mobile-tab="ajustes" aria-pressed="false">
          Ajustes
        </button>
        <button type="button" class="mobile-tab" data-mobile-tab="codigo" aria-pressed="false">
          Código
        </button>
      </nav>

      <div class="toast-msg" id="toast-msg" role="status" aria-live="polite"></div>
      <div class="drop-overlay" id="drop-overlay" hidden>
        <div class="drop-overlay-card">
          <strong>Suelta la imagen</strong>
          <span>y cv2.Sobel la convierte en arte ASCII</span>
        </div>
      </div>
    </div>
  `;
}
