// Brillo neón de los caracteres ASCII.
import { state } from './state.js';

// Copia el arte ASCII a una capa reducida que el CSS desenfoca y suma con mezcla "screen":
// así cada carácter brilla sin pagar un shadowBlur por letra. La foto de la cortina no brilla.
// El halo se pinta en un lienzo a 1/4 de resolución con el desenfoque ya aplicado (ctx.filter): así el
// navegador solo lo escala y lo mezcla, en vez de desenfocar con CSS una capa grande en cada cuadro.
// Sin ctx.filter (Safari antiguo) se usa el filtro CSS de respaldo.
const GLOW_SCALE = 0.25;
let glowFilterSupported = null;

export function updateGlowLayer(canvas, splitX, dpr, charW) {
  const glow = document.getElementById('ascii-glow');
  if (!glow) return;
  if (!state.neonGlow || state.renderTarget !== 'canvas') {
    glow.hidden = true;
    return;
  }
  glow.hidden = false;
  const gctx = glow.getContext('2d');
  if (glowFilterSupported === null) {
    glowFilterSupported = typeof gctx.filter === 'string';
    glow.classList.toggle('is-baked', glowFilterSupported);
  }

  const scale = glowFilterSupported ? GLOW_SCALE : 0.5;
  const gw = Math.max(1, Math.round(canvas.width * scale));
  const gh = Math.max(1, Math.round(canvas.height * scale));
  if (glow.width !== gw) glow.width = gw;
  if (glow.height !== gh) glow.height = gh;

  // Con caracteres pequeños (muchas columnas o pantalla chica) el halo se achica y se atenúa para no
  // tapar las letras; desde 5 px de ancho brilla como siempre.
  const small = Math.min(1, Math.max(0, (charW - 3) / 2));
  const blurCss = charW >= 5 ? Math.min(10, charW * 1.2) : Math.max(1.5, charW * 1.2 * (0.7 + 0.3 * small));
  const opacity = charW >= 5 ? '' : (0.6 + 0.4 * small).toFixed(2);
  if (glow.style.opacity !== opacity) glow.style.opacity = opacity;
  if (glowFilterSupported) {
    const blurPx = Math.max(0.6, blurCss * dpr * scale * 0.8);
    gctx.filter = `blur(${blurPx.toFixed(2)}px) brightness(2.5) saturate(1.7)`;
  }
  gctx.globalCompositeOperation = 'copy';
  gctx.drawImage(canvas, 0, 0, gw, gh);
  gctx.globalCompositeOperation = 'source-over';
  if (glowFilterSupported) gctx.filter = 'none';
  // La foto de la cortina no brilla: solo los caracteres
  if (splitX > 0) gctx.clearRect(0, 0, Math.ceil(splitX * dpr * scale), gh);

  if (!glowFilterSupported) {
    const blurValue = `${blurCss.toFixed(1)}px`;
    if (glow.dataset.blur !== blurValue) {
      glow.dataset.blur = blurValue;
      glow.style.setProperty('--glow-blur', blurValue);
    }
  }
}
