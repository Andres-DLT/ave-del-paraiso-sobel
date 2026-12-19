import { expect, test } from '@playwright/test';
import {
  abrirEstudio,
  comandoCli,
  contarPixelesDibujados,
  esperarFlorDibujada,
  moverDeslizador,
  pasoActual,
  pausarHistoria
} from './helpers.js';
import { focusFromPointer, zoomGeometry } from '../../src/studio/zoom.js';

const leerPortapapeles = page => page.evaluate(() => navigator.clipboard.readText());

test('carga el estudio y dibuja la flor sin errores', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await expect(page).toHaveTitle(/Ave del Paraíso/);
  await expect(page.locator('#terminal-dim-label')).toHaveText('88×53');
  await expect(page.locator('#stat-edge-ratio')).toHaveText(/^\d+(\.\d+)?% \(\d+\)$/);
  await expect(page.locator('#live-code-lines .code-line')).toHaveCount(12);
  await expect(page.locator('#kernels-matrix-view .matrix-cell')).toHaveCount(18);
  await expect(page.locator('#pip-title')).toHaveText('Foto Original');
  sinErrores();
});

test('la guía de primera visita aparece una vez y se cierra con Entendido', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { guiaVista: false });
  const guia = page.locator('#coach-mark');
  await expect(guia).toBeVisible();
  await page.getByRole('button', { name: 'Entendido' }).click();
  await expect(guia).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('ave-sobel-onboarding-v2'))).toBe('1');

  await page.reload();
  await esperarFlorDibujada(page);
  await expect(guia).toBeHidden();
  sinErrores();
});

test('los modos de animación cambian el subtítulo y el escenario', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const badge = page.locator('#story-banner-badge');
  const modos = page.getByRole('radiogroup', { name: 'Modo de animación' });

  await modos.getByRole('radio', { name: 'Floración' }).click();
  await expect(modos.getByRole('radio', { name: 'Floración' })).toHaveAttribute('aria-checked', 'true');
  await expect(badge).toHaveText('MODO FLORACIÓN');

  await modos.getByRole('radio', { name: 'Cortina' }).click();
  await expect(badge).toHaveText('MODO CORTINA');
  await expect(page.locator('#ascii-viewport-wrapper')).toHaveClass(/curtain-mode/);
  await expect(page.locator('#toast-msg')).toContainText('Arrastra el asa amarilla');

  await modos.getByRole('radio', { name: 'Pulso' }).click();
  await expect(badge).toHaveText('MODO PULSO');
  await expect(page.locator('#ascii-viewport-wrapper')).not.toHaveClass(/curtain-mode/);

  await modos.getByRole('radio', { name: 'Historia' }).click();
  await expect(badge).toHaveText('PASO 1 DE 5');
  await expect(pasoActual(page)).toHaveAttribute('aria-valuetext', /^Paso 1 de 5/);
  sinErrores();
});

test('la línea de tiempo se recorre con botones, teclado y clic en los capítulos', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await pausarHistoria(page);
  const linea = pasoActual(page);

  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(linea).toHaveAttribute('aria-valuetext', 'Paso 2 de 5: Escáner Gx');
  await expect(page.locator('#story-banner-badge')).toHaveText('PASO 2 DE 5');

  await page.locator('body').press('ArrowRight');
  await expect(linea).toHaveAttribute('aria-valuetext', 'Paso 3 de 5: Escáner Gy');

  await page.getByRole('button', { name: 'Paso anterior' }).click();
  await page.getByRole('button', { name: 'Paso anterior' }).click();
  await expect(linea).toHaveAttribute('aria-valuetext', 'Paso 1 de 5: Foto real');

  await linea.focus();
  await linea.press('End');
  await expect(linea).toHaveAttribute('aria-valuetext', 'Paso 5 de 5: Floración');
  await linea.press('Home');
  await expect(linea).toHaveAttribute('aria-valuetext', /^Paso 1 de 5/);

  await page.locator('#chapter-label-4').click();
  await expect(linea).toHaveAttribute('aria-valuetext', 'Paso 4 de 5: Brújula');
  await expect(page.locator('#chapter-label-4')).toHaveClass(/active/);
  sinErrores();
});

test('la historia avanza sola al reproducir', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await expect(page.locator('#btn-story-autoplay')).toHaveAttribute('aria-pressed', 'true');
  await expect(pasoActual(page)).toHaveAttribute('aria-valuetext', /^Paso 2 de 5/, { timeout: 8_000 });
  sinErrores();
});

test('las vistas Color, Trazos, Flechas y Magnitud cambian el código y el comando', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const vistas = page.getByRole('group', { name: 'Modo de visualización' });
  const codigo = page.locator('#live-code-lines');

  for (const [nombre, modo] of [
    ['Trazos (/ | \\ -)', 'edges'],
    ['Flechas ∇I', 'vectors'],
    ['Magnitud |G|', 'magnitude']
  ]) {
    const boton = vistas.getByRole('button', { name: nombre });
    await boton.click();
    await expect(boton).toHaveAttribute('aria-pressed', 'true');
    await expect(codigo).toContainText(`modo=${modo}`);
    await expect(comandoCli(page)).toContainText(`--mode ${modo}`);
    expect(await contarPixelesDibujados(page)).toBeGreaterThan(1_000);
  }

  await vistas.getByRole('button', { name: 'Sobel + Color' }).click();
  await expect(codigo).toContainText('modo=combined');
  await expect(comandoCli(page)).not.toContainText('--mode');
  sinErrores();
});

test('los parámetros de cv2.Sobel actualizan la rejilla, el código y el comando', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const cli = comandoCli(page);

  await moverDeslizador(page, '#slider-cols', 120);
  await expect(page.locator('#val-cols')).toHaveText('120 cols');
  await expect(page.locator('#terminal-dim-label')).toHaveText(/^120×\d+$/);
  await expect(cli).toContainText('--width 120');
  await expect(page.locator('#live-code-lines')).toContainText('resize(img, (120,');

  await moverDeslizador(page, '#slider-threshold', 80);
  await expect(page.locator('#val-threshold')).toHaveText('80');
  await expect(cli).toContainText('--threshold 80');

  await page.locator('#select-kernel').selectOption('5');
  await expect(page.locator('#kernel-tag-label')).toHaveText('ksize=5 (5×5)');
  await expect(page.locator('#kernels-matrix-view .matrix-cell')).toHaveCount(50);
  await expect(cli).toContainText('--ksize 5');

  await page.locator('#select-kernel').selectOption('scharr');
  await expect(page.locator('#kernel-tag-label')).toHaveText('ksize=-1 (3×3)');
  await expect(cli).toContainText('--ksize -1');

  await moverDeslizador(page, '#slider-saturation', 1.5);
  await expect(page.locator('#val-saturation')).toHaveText('1.50×');
  await expect(cli).toContainText('--saturation 1.5');

  await moverDeslizador(page, '#slider-contrast', 1.3);
  await expect(page.locator('#val-contrast')).toHaveText('1.30×');
  await expect(cli).toContainText('--contrast 1.3');

  await page.locator('#select-ramp').selectOption('blocks');
  await expect(cli).toContainText('--ramp blocks');
  await expect(page.locator('#live-code-lines')).toContainText('░▒▓█');
  sinErrores();
});

test('clic en una línea de código lleva al paso que explica', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const foco = page.locator('#btn-toggle-code-focus');
  // En una laptop arranca en modo foco (3 líneas): pedimos ver las 12
  if ((await foco.getAttribute('aria-pressed')) === 'false') await foco.click();
  await expect(page.locator('#live-code-lines')).not.toHaveClass(/is-focus/);

  await page.locator('[data-stage="sobel_y"]').click();
  await expect(pasoActual(page)).toHaveAttribute('aria-valuetext', 'Paso 3 de 5: Escáner Gy');
  await expect(page.locator('#code-plain-explainer-text')).toContainText('Línea 07');

  await page.locator('[data-stage="mag"]').click();
  await expect(page.getByRole('button', { name: 'Magnitud |G|' })).toHaveAttribute('aria-pressed', 'true');
  sinErrores();
});

test('el menú Exportar se abre, se recorre con el teclado y se cierra con Escape', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const boton = page.locator('#btn-export-menu');
  const menu = page.getByRole('menu');

  await boton.click();
  await expect(menu).toBeVisible();
  await expect(boton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: /Exportar GIF/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(boton).toBeFocused();

  await boton.click();
  await page.locator('#ascii-canvas').click({ position: { x: 5, y: 5 } });
  await expect(menu).toBeHidden();
  await expect(page.locator('#btn-download-py')).toHaveAttribute('href', './ave_del_paraiso_sobel.py');
  sinErrores();
});

test('copia al portapapeles el arte ASCII, el ANSI, el script Python y el comando', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const menu = page.locator('#btn-export-menu');

  await menu.click();
  await page.getByRole('menuitem', { name: 'Arte ASCII (texto plano)' }).click();
  await expect(page.locator('#toast-msg')).toContainText('Arte ASCII copiado');
  const texto = await leerPortapapeles(page);
  expect(texto.split('\n')).toHaveLength(53);
  expect(texto).toMatch(/[|/\\-]/);

  await menu.click();
  await page.getByRole('menuitem', { name: /ASCII con color ANSI/ }).click();
  expect(await leerPortapapeles(page)).toContain('\x1b[38;2;');

  await menu.click();
  await page.getByRole('menuitem', { name: /Script Python/ }).click();
  const script = await leerPortapapeles(page);
  expect(script).toContain('WIDTH = 88');
  expect(script).toContain('EDGE_THRESHOLD = 52');
  expect(script).toContain('cv2.Sobel(blurred, cv2.CV_64F, 1, 0, ksize=SOBEL_KSIZE)');

  await page.getByRole('button', { name: 'Copiar CLI' }).click();
  expect(await leerPortapapeles(page)).toMatch(/^python3 ave_del_paraiso_sobel\.py --width 88 --threshold 52/);
  sinErrores();
});

test('si el navegador bloquea el portapapeles, lo avisa en vez de fallar en silencio', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new DOMException('Bloqueado', 'NotAllowedError'));
  });
  const { sinErrores } = await abrirEstudio(page);
  await page.getByRole('button', { name: 'Copiar CLI' }).click();
  await expect(page.locator('#toast-msg')).toContainText('El navegador no dejó copiar');
  sinErrores();
});

test('exporta un GIF animado vertical 9:16', async ({ page }) => {
  test.setTimeout(90_000);
  const { sinErrores } = await abrirEstudio(page);
  await page.locator('#btn-export-menu').click();
  const descarga = page.waitForEvent('download', { timeout: 80_000 });
  await page.getByRole('menuitem', { name: /Exportar GIF/ }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe('ave-del-paraiso-sobel-9x16.gif');
  const ruta = await archivo.path();
  const { readFile } = await import('node:fs/promises');
  const bytes = await readFile(ruta);
  expect(bytes.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  expect(bytes.length).toBeGreaterThan(20_000);
  await expect(page.locator('#toast-msg')).toContainText('GIF 9:16 descargado');
  await expect(page.locator('#btn-export-menu')).toBeEnabled();
  sinErrores();
});

test('el modo texto muestra el arte como texto seleccionable', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const boton = page.getByRole('button', { name: 'Seleccionar texto' });
  await boton.click();
  await expect(boton).toHaveAttribute('aria-pressed', 'true');
  const pre = page.locator('#ascii-pre');
  await expect(pre).toBeVisible();
  await expect(page.locator('#ascii-canvas')).toBeHidden();
  expect((await pre.textContent()).split('\n')).toHaveLength(53);

  await boton.click();
  await expect(pre).toBeHidden();
  await expect(page.locator('#ascii-canvas')).toBeVisible();
  await esperarFlorDibujada(page);
  sinErrores();
});

test('subir una imagen la convierte en arte ASCII', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await page.locator('#input-upload-image').setInputFiles('public/ave-del-paraiso.jpg');
  await expect(page.locator('#toast-msg')).toContainText('Imagen cargada');
  await expect(page.locator('#live-code-lines')).toContainText("'custom_flower.jpg'");
  await expect(page.locator('[data-source].active')).toHaveCount(0);
  await esperarFlorDibujada(page);
  sinErrores();
});

test('la flor cinética 2D se dibuja sin foto y vuelve a la foto real', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await page.getByRole('button', { name: 'Flor Cinética 2D' }).click();
  await expect(page.getByRole('radio', { name: 'Floración' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#live-code-lines')).toContainText('procedural_strelitzia()');
  await esperarFlorDibujada(page);

  await page.getByRole('button', { name: 'Foto Estudio HD' }).click();
  await expect(page.locator('#btn-src-photo')).toHaveClass(/active/);
  await expect(page.locator('#live-code-lines')).toContainText("'public/ave-del-paraiso.jpg'");
  sinErrores();
});

test('la cámara simulada se enciende con la insignia EN VIVO y se apaga', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const insignia = page.locator('#live-camera-badge');

  await page.locator('#btn-toggle-camera').click();
  await expect(insignia).toBeVisible();
  await expect(insignia).toContainText('En vivo');
  await expect(page.locator('#pip-title')).toHaveText('Tu cámara');
  await expect(page.locator('#btn-toggle-camera')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('radio', { name: 'Cortina' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#live-code-lines')).toContainText('VideoCapture');
  await expect(page.locator('body')).toHaveClass(/is-live-camera/);

  await page.getByRole('button', { name: 'Flor Viva' }).click();
  await expect(insignia).toContainText('En pausa');
  await page.getByRole('button', { name: 'Flor en pausa' }).click();
  await expect(insignia).toContainText('En vivo');

  await page.getByRole('button', { name: 'Apagar la cámara' }).first().click();
  await expect(insignia).toBeHidden();
  await expect(page.locator('#pip-title')).toHaveText('Foto Original');
  await expect(page.locator('#btn-src-photo')).toHaveClass(/active/);
  await expect(page.locator('body')).not.toHaveClass(/is-live-camera/);
  sinErrores();
});

test('atajos de teclado: N brillo neón, F pantalla completa, Espacio pausa', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const neon = page.locator('#btn-toggle-neon');
  await expect(neon).toHaveAttribute('aria-pressed', 'true');
  await page.locator('body').press('n');
  await expect(neon).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#ascii-viewport-wrapper')).not.toHaveClass(/neon-on/);
  expect(await page.evaluate(() => localStorage.getItem('ave-sobel-neon-v1'))).toBe('0');

  await page.reload();
  await esperarFlorDibujada(page);
  await expect(neon).toHaveAttribute('aria-pressed', 'false');
  await page.locator('body').press('N');
  await expect(neon).toHaveAttribute('aria-pressed', 'true');

  await page.locator('body').press('f');
  await expect(page.locator('body')).toHaveClass(/is-immersive/);
  await page.locator('body').press('Escape');
  await expect(page.locator('body')).not.toHaveClass(/is-immersive/);

  const play = page.locator('#btn-story-autoplay');
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await page.locator('body').press(' ');
  await expect(play).toHaveAttribute('aria-pressed', 'false');
  sinErrores();
});

test('Flor Viva pausa el movimiento y 9:16 cambia el encuadre', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const flor = page.locator('#btn-toggle-motion');
  await flor.click();
  await expect(flor).toHaveText('Flor en pausa');
  await expect(flor).toHaveAttribute('aria-pressed', 'false');
  await flor.click();
  await expect(flor).toHaveText('Flor Viva');

  const vertical = page.locator('#btn-toggle-framing');
  await vertical.click();
  await expect(vertical).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#studio-workspace')).toHaveClass(/vertical-framing/);
  await vertical.click();
  await expect(page.locator('#studio-workspace')).not.toHaveClass(/vertical-framing/);
  sinErrores();
});

test('la lupa Rayos X sigue al cursor sobre la flor', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await pausarHistoria(page);
  const canvas = page.locator('#ascii-canvas');
  const caja = await canvas.boundingBox();
  await page.mouse.move(caja.x + caja.width * 0.46, caja.y + caja.height * 0.44);
  const lupa = page.locator('#xray-lens-card');
  await expect(lupa).toBeVisible();
  await expect(page.locator('#xray-coord-label')).toHaveText(/^celda \(\d+, \d+\)$/);
  await expect(page.locator('#xray-angle-text')).toHaveText(/^Gx:-?\d+ {2}Gy:-?\d+ {2}θ:-?\d+(?:\.\d+)?°$/);

  await page.mouse.move(caja.x - 40, caja.y - 40);
  await expect(lupa).toBeHidden();
  sinErrores();
});

test('con movimiento reducido la historia no avanza sola', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { movimientoReducido: true });
  await page.waitForTimeout(3_500);
  await expect(pasoActual(page)).toHaveAttribute('aria-valuetext', /^Paso 1 de 5/);
  sinErrores();
});

test('con movimiento reducido todo empieza en pausa y el primer clic reproduce', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { movimientoReducido: true });
  const reproducir = page.locator('#btn-story-autoplay');
  await expect(reproducir).toHaveAttribute('aria-pressed', 'false');
  await expect(reproducir).toHaveAttribute('aria-label', 'Reproducir la historia');
  await expect(page.locator('#btn-toggle-motion')).toHaveText('Flor en pausa');

  await reproducir.click();
  await expect(reproducir).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#btn-toggle-motion')).toHaveText('Flor Viva');
  await expect(pasoActual(page)).toHaveAttribute('aria-valuetext', /^Paso 2 de 5/, { timeout: 8_000 });
  sinErrores();
});

test('pausar la flor también pausa la historia, y al reanudar sigue en el mismo paso', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const reproducir = page.locator('#btn-story-autoplay');
  await expect(reproducir).toHaveAttribute('aria-pressed', 'true');

  await page.locator('#btn-toggle-motion').click();
  await expect(reproducir).toHaveAttribute('aria-pressed', 'false');
  const paso = await pasoActual(page).getAttribute('aria-valuetext');
  await page.waitForTimeout(3_500);
  await expect(pasoActual(page)).toHaveAttribute('aria-valuetext', paso);

  await reproducir.click();
  await expect(reproducir).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#btn-toggle-motion')).toHaveText('Flor Viva');
  await expect(pasoActual(page)).toHaveAttribute('aria-valuetext', paso);
  sinErrores();
});

// --- Compartir: enlace con ajustes, imagen PNG, arrastrar y pegar ----------------------------------

test('un enlace con ajustes abre la flor con esos parámetros', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { ruta: './?width=96&threshold=40&ksize=5&mode=edges' });
  await expect(page.locator('#slider-cols')).toHaveValue('96');
  await expect(page.locator('#val-cols')).toHaveText('96 cols');
  await expect(page.locator('#slider-threshold')).toHaveValue('40');
  await expect(page.locator('#select-kernel')).toHaveValue('5');
  await expect(page.locator('#tab-mode-edges')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tab-mode-combined')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#terminal-dim-label')).toHaveText(/^96×\d+$/);
  await expect(comandoCli(page)).toHaveText(
    '$ python3 ave_del_paraiso_sobel.py --width 96 --threshold 40 --ksize 5 --mode edges'
  );
  sinErrores();
});

test('un enlace con valores raros no rompe nada: se ajustan o se ignoran', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { ruta: './?width=9999&threshold=abc&mode=selfie' });
  await expect(page.locator('#slider-cols')).toHaveValue('140');
  await expect(page.locator('#slider-threshold')).toHaveValue('52');
  await expect(page.locator('#tab-mode-combined')).toHaveAttribute('aria-pressed', 'true');
  sinErrores();
});

test('la dirección sigue a los controles y «Copiar enlace» la copia', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await moverDeslizador(page, '#slider-cols', 120);
  await page.locator('#tab-mode-vectors').click();
  await expect.poll(() => new URL(page.url()).search).toBe('?width=120&mode=vectors');

  await page.locator('#btn-export-menu').click();
  await page.getByRole('menuitem', { name: /Enlace con tus ajustes/ }).click();
  await expect(page.locator('#toast-msg')).toContainText('Enlace copiado');
  expect(await leerPortapapeles(page)).toBe(page.url());

  // De vuelta a los valores por defecto, la dirección queda limpia
  await moverDeslizador(page, '#slider-cols', 88);
  await page.locator('#tab-mode-combined').click();
  await expect.poll(() => new URL(page.url()).search).toBe('');
  sinErrores();
});

test('exporta una imagen PNG en alta resolución', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await page.locator('#btn-export-menu').click();
  const descarga = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: /Imagen PNG/ }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe('ave-del-paraiso-sobel-combined-88.png');

  const ruta = await archivo.path();
  const { readFileSync } = await import('node:fs');
  const png = readFileSync(ruta);
  expect(png.subarray(1, 4).toString('latin1')).toBe('PNG');
  const ancho = png.readUInt32BE(16);
  const alto = png.readUInt32BE(20);
  expect(ancho).toBeGreaterThanOrEqual(1900);
  expect(alto).toBeGreaterThan(ancho);
  await expect(page.locator('#toast-msg')).toContainText(`Imagen PNG descargada (${ancho}×${alto})`);
  sinErrores();
});

// Un archivo como el que llega al arrastrar o pegar: un PNG de 96×64 o un texto
async function crearTransferencia(page, tipo) {
  return page.evaluateHandle(async tipoArchivo => {
    const dt = new DataTransfer();
    if (tipoArchivo === 'imagen') {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ff8a1f';
      ctx.beginPath();
      ctx.arc(48, 32, 24, 0, Math.PI * 2);
      ctx.fill();
      const blob = await new Promise(resolve => c.toBlob(resolve, 'image/png'));
      dt.items.add(new File([blob], 'circulo.png', { type: 'image/png' }));
    } else {
      dt.items.add(new File(['hola'], 'notas.txt', { type: 'text/plain' }));
    }
    return dt;
  }, tipo);
}

test('arrastrar una imagen sobre la página la convierte en arte ASCII', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const aviso = page.locator('#drop-overlay');
  await expect(aviso).toBeHidden();

  const imagen = await crearTransferencia(page, 'imagen');
  await page.dispatchEvent('#ascii-canvas', 'dragenter', { dataTransfer: imagen });
  await expect(aviso).toBeVisible();
  await page.dispatchEvent('#ascii-canvas', 'drop', { dataTransfer: imagen });
  await expect(aviso).toBeHidden();
  await expect(page.locator('#toast-msg')).toContainText('Imagen cargada');
  await expect(page.locator('#btn-src-photo')).not.toHaveClass(/active/);
  await expect(page.locator('#terminal-dim-label')).not.toHaveText('88×53');

  const texto = await crearTransferencia(page, 'texto');
  await page.dispatchEvent('#ascii-canvas', 'dragenter', { dataTransfer: texto });
  await page.dispatchEvent('#ascii-canvas', 'drop', { dataTransfer: texto });
  await expect(page.locator('#toast-msg')).toContainText('Eso no es una imagen');
  sinErrores();
});

test('pegar una imagen con Ctrl+V la convierte en arte ASCII', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const imagen = await crearTransferencia(page, 'imagen');
  await page.evaluate(dt => {
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, imagen);
  await expect(page.locator('#toast-msg')).toContainText('Imagen cargada');
  await expect(page.locator('#terminal-dim-label')).not.toHaveText('88×53');
  sinErrores();
});

test('el favicon y la vista previa al compartir están publicados', async ({ page, request }) => {
  const { sinErrores } = await abrirEstudio(page);
  const icono = await page.locator('link[rel="icon"]').getAttribute('href');
  const iconoIos = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  for (const [ruta, tipo] of [
    [icono, 'image/svg+xml'],
    [iconoIos, 'image/png'],
    ['./og-image.png', 'image/png']
  ]) {
    const respuesta = await request.get(ruta);
    expect(respuesta.status(), ruta).toBe(200);
    expect(respuesta.headers()['content-type'], ruta).toContain(tipo);
  }

  const meta = sel => page.locator(sel).getAttribute('content');
  const imagen = 'https://andres-dlt.github.io/ave-del-paraiso-sobel/og-image.png';
  expect(await meta('meta[property="og:image"]')).toBe(imagen);
  expect(await meta('meta[name="twitter:image"]')).toBe(imagen);
  expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image');
  expect(await meta('meta[property="og:title"]')).toContain('cv2.Sobel');
  sinErrores();
});

// --- Recorte de fondo ------------------------------------------------------------------------------

test('el recorte de fondo borra lo más oscuro y llega al comando y al enlace', async ({ page }) => {
  // Con la flor quieta el número de celdas no cambia con la brisa
  const { sinErrores } = await abrirEstudio(page, { movimientoReducido: true });
  const celdas = async () => Number(await page.locator('#stat-active-cells').textContent());
  const antes = await celdas();

  await moverDeslizador(page, '#slider-bg-cutoff', 120);
  await expect(page.locator('#val-bg-cutoff')).toHaveText('120');
  await expect(comandoCli(page)).toHaveText(
    '$ python3 ave_del_paraiso_sobel.py --width 88 --threshold 52 --bg-cutoff 120'
  );
  await expect.poll(() => new URL(page.url()).search).toBe('?bg-cutoff=120');
  await expect.poll(celdas).toBeLessThan(antes * 0.9);

  await page.locator('#select-background').selectOption('light');
  await expect(comandoCli(page)).toHaveText(
    '$ python3 ave_del_paraiso_sobel.py --width 88 --threshold 52 --bg-cutoff 120 --background light'
  );
  await expect.poll(() => new URL(page.url()).search).toBe('?bg-cutoff=120&background=light');
  sinErrores();
});

test('un enlace con recorte de fondo abre con esos controles', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { ruta: './?bg-cutoff=90&background=light' });
  await expect(page.locator('#slider-bg-cutoff')).toHaveValue('90');
  await expect(page.locator('#val-bg-cutoff')).toHaveText('90');
  await expect(page.locator('#select-background')).toHaveValue('light');
  sinErrores();
});

test.describe('en inglés', () => {
  // Un navegador en inglés sin preferencia guardada
  test.use({ locale: 'en-US' });

  test('un navegador en inglés ve el estudio en inglés', async ({ page }) => {
    const { sinErrores } = await abrirEstudio(page);
    await expect(page).toHaveTitle(/Bird of Paradise/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#pip-title')).toHaveText('Original Photo');
    await expect(page.locator('#btn-language')).toHaveText('ES');
    await expect(page.locator('#story-banner-badge')).toHaveText(/^STEP \d OF 5$/);
    await expect(page.locator('#code-plain-explainer-text')).toContainText(/^Line \d\d/);

    const modos = page.getByRole('radiogroup', { name: 'Animation mode' });
    await modos.getByRole('radio', { name: 'Curtain' }).click();
    await expect(page.locator('#story-banner-badge')).toHaveText('CURTAIN MODE');
    await expect(page.locator('#toast-msg')).toContainText('Drag the yellow handle');
    // El comando de terminal es el mismo en los dos idiomas
    await expect(comandoCli(page)).toHaveText('$ python3 ave_del_paraiso_sobel.py --width 88 --threshold 52');
    sinErrores();
  });

  test('el botón ES vuelve al español, lo recuerda y conserva los ajustes', async ({ page }) => {
    const { sinErrores } = await abrirEstudio(page, { ruta: './?width=96&mode=edges' });
    // Recién movido: la dirección aún no se actualizó, pero el ajuste no se pierde al recargar
    await moverDeslizador(page, '#slider-threshold', 70);
    await page.locator('#btn-language').click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page).toHaveTitle(/Ave del Paraíso/);
    await esperarFlorDibujada(page);
    await expect(page.locator('#pip-title')).toHaveText('Foto Original');
    await expect(page.locator('#btn-language')).toHaveText('EN');
    await expect(page.locator('#slider-cols')).toHaveValue('96');
    await expect(page.locator('#slider-threshold')).toHaveValue('70');
    await expect(page.locator('#tab-mode-edges')).toHaveAttribute('aria-pressed', 'true');
    expect(new URL(page.url()).searchParams.get('lang')).toBeNull();

    await page.reload();
    await esperarFlorDibujada(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    sinErrores();
  });
});

test('?lang=en abre en inglés en un navegador en español y lo recuerda', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { ruta: './?lang=en' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('#pip-title')).toHaveText('Original Photo');

  await page.goto('./');
  await esperarFlorDibujada(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('#btn-language').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await esperarFlorDibujada(page);
  sinErrores();
});

// Celda que la lupa Rayos X muestra al poner el cursor en (fx, fy) del rectángulo visible de la flor
async function celdaBajoElCursor(page, fx, fy) {
  const canvas = page.locator('#ascii-canvas');
  const box = await canvas.boundingBox();
  const d = await canvas.evaluate(c => ({ ...c.dataset }));
  const cols = Number((await page.locator('#terminal-dim-label').textContent()).split('×')[0]);
  const rows = Number((await page.locator('#terminal-dim-label').textContent()).split('×')[1]);
  const [padX, padY, charW, charH] = [d.padX, d.padY, d.charW, d.charH].map(Number);
  await page.mouse.move(box.x + padX + fx * cols * charW, box.y + padY + fy * rows * charH);
  const texto = await page.locator('#xray-coord-label').textContent();
  const [, col, row] = texto.match(/\((\d+), (\d+)\)/).map(Number);
  return { col, row, cols, rows, padX, padY, charW, charH };
}

test('el zoom acerca la flor dentro del mismo lienzo y vuelve igual con 0', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { movimientoReducido: true });
  const canvas = page.locator('#ascii-canvas');
  const zoom = page.locator('#btn-zoom');
  const imagen = () => canvas.evaluate(c => c.toDataURL());
  const tamaño = await canvas.boundingBox();
  const original = await imagen();

  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed', 'true');
  await expect(zoom).toHaveAttribute('aria-label', 'Zoom 2×');
  await expect(zoom.locator('.zoom-level')).toHaveText('2×');
  expect(await canvas.boundingBox()).toEqual(tamaño);
  expect(await imagen()).not.toBe(original);

  // Teclas: + sube hasta 3×, − baja, 0 vuelve a 1× con la misma imagen de antes
  await page.keyboard.press('+');
  await expect(zoom).toHaveAttribute('aria-label', 'Zoom 3×');
  await page.keyboard.press('+');
  await expect(zoom).toHaveAttribute('aria-label', 'Zoom 3×');
  await page.keyboard.press('-');
  await expect(zoom).toHaveAttribute('aria-label', 'Zoom 2×');
  await page.keyboard.press('0');
  await expect(zoom).toHaveAttribute('aria-pressed', 'false');
  await expect(zoom.locator('.zoom-level')).toHaveText('');
  expect(await imagen()).toBe(original);

  // El botón da la vuelta: 1× → 2× → 3× → 1×
  for (const nivel of ['2×', '3×', '1×']) {
    await zoom.click();
    await expect(zoom).toHaveAttribute('aria-label', `Zoom ${nivel}`);
  }
  sinErrores();
});

test('con zoom, el cursor recorre la flor y la lupa señala la celda que se ve', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { movimientoReducido: true });
  const cerca = (a, b) => expect(Math.abs(a - b), `${a} vs ${b}`).toBeLessThanOrEqual(1);

  // Sin zoom: la celda bajo el cursor es la de esa posición de la flor
  const sinZoom = await celdaBajoElCursor(page, 0.9, 0.85);
  cerca(sinZoom.col, Math.floor(0.9 * sinZoom.cols));
  cerca(sinZoom.row, Math.floor(0.85 * sinZoom.rows));

  await page.keyboard.press('+');
  await page.keyboard.press('+');
  for (const [fx, fy] of [
    [0.9, 0.85],
    [0.2, 0.3],
    [0.55, 0.6]
  ]) {
    const c = await celdaBajoElCursor(page, fx, fy);
    const geo = zoomGeometry({ ...c, zoom: 3, focusX: focusFromPointer(fx), focusY: focusFromPointer(fy) });
    const x = c.padX + fx * c.cols * c.charW;
    const y = c.padY + fy * c.rows * c.charH;
    cerca(c.col, Math.floor((x - geo.x) / geo.charW));
    cerca(c.row, Math.floor((y - geo.y) / geo.charH));
  }
  // Con 3× la misma posición de antes cae en otra celda: se ve otra parte de la flor, más de cerca
  const conZoom = await celdaBajoElCursor(page, 0.9, 0.85);
  expect(conZoom.col).toBeGreaterThan(sinZoom.col + 3);
  sinErrores();
});

test('Ctrl + rueda acerca y aleja la flor sin hacer zoom en la página', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page, { movimientoReducido: true });
  const zoom = page.locator('#btn-zoom');
  const box = await page.locator('#ascii-canvas').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -120);
  await expect(zoom).toHaveAttribute('aria-label', 'Zoom 2×');
  await page.mouse.wheel(0, -120);
  await expect(zoom).toHaveAttribute('aria-label', 'Zoom 3×');
  await page.mouse.wheel(0, 120);
  await expect(zoom).toHaveAttribute('aria-label', 'Zoom 2×');
  await page.keyboard.up('Control');
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1);
  sinErrores();
});
