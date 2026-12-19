// Acciones del menú y del panel de código: copiar, exportar video/GIF y ejecutar Python real.
import { exportAsciiPng, exportVerticalGif, exportVerticalWebm } from '../exporter.js';
import { computeSobelGridWithPyodide, isPyodideReady } from '../pyodideRunner.js';
import { getSampledReferenceCanvas } from '../sobelEngine.js';
import { flashCodeStages } from './codeDock.js';
import { computeFrameForPhase, updateStatsAndHud } from './frame.js';
import { drawAsciiGridToCanvas, drawReferencePhotoHD, renderSelectablePre } from './renderer.js';
import { buildCliArgs } from './pythonExport.js';
import { pullCameraFrame } from './sources.js';
import { state } from './state.js';
import { L } from './i18n.js';
import { showToast } from './toast.js';

export async function handleRunPyodide() {
  if (state.pyodideBusy || !state.sourceCanvas) return;
  const btn = document.getElementById('btn-run-pyodide');
  state.pyodideBusy = true;
  if (btn) {
    btn.disabled = true;
    btn.textContent = isPyodideReady()
      ? L('Ejecutando cv2.Sobel...', 'Running cv2.Sobel...')
      : L('Cargando Pyodide + OpenCV...', 'Loading Pyodide + OpenCV...');
  }

  try {
    const pyGrid = await computeSobelGridWithPyodide(
      state.sourceCanvas,
      {
        cols: state.cols,
        edgeThreshold: state.edgeThreshold,
        kernelKey: state.kernelKey,
        saturationBoost: state.saturationBoost,
        contrastBoost: state.contrastBoost,
        rampKey: state.rampKey,
        viewMode: state.viewMode,
        bgCutoff: state.bgCutoff,
        background: state.background
      },
      statusMsg => showToast(statusMsg, 0)
    );

    state.gridData = pyGrid;
    state.gridWarp = { breezePhase: null, bloomFactor: 1.0, pointerWind: null };
    state.lastPyodideMs = pyGrid.elapsedMs;
    updateStatsAndHud();

    const pill = document.getElementById('pyodide-runtime-pill');
    const msEl = document.getElementById('stat-pyodide-ms');
    if (pill && msEl) {
      pill.hidden = false;
      msEl.textContent = `${pyGrid.elapsedMs} ms`;
    }

    if (state.renderTarget === 'canvas') {
      drawAsciiGridToCanvas();
    } else {
      renderSelectablePre();
    }
    flashCodeStages(['sobel_x', 'sobel_y', 'mag', 'angle', 'compose']);
    showToast(
      L(
        `Ejecutado en Python real (Pyodide + OpenCV WASM) en ${pyGrid.elapsedMs} ms`,
        `Ran in real Python (Pyodide + OpenCV WASM) in ${pyGrid.elapsedMs} ms`
      ),
      3600
    );
  } catch (err) {
    showToast(`${L('Error en Pyodide', 'Pyodide error')}: ${err.message || err}`, 4000);
  } finally {
    state.pyodideBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = L('Ejecutar Python Real', 'Run Real Python');
    }
  }
}

export async function handleExportMedia(kind) {
  if (state.exportBusy || !state.sourceCanvas) return;
  state.exportBusy = true;
  const btn = document.getElementById('btn-export-menu');
  const origLabel = btn?.innerHTML || '';
  if (btn) btn.disabled = true;

  try {
    const exporterFn = kind === 'webm' ? exportVerticalWebm : exportVerticalGif;
    const label = kind === 'webm' ? 'WebM 9:16' : 'GIF 9:16';
    showToast(
      L(`Generando ${label} con historia en 5 pasos... 0%`, `Rendering ${label} with the 5-step story... 0%`),
      0
    );
    await exporterFn(
      (phase, bloom) => {
        // Con la cámara, cada cuadro exportado toma la imagen más reciente: el video sale en vivo
        if (state.sourceType === 'camera') pullCameraFrame(true);
        const frame = computeFrameForPhase(phase, bloom);
        const gridData = frame?.gridData || null;
        const refCanvas = getSampledReferenceCanvas() || state.sourceCanvas;
        const drawReference = (ctx, x, y, w, h) =>
          drawReferencePhotoHD(ctx, x, y, w, h, gridData, frame?.sampledCanvas, frame?.warp);
        return { gridData, refCanvas, drawReference };
      },
      pct => {
        if (btn) btn.textContent = `${label} ${pct}%`;
        showToast(`${L('Exportando', 'Exporting')} ${label}... ${pct}%`, 0);
      }
    );
    showToast(L(`${label} descargado correctamente`, `${label} downloaded`), 3200);
  } catch (err) {
    showToast(`${L('Error al exportar', 'Export failed')}: ${err.message || err}`, 4000);
  } finally {
    state.exportBusy = false;
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origLabel;
    }
  }
}

// Imagen PNG de la flor tal como está ahora (parámetros, vista y brisa del cuadro actual)
export async function handleExportPng() {
  if (state.exportBusy || !state.gridData) return;
  state.exportBusy = true;
  try {
    const { width, height } = await exportAsciiPng(state.gridData, {
      caption: `$ python3 ave_del_paraiso_sobel.py ${buildCliArgs(state)}`,
      credit: 'andres-dlt.github.io/ave-del-paraiso-sobel',
      filename: `ave-del-paraiso-sobel-${state.viewMode}-${state.cols}.png`
    });
    showToast(L(`Imagen PNG descargada (${width}×${height})`, `PNG image downloaded (${width}×${height})`), 3200);
  } catch (err) {
    showToast(`${L('Error al exportar', 'Export failed')}: ${err.message || err}`, 4000);
  } finally {
    state.exportBusy = false;
  }
}

// Copia texto al portapapeles. Si el navegador no lo permite (página sin https, permiso denegado),
// lo dice en vez de fallar en silencio.
export async function copyText(text, okMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMessage);
  } catch {
    showToast(
      L(
        'El navegador no dejó copiar al portapapeles: prueba de nuevo o revisa los permisos del sitio',
        'The browser did not allow copying to the clipboard: try again or check the site permissions'
      ),
      4200
    );
  }
}
