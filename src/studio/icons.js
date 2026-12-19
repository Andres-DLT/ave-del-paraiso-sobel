// Iconos SVG de los botones del estudio.

// Iconos SVG en línea (heredan el color del botón con currentColor)
const svgIcon = (body, { fill = true } = {}) =>
  `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" ${
    fill
      ? 'fill="currentColor"'
      : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
  }>${body}</svg>`;

export const ICONS = {
  play: svgIcon('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>'),
  pause: svgIcon(
    '<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>'
  ),
  prev: svgIcon(
    '<rect x="5" y="5.5" width="2.6" height="13" rx="1"/><path d="M18.5 6.4v11.2a.9.9 0 0 1-1.4.75L9.6 13.1a1.3 1.3 0 0 1 0-2.2l7.5-5.25a.9.9 0 0 1 1.4.75z"/>'
  ),
  next: svgIcon(
    '<rect x="16.4" y="5.5" width="2.6" height="13" rx="1"/><path d="M5.5 6.4v11.2a.9.9 0 0 0 1.4.75l7.5-5.25a1.3 1.3 0 0 0 0-2.2L6.9 5.65a.9.9 0 0 0-1.4.75z"/>'
  ),
  wave: svgIcon(
    '<circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
    { fill: false }
  ),
  neon: svgIcon(
    '<path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/><circle cx="12" cy="12" r="3.6"/>',
    { fill: false }
  ),
  text: svgIcon('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', { fill: false }),
  zoom: svgIcon('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/>', { fill: false }),
  expand: svgIcon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', { fill: false }),
  collapse: svgIcon('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', { fill: false }),
  camera: svgIcon(
    '<path d="M3.5 8.5a2 2 0 0 1 2-2h2.2l1.4-2h5.8l1.4 2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.6"/>',
    { fill: false }
  ),
  switchCamera: svgIcon(
    '<path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    {
      fill: false
    }
  ),
  close: svgIcon('<path d="M6 6l12 12M18 6L6 18"/>', { fill: false })
};
