# Ave del Paraíso — Arte ASCII con `cv2.Sobel` (Estudio Web + Python CLI)

**[Abrir el estudio ASCII](https://andres-dlt.github.io/ave-del-paraiso-sobel/)** · [Ficha en el portafolio](https://andres-dlt.github.io/?lang=es&q=ave-del-paraiso-sobel) · [English guide](README.en.md)

Desliza la cortina entre la fotografía y los caracteres. El filtro Sobel mide cómo cambia el brillo en dos direcciones. Esa información permite orientar los trazos para conservar el contorno de cada pétalo incluso al reducir la imagen.

[Código](#guía-del-código) · [Inicio local](#estudio-web) · [Prueba guiada](#prueba-guiada) · [Estructura del repositorio](#estructura-del-repositorio)

[![La flor Ave del Paraíso dibujada con caracteres ASCII de colores](public/og-image.png)](https://andres-dlt.github.io/ave-del-paraiso-sobel/)

Proyecto que convierte la flor **Ave del Paraíso (_Strelitzia reginae_)** en arte ASCII direccional a todo color utilizando el operador derivativo **`cv2.Sobel`** de OpenCV, mostrando **la animación ASCII arriba y el código Python en vivo abajo**.

**Demo interactiva en GitHub Pages:** [**https://andres-dlt.github.io/ave-del-paraiso-sobel/**](https://andres-dlt.github.io/ave-del-paraiso-sobel/) · _English version:_ [**?lang=en**](https://andres-dlt.github.io/ave-del-paraiso-sobel/?lang=en)

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Andres-DLT/ave-del-paraiso-sobel)

![El estudio web: la flor en arte ASCII con brillo neón, la línea de tiempo de 5 pasos y los parámetros de cv2.Sobel](docs/estudio.png)

---

## Guía del código

El cálculo de bordes se puede comparar en [`ave_del_paraiso_sobel.py`](ave_del_paraiso_sobel.py) y [`src/sobelEngine.js`](src/sobelEngine.js). Usa la misma imagen al cambiar de motor y revisa la orientación de los caracteres antes de exportar con [`src/exporter.js`](src/exporter.js).

### Comprobación práctica

Si el dibujo en terminal difiere del navegador, compara primero una imagen estática con el mismo ancho y umbral. Desactiva la animación y el brillo para aislar el cálculo de bordes. La prueba de paridad requiere las dependencias de Python además de las de Node.

## Prueba guiada

Activa **Cortina** y desliza la separación sobre un pétalo. Compara los trazos inclinados con las zonas uniformes. El gradiente de intensidad es perpendicular al borde, una distinción importante al elegir el carácter. Compara el [script de OpenCV](ave_del_paraiso_sobel.py) y el [estudio web](src/).

```mermaid
flowchart LR
  A["Imagen"] --> B["Intensidad"] --> C["Sobel en X e Y"] --> D["Orientación y magnitud"] --> E["Caracteres en color"]
```

## Cómo funciona el pipeline con `cv2.Sobel`

A diferencia de los generadores ASCII tradicionales que solo mapean brillo, este proyecto combina **geometría de bordes direccionales** y **luminancia cromática**:

1. **Realce Botánico HSV (`cv2.cvtColor`)**: Aumenta la saturación de los sépalos naranjas/dorados, la lengua azul cobalto y la espata verde/carmesí para que destaquen sobre el fondo negro.
2. **Derivadas de Sobel (`cv2.Sobel`)**:
   ```python
   gx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)  # Gradiente horizontal ∂I/∂x
   gy = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)  # Gradiente vertical   ∂I/∂y
   mag = np.hypot(gx, gy) / np.hypot(gx, gy).max() * 255.0
   angle = (np.degrees(np.arctan2(gy, gx)) + 180.0) % 180.0
   ```
3. **Trazos Vectoriales (`|`, `/`, `-`, `\`)**: Si la magnitud del gradiente supera `EDGE_THRESHOLD`, el ángulo $\theta \in [0^\circ, 180^\circ)$ selecciona el carácter ASCII cuya orientación es tangente al contorno del pétalo.
4. **Relleno por Luminancia + ANSI TrueColor (`\033[38;2;R;G;Bm`)**: El interior de los pétalos se sombrea con la rampa `" .:-=+*#%@"` coloreada en 24 bits.

---

## 1. Script de Terminal en Python (`ave_del_paraiso_sobel.py`)

Ejecuta la experiencia completa directamente en tu terminal (incluye la animación de escaneo `cv2.Sobel`, brisa orgánica en tiempo real y el **panel inferior de código en vivo**):

```bash
pip install -r requirements.txt

# Animación de escaneo paso a paso en la terminal (flor arriba + código en vivo abajo)
python3 ave_del_paraiso_sobel.py

# Render estático instantáneo con panel de código abajo
python3 ave_del_paraiso_sobel.py --static --width 88

# Ver únicamente los vectores direccionales de borde cv2.Sobel (/ | \ -) o usar el filtro Scharr (ksize=-1)
python3 ave_del_paraiso_sobel.py --static --mode edges --threshold 45 --ksize scharr

# Personalizar contraste y rampa de densidad ASCII (classic, highContrast, botanical, blocks)
python3 ave_del_paraiso_sobel.py --static --ksize 5 --contrast 1.2 --ramp botanical

# Exportar arte ASCII plano (.txt) o con color ANSI 24-bit (.ans)
python3 ave_del_paraiso_sobel.py --static --save-txt strelitzia.txt --save-ans strelitzia.ans

# Tu cámara en arte ASCII en vivo (Ctrl+C para salir); --bg-cutoff borra el fondo oscuro de la habitación
python3 ave_del_paraiso_sobel.py --camera --bg-cutoff 70

# Otra cámara (1, 2…) o un archivo de video, y una sola foto de la cámara guardada en texto
python3 ave_del_paraiso_sobel.py --camera 1
python3 ave_del_paraiso_sobel.py --camera video.mp4 --duration 10
python3 ave_del_paraiso_sobel.py --camera --static --save-txt yo.txt

# Una imagen sobre fondo claro (papel, pared blanca): recorta lo más claro en lugar de lo más oscuro
python3 ave_del_paraiso_sobel.py --static --image dibujo.png --background light --bg-cutoff 40
```

En macOS, la primera vez que uses `--camera` el sistema pide permiso para que la terminal use la cámara.

---

## Estudio web

La aplicación web reproduce con paridad matemática exacta el pipeline de `cv2.Sobel` (kernels 3×3, 5×5 real de OpenCV y filtro Scharr) a 60 FPS:

- **Cabecera Compacta + Menú `Exportar`**:
  - Controles directos (`Flor Viva`, `9:16`, `EN` / `ES`) y un menú desplegable **`Exportar`** que agrupa la grabación de video vertical 9:16 (`WebM` / `GIF`), una **imagen PNG en alta resolución** (unos 2000 px de ancho, con el comando del script al pie), el **enlace con tus ajustes**, copiado de arte ASCII plano, ANSI 24-bit, script Python personalizado y descarga directa de `ave_del_paraiso_sobel.py`.
- **Enlace con tus ajustes**: la dirección de la página sigue a los controles con los mismos nombres que las opciones del script, por ejemplo [`?width=96&threshold=40&mode=edges`](https://andres-dlt.github.io/ave-del-paraiso-sobel/?width=96&threshold=40&mode=edges). Quien abre el enlace ve la flor con esos parámetros; si recargas, no los pierdes.
- **Español e inglés**: el estudio abre en el idioma del navegador (español si empieza por `es`, si no inglés). El botón `EN` / `ES` de la cabecera cambia de idioma y lo recuerda; también se puede forzar con [`?lang=en`](https://andres-dlt.github.io/ave-del-paraiso-sobel/?lang=en) o `?lang=es`. Los parámetros de `cv2.Sobel`, el comando y el código Python son los mismos en los dos idiomas.
- **Tu propia imagen**: con el botón `Subir otra flor / imagen…`, arrastrándola sobre la página o pegándola con `Ctrl+V` (`Cmd+V` en Mac).
- **Recorte de fondo**: el control `Recorte de fondo` borra el fondo donde no hay bordes, para que la cámara o tus fotos no se llenen de puntos. Con `Tipo de fondo: Claro` recorta lo más claro (papel, pared blanca) en lugar de lo más oscuro. Equivale a `--bg-cutoff` y `--background` en el script.
- **Escenario tipo Reproductor de Video**:
  - **Barra Flotante Translúcida**: Modos (`Historia` | `Floración` | `Cortina` | `Pulso`), vistas (`Color` | `Trazos` | `Flechas` | `Magnitud`) y herramientas (cámara, onda, brillo neón, zoom, modo texto, pantalla completa) en una sola barra de cristal sobre la flor, que se atenúa cuando no mueves el cursor.
  - **Línea de Tiempo con 5 Capítulos**: Botón `Play/Pausa` y una barra que puedes arrastrar o tocar para saltar entre los pasos (**1. Foto real** → **2. Escáner $G_x$ (`|`)** → **3. Escáner $G_y$ (`-`)** → **4. Brújula (`/ | \ -`)** → **5. Floración**). El paso actual aparece como subtítulo bajo la flor.
  - **Zoom 1× · 2× · 3×**: la lupa de la barra acerca la flor dentro del mismo escenario; al mover el cursor (o el dedo) se recorre de cerca, y la lupa Rayos X sigue señalando la celda que ves. Sirve para leer los caracteres con muchas columnas. También con `+` / `−` (`0` vuelve a 1×) y `Ctrl` + rueda o pellizcando el trackpad. Con caracteres pequeños el brillo neón se suaviza para no tapar las letras.
  - **Modo Inmersivo**: La flor a pantalla completa, sin paneles; la barra y el reproductor desaparecen si no mueves el cursor.
  - **Brillo Neón**: Halo luminoso y líneas de barrido sobre los caracteres ASCII (la foto real de la cortina no brilla). Se recuerda entre visitas.
  - **Atajos de Teclado**: `Espacio` reproduce o pausa, `←` / `→` cambian de paso, `F` pantalla completa, `N` brillo neón, `+` / `−` / `0` zoom y `Esc` sale de pantalla completa.
  - **Gestos Separados (Cortina `↔` vs. Onda Vectorial `Onda`)**: Arrastrar el asa central `↔` (con pulso de bienvenida y cursor `ew-resize`) desliza la cortina Foto HD ↔ Arte ASCII sin disparar ondas accidentales; hacer clic o tocar cualquier pétalo lanza una **Onda de Choque Vectorial**.
  - **Lupa Rayos X Dinámica (`Lupa Rayos X cv2.Sobel`)**: Sigue suavemente al cursor cambiando de lado cerca de los bordes para no tapar nunca la flor, y en pantallas táctiles/móviles se acopla debajo del lienzo (en el teléfono ocupa el lugar del subtítulo mientras tocas la flor).
- **Cámara en Vivo (Tú en Arte ASCII)**:
  - **Botón de Cámara** en la barra flotante (o `Cámara en vivo` en el panel `Fuente Botánica`): cada cuadro de tu cámara pasa por `cv2.Sobel` en tiempo real y se abre la `Cortina` para comparar tu imagen real ↔ arte ASCII.
  - **Privada**: todo se procesa en tu navegador; ningún cuadro se graba ni se envía. Solo se pide la cámara, nunca el micrófono.
  - **Insignia `EN VIVO`** sobre la flor para apagarla (`×`) o, en teléfonos con varias cámaras, cambiar entre frontal y trasera. La cámara frontal se ve en espejo, como en una videollamada.
  - Se pausa sola al ocultar la pestaña (la luz de la cámara se apaga) y la exportación `WebM` / `GIF` graba cuadros en vivo.
  - Si el navegador no da permiso o no hay cámara, un aviso lo explica y la foto original vuelve sola.
- **Panel Inferior Plegable (`ave_del_paraiso_sobel.py` en Vivo + Modo Foco 3 Líneas)**:
  - **Vista Compacta sin Scroll**: En pantallas de laptop se activa por defecto el modo foco (mostrando las 3 líneas alrededor de la línea activa) con botón `▾ Ver 12 líneas` / `▴ Solo línea activa` para que la flor y el código se vean siempre al mismo tiempo.
  - **Traductor Línea por Línea (`Nota:`)** y **Python Real en el Navegador (`Ejecutar Python Real`)** mediante Pyodide (`opencv-python` + `numpy` en WebAssembly).
- **Cajón Inferior con Pestañas en Móvil (`Escena` | `Ajustes` | `Código`)**:
  - En móvil y tablet los ajustes de `cv2.Sobel` y el código se abren como un panel inferior deslizable de media altura para ajustar parámetros mientras la flor ASCII sigue visible arriba.
- **Accesibilidad y Primera Visita**: Guía rápida de gestos y atajos en la primera visita, línea de tiempo manejable con teclado (`role="slider"`) y soporte completo para `prefers-reduced-motion`.

### Ejecutar y probar en local

```bash
npm ci
npm run dev
```

Pruebas y revisión de estilo (las mismas que corre GitHub Actions antes de publicar):

```bash
pip install -r requirements.txt -r requirements-dev.txt
npx playwright install chromium   # solo la primera vez
npm test           # Paridad 100% entre el motor JS y OpenCV en Python, y valores por defecto iguales
npm run test:e2e   # Pruebas de la interfaz en Chromium (escritorio y teléfono, con cámara simulada)
npm run lint       # ESLint + Prettier
ruff check . && ruff format --check .
```

`npm run format` aplica Prettier y las correcciones automáticas de ESLint.

---

## Estructura del repositorio

- [`ave_del_paraiso_sobel.py`](ave_del_paraiso_sobel.py) — Script autónomo vectorizado con NumPy y OpenCV (`cv2.Sobel` con `ksize` 3, 5 o `-1`/`scharr`), ANSI TrueColor de 24 bits y panel de código en vivo abajo (copiado automáticamente a `public/` por Vite).
- [`requirements.txt`](requirements.txt) — Dependencias de Python (`opencv-python`, `numpy`); [`requirements-dev.txt`](requirements-dev.txt) añade `ruff` para revisar el estilo.
- [`public/ave-del-paraiso.jpg`](public/ave-del-paraiso.jpg) — Fotografía botánica en alto contraste de _Strelitzia reginae_ sobre fondo negro puro.
- [`public/favicon.svg`](public/favicon.svg), [`public/apple-touch-icon.png`](public/apple-touch-icon.png), [`public/og-image.png`](public/og-image.png) — Ícono de la pestaña, ícono para la pantalla de inicio del teléfono y la imagen que aparece al compartir el enlace.
- [`docs/estudio.png`](docs/estudio.png) — Captura del estudio para este README.
- [`src/sobelEngine.js`](src/sobelEngine.js) — Motor de convolución Gaussiana + `cv2.Sobel` 3×3, 5×5 real y Scharr con `BORDER_REFLECT_101`, buffers reutilizables y paridad exacta con OpenCV.
- [`src/exporter.js`](src/exporter.js) — Grabador y codificador de video WebM (`MediaRecorder`) y GIF animado (`gifenc`) en formato vertical 9:16.
- [`src/pyodideRunner.js`](src/pyodideRunner.js) — Ejecutor opcional de Python real en el navegador (Pyodide + `opencv-python` + `numpy` en WebAssembly).
- [`src/camera.js`](src/camera.js) — Cámara en vivo: abre el flujo con `getUserMedia`, recorta cada cuadro al centro (entre 3:4 y 4:3), lo pone en espejo con la cámara frontal y traduce los errores de permiso a mensajes claros.
- [`src/main.js`](src/main.js) — Punto de entrada del estudio: arma la página y conecta los módulos de `src/studio/`.
- [`src/studio/`](src/studio) — La interfaz del estudio, un módulo por responsabilidad:
  - [`state.js`](src/studio/state.js) — Estado compartido: parámetros de `cv2.Sobel`, modo, historia, cortina y fuente.
  - [`shell.js`](src/studio/shell.js), [`icons.js`](src/studio/icons.js), [`content.js`](src/studio/content.js) — Estructura HTML, iconos y textos de la historia en 5 pasos.
  - [`frame.js`](src/studio/frame.js) — Cálculo de cada cuadro: brisa, viento del cursor y `cv2.Sobel`.
  - [`renderer.js`](src/studio/renderer.js), [`glow.js`](src/studio/glow.js), [`layout.js`](src/studio/layout.js) — Dibujo en el lienzo (pasos, cortina, ondas, polen), brillo neón y medidas del escenario.
  - [`loop.js`](src/studio/loop.js), [`story.js`](src/studio/story.js), [`particles.js`](src/studio/particles.js) — Bucle de animación, historia y línea de tiempo, polen y ondas de choque.
  - [`sources.js`](src/studio/sources.js) — Foto de estudio, flor cinética 2D, imagen subida y cámara en vivo.
  - [`codeDock.js`](src/studio/codeDock.js), [`pythonExport.js`](src/studio/pythonExport.js) — Código Python en vivo, comando de terminal y script independiente con tus parámetros.
  - [`xray.js`](src/studio/xray.js), [`pointer.js`](src/studio/pointer.js) — Lupa Rayos X y gestos sobre el lienzo (cortina ↔, viento, ondas).
  - [`stage.js`](src/studio/stage.js), [`events.js`](src/studio/events.js), [`actions.js`](src/studio/actions.js) — Controles del escenario, conexión de botones y atajos, copiar, exportar (video, GIF y PNG) y Python real.
  - [`shareLink.js`](src/studio/shareLink.js), [`imageDrop.js`](src/studio/imageDrop.js) — Enlace con tus ajustes en la URL, y subir imagen arrastrándola o pegándola.
  - [`preferences.js`](src/studio/preferences.js), [`toast.js`](src/studio/toast.js) — Almacenamiento local, movimiento reducido y avisos.
  - [`zoom.js`](src/studio/zoom.js) — Zoom del escenario: dónde se dibuja la rejilla agrandada según el foco que sigue al cursor.
  - [`i18n.js`](src/studio/i18n.js) — Idioma de la página (español o inglés): cada texto se escribe en los dos idiomas donde se usa, con `L('Pausar', 'Pause')`.
- [`tests/parity.test.mjs`](tests/parity.test.mjs) — Suite de pruebas automatizadas (`node --test`) que valida la paridad bit a bit entre JS y Python OpenCV.
- [`tests/shareLink.test.mjs`](tests/shareLink.test.mjs) — Lectura y escritura del enlace con ajustes: valores fuera de rango, nombres iguales a las opciones del script y otros datos de la dirección.
- [`tests/defaults.test.mjs`](tests/defaults.test.mjs) — Comprueba que el script y la web usan los mismos valores por defecto, que el `argparse` del script entiende el comando de «Copiar CLI» y que el script exportado se ejecuta.
- [`tests/zoom.test.mjs`](tests/zoom.test.mjs) — Niveles de zoom y geometría de la rejilla agrandada (sin huecos en las orillas).
- [`tests/i18n.test.mjs`](tests/i18n.test.mjs) — Cómo se elige el idioma: `?lang=`, la elección guardada y el idioma del navegador.
- [`tests/warp.test.mjs`](tests/warp.test.mjs) — Pruebas del dibujo de la foto HD de la cortina con la misma brisa que el arte ASCII.
- [`tests/camera.test.mjs`](tests/camera.test.mjs) — Pruebas del recorte de la cámara, los mensajes de error y los controles de la cámara en vivo.
- [`tests/cameraCli.test.mjs`](tests/cameraCli.test.mjs) — `--camera` del script con un video generado en la prueba, el modo en vivo y el recorte de fondo (`--bg-cutoff`, `--background`).
- [`tests/e2e/`](tests/e2e) — Pruebas de la interfaz con Playwright en Chromium (escritorio y teléfono): modos, línea de tiempo, parámetros, exportar (GIF, PNG), enlace con ajustes, arrastrar y pegar imagen, portapapeles, cámara simulada, atajos de teclado, zoom y la versión en inglés.

## Licencia

MIT © 2026 Andres De La Torre F. Consulta [LICENSE](LICENSE).
