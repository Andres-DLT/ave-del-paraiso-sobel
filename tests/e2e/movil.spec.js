import { expect, test } from '@playwright/test';
import { abrirEstudio, esperarFlorDibujada, pausarHistoria } from './helpers.js';

test('en el teléfono la página no se desborda a lo ancho', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  await expect(page.locator('#mobile-tabbar')).toBeVisible();
  await expect(page.locator('#ascii-canvas')).toBeInViewport();
  sinErrores();
});

test('las pestañas Escena, Ajustes y Código abren y cierran sus paneles', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  const pestañas = page.locator('#mobile-tabbar');
  const area = page.locator('#studio-workspace');

  await pestañas.getByRole('button', { name: 'Ajustes' }).click();
  await expect(area).toHaveAttribute('data-mobile-tab', 'ajustes');
  await expect(page.locator('#slider-cols')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar ajustes' }).click();
  await expect(area).toHaveAttribute('data-mobile-tab', 'escena');

  await pestañas.getByRole('button', { name: 'Código' }).click();
  await expect(area).toHaveAttribute('data-mobile-tab', 'codigo');
  await expect(page.locator('#live-code-lines')).toBeVisible();
  await pestañas.getByRole('button', { name: 'Código' }).click();
  await expect(area).toHaveAttribute('data-mobile-tab', 'escena');
  await esperarFlorDibujada(page);
  sinErrores();
});

test('tocar la flor acopla la lupa Rayos X bajo el lienzo', async ({ page }) => {
  const { sinErrores } = await abrirEstudio(page);
  await pausarHistoria(page);
  const caja = await page.locator('#ascii-canvas').boundingBox();
  await page.touchscreen.tap(caja.x + caja.width * 0.46, caja.y + caja.height * 0.44);
  const lupa = page.locator('#xray-lens-card');
  await expect(lupa).toBeVisible();
  await expect(lupa).toHaveClass(/is-docked/);
  await expect(page.locator('#ascii-viewport-wrapper')).toHaveClass(/is-inspecting/);
  sinErrores();
});
