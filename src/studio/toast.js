// Aviso flotante breve en la parte inferior de la pantalla.

let toastTimer = null;
export function showToast(message, durationMs = 2600) {
  const el = document.getElementById('toast-msg');
  if (!el) return;
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  if (durationMs > 0) {
    toastTimer = setTimeout(() => el.classList.remove('visible'), durationMs);
  }
}
