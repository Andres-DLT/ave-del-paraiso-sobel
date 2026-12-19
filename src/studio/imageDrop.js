// Otra forma de subir una imagen: arrastrarla sobre la página o pegarla con Ctrl+V (Cmd+V).
// Usa el mismo camino que el botón «Subir otra flor / imagen…».
import { loadUploadedImage } from './sources.js';
import { L } from './i18n.js';
import { showToast } from './toast.js';

const carriesFiles = e => Array.from(e.dataTransfer?.types || []).includes('Files');

function firstImageFile(files) {
  return Array.from(files || []).find(file => file.type.startsWith('image/')) || null;
}

export function bindImageDropAndPaste() {
  const overlay = document.getElementById('drop-overlay');
  let dragDepth = 0;
  const setOverlay = visible => {
    if (overlay) overlay.hidden = !visible;
  };

  window.addEventListener('dragenter', e => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    dragDepth++;
    setOverlay(true);
  });
  window.addEventListener('dragover', e => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', e => {
    if (!carriesFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) setOverlay(false);
  });
  window.addEventListener('drop', e => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    setOverlay(false);
    const file = firstImageFile(e.dataTransfer.files);
    if (file) loadUploadedImage(file);
    else
      showToast(
        L('Eso no es una imagen: prueba con un JPG, PNG o WebP', 'That is not an image: try a JPG, PNG or WebP'),
        3600
      );
  });

  window.addEventListener('paste', e => {
    const target = e.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(target.tagName))) {
      return;
    }
    const items = Array.from(e.clipboardData?.items || []);
    const file = items.find(item => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile();
    if (!file) return;
    e.preventDefault();
    loadUploadedImage(file);
  });
}
