import { expect } from '@playwright/test';

/**
 * Abre el estudio y vigila la consola: cualquier error de la página hace fallar la prueba
 * al llamar a `sinErrores()`.
 *
 * - `guiaVista` (por defecto true): marca la guía de primera visita como ya vista para que no
 *   tape los botones del escenario.
 * - `movimientoReducido`: emula prefers-reduced-motion, así la historia no arranca sola.
 * - `ruta`: la dirección que se abre, p. ej. './?width=96' para un enlace con ajustes.
 */
export async function abrirEstudio(page, { guiaVista = true, movimientoReducido = false, ruta = './' } = {}) {
  const errores = [];
  page.on('pageerror', err => errores.push(`pageerror: ${err.message}`));
  page.on('console', msg => {
    if (msg.type() === 'error') errores.push(`console.error: ${msg.text()}`);
  });

  if (guiaVista) {
    await page.addInitScript(() => {
      try {
        window.localStorage.setItem('ave-sobel-onboarding-v2', '1');
      } catch {
        /* sin almacenamiento */
      }
    });
  }
  if (movimientoReducido) await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto(ruta);
  await expect(page.locator('#terminal-dim-label')).toHaveText(/^\d+×\d+$/);
  await esperarFlorDibujada(page);

  return {
    sinErrores: () => expect(errores, errores.join('\n')).toEqual([])
  };
}

/** Cuenta los píxeles con tinta del lienzo ASCII (los caracteres de la flor). */
export function contarPixelesDibujados(page) {
  return page.evaluate(() => {
    const canvas = document.getElementById('ascii-canvas');
    if (!canvas || !canvas.width || !canvas.height) return 0;
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    let painted = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) painted++;
    return painted;
  });
}

export async function esperarFlorDibujada(page) {
  await expect.poll(() => contarPixelesDibujados(page), { timeout: 10_000 }).toBeGreaterThan(5_000);
}

/** Texto accesible de la línea de tiempo, p. ej. "Paso 2 de 5: Escáner Gx". */
export function pasoActual(page) {
  return page.locator('#story-timeline');
}

/** Pausa el avance automático de la historia para que los pasos no cambien solos. */
export async function pausarHistoria(page) {
  const play = page.locator('#btn-story-autoplay');
  if ((await play.getAttribute('aria-pressed')) === 'true') await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'false');
}

export function comandoCli(page) {
  return page.locator('#live-cli-command');
}

/** Mueve un control deslizante y dispara el evento `input` como lo haría el usuario. */
export async function moverDeslizador(page, selector, valor) {
  await page.locator(selector).fill(String(valor));
}
