// Idioma del estudio: español o inglés. Se decide una vez al cargar la página:
//   1. ?lang=es | ?lang=en en la dirección (y queda guardado),
//   2. lo que eligió la persona con el botón ES / EN,
//   3. el idioma del navegador (español si empieza por «es», si no inglés).
// Cada texto se escribe en los dos idiomas donde se usa: L('Pausar', 'Pause').
export const LANGUAGES = Object.freeze(['es', 'en']);
export const LANGUAGE_STORAGE_KEY = 'ave-sobel-lang-v1';

function readStoredLanguage() {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function storeLanguage(lang) {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    return true;
  } catch {
    // Sin almacenamiento: el idioma vale solo para esta visita
    return false;
  }
}

export function detectLanguage({ search = '', stored = null, browserLanguages = [] } = {}) {
  const fromUrl = new URLSearchParams(search).get('lang');
  if (LANGUAGES.includes(fromUrl)) return fromUrl;
  if (LANGUAGES.includes(stored)) return stored;
  const preferred = browserLanguages.find(Boolean) || 'es';
  return preferred.toLowerCase().startsWith('es') ? 'es' : 'en';
}

function detectPageLanguage() {
  // Fuera del navegador (pruebas con Node) el estudio habla español
  if (typeof window === 'undefined') return 'es';
  const search = window.location.search;
  const lang = detectLanguage({
    search,
    stored: readStoredLanguage(),
    browserLanguages: window.navigator.languages?.length ? window.navigator.languages : [window.navigator.language]
  });
  if (LANGUAGES.includes(new URLSearchParams(search).get('lang'))) storeLanguage(lang);
  return lang;
}

export const LANG = detectPageLanguage();

/** El texto en el idioma de la página. */
export function L(es, en) {
  return LANG === 'en' ? en : es;
}

/**
 * Cambia de idioma: se guarda la elección y se recarga la página en `href`, la dirección con los
 * parámetros de cv2.Sobel, así que la flor vuelve con los mismos ajustes.
 */
export function switchLanguage(lang, href = window.location.href) {
  if (!LANGUAGES.includes(lang) || lang === LANG) return;
  const url = new URL(href);
  // Si el navegador no deja guardar la elección, el idioma viaja en la dirección
  if (storeLanguage(lang)) url.searchParams.delete('lang');
  else url.searchParams.set('lang', lang);
  window.location.replace(url.toString());
}
