// Textos de la historia en 5 pasos y de los subtítulos de cada modo, en español e inglés.
import { L } from './i18n.js';

export const STORY_ACTS = [
  {
    act: 1,
    chapter: L('Foto real', 'Real photo'),
    shortLabel: L('1. Foto Real', '1. Real Photo'),
    badge: L('PASO 1 DE 5 • LA FLOR REAL', 'STEP 1 OF 5 • THE REAL FLOWER'),
    title: L(
      'Empezamos con la fotografía real del Ave del Paraíso (Strelitzia reginae)',
      'We start with a real photo of the Bird of Paradise (Strelitzia reginae)'
    ),
    subtitle: L(
      'Mira cómo la cortina escanea la foto original: cada pétalo naranja, lengua azul y pico verde se mide píxel a píxel.',
      'Watch the curtain scan the original photo: every orange petal, blue tongue and green beak is measured pixel by pixel.'
    ),
    codeLine: 1
  },
  {
    act: 2,
    chapter: L('Escáner Gx', 'Gx scanner'),
    shortLabel: L('2. Escáner Gx (|)', '2. Gx Scanner (|)'),
    badge: L('PASO 2 DE 5 • DERIVADA HORIZONTAL Gx', 'STEP 2 OF 5 • HORIZONTAL DERIVATIVE Gx'),
    title: L(
      'cv2.Sobel(dx=1, dy=0) detecta cambios de luz de izquierda a derecha → traza "|"',
      'cv2.Sobel(dx=1, dy=0) detects light changes from left to right → draws "|"'
    ),
    subtitle: L(
      'Donde la luz salta horizontalmente (como en el tallo y los pétalos verticales), Sobel dibuja barras verticales "|".',
      'Where the light jumps horizontally (like the stem and the upright petals), Sobel draws vertical bars "|".'
    ),
    codeLine: 5
  },
  {
    act: 3,
    chapter: L('Escáner Gy', 'Gy scanner'),
    shortLabel: L('3. Escáner Gy (-)', '3. Gy Scanner (-)'),
    badge: L('PASO 3 DE 5 • DERIVADA VERTICAL Gy', 'STEP 3 OF 5 • VERTICAL DERIVATIVE Gy'),
    title: L(
      'cv2.Sobel(dx=0, dy=1) detecta cambios de luz de arriba a abajo → traza "-"',
      'cv2.Sobel(dx=0, dy=1) detects light changes from top to bottom → draws "-"'
    ),
    subtitle: L(
      'Donde la luz salta verticalmente (como en el pico horizontal del ave), Sobel dibuja guiones horizontales "-".',
      'Where the light jumps vertically (like the bird’s horizontal beak), Sobel draws horizontal dashes "-".'
    ),
    codeLine: 6
  },
  {
    act: 4,
    chapter: L('Brújula', 'Compass'),
    shortLabel: L('4. Brújula (/ | \\ -)', '4. Compass (/ | \\ -)'),
    badge: L('PASO 4 DE 5 • BRÚJULA DE ÁNGULOS arctan2(Gy, Gx)', 'STEP 4 OF 5 • ANGLE COMPASS arctan2(Gy, Gx)'),
    title: L(
      'Combinamos Gx y Gy para obtener el ángulo exacto θ° de cada pétalo (→ ↗ ↑ ↖)',
      'We combine Gx and Gy to get the exact angle θ° of every petal (→ ↗ ↑ ↖)'
    ),
    subtitle: L(
      'En vez de usar letras al azar, el ángulo del borde elige el carácter que sigue la curva del pétalo: |  /  -  \\.',
      'Instead of random letters, the edge angle picks the character that follows the curve of the petal: |  /  -  \\.'
    ),
    codeLine: 9
  },
  {
    act: 5,
    chapter: L('Floración', 'Bloom'),
    shortLabel: L('5. Floración Viva', '5. Live Bloom'),
    badge: L('PASO 5 DE 5 • ARTE ASCII VIVO + CORTINA RAYOS X', 'STEP 5 OF 5 • LIVE ASCII ART + X-RAY CURTAIN'),
    title: L(
      'Relleno de luz + color botánico 24-bit + floración cinética y polen vivo',
      'Light fill + 24-bit botanical color + kinetic bloom and live pollen'
    ),
    subtitle: L(
      'Toca o mueve el cursor sobre la flor para empujar los pétalos con viento, lanzar ondas de choque o deslizar la cortina.',
      'Tap or move the cursor over the flower to push the petals with wind, launch shockwaves or slide the curtain.'
    ),
    codeLine: 11
  }
];

export const CHOREO_CAPTIONS = {
  bloom: {
    badge: L('MODO FLORACIÓN', 'BLOOM MODE'),
    title: L(
      'La flor abre y cierra sus sépalos mientras suelta polen ASCII',
      'The flower opens and closes its sepals while it releases ASCII pollen'
    ),
    subtitle: L(
      'Mueve el cursor para soplar viento sobre los pétalos; haz clic en uno para lanzar una onda vectorial.',
      'Move the cursor to blow wind over the petals; click one to launch a vector wave.'
    )
  },
  curtain: {
    badge: L('MODO CORTINA', 'CURTAIN MODE'),
    title: L(
      'Izquierda: foto real · Derecha: lo que ve cv2.Sobel. Arrastra el asa ↔',
      'Left: real photo · Right: what cv2.Sobel sees. Drag the handle ↔'
    ),
    subtitle: L(
      'Arrastra el asa amarilla ↔ para comparar; un clic fuera del asa lanza una onda vectorial.',
      'Drag the yellow handle ↔ to compare; a click away from the handle launches a vector wave.'
    )
  },
  pulse: {
    badge: L('MODO PULSO', 'PULSE MODE'),
    title: L(
      'Un pulso de luz recorre solo los bordes detectados por cv2.Sobel',
      'A pulse of light travels only along the edges cv2.Sobel detected'
    ),
    subtitle: L(
      'Los anillos iluminan los contornos (/ | \\ -) para que se vea qué celdas son borde y cuáles relleno.',
      'The rings light up the outlines (/ | \\ -) so you can see which cells are edges and which are fill.'
    )
  }
};
// Con la cámara en vivo los subtítulos hablan de tu imagen en vez de la flor
export const CAMERA_CAPTIONS = {
  'story-1': {
    title: L(
      'Empezamos con tu cámara en vivo: cada cuadro es una foto real',
      'We start with your live camera: every frame is a real photo'
    ),
    subtitle: L(
      'La cortina recorre la imagen de tu cámara y cv2.Sobel la mide píxel a píxel, solo en tu navegador.',
      'The curtain sweeps over your camera image and cv2.Sobel measures it pixel by pixel, only in your browser.'
    )
  },
  'story-2': {
    subtitle: L(
      'Donde la luz salta horizontalmente (el contorno de tu cara, el marco de una puerta), Sobel dibuja barras "|".',
      'Where the light jumps horizontally (the outline of your face, a door frame), Sobel draws bars "|".'
    )
  },
  'story-3': {
    subtitle: L(
      'Donde la luz salta verticalmente (cejas, boca, el borde de una mesa), Sobel dibuja guiones "-".',
      'Where the light jumps vertically (eyebrows, mouth, the edge of a table), Sobel draws dashes "-".'
    )
  },
  'story-4': {
    title: L(
      'Combinamos Gx y Gy para obtener el ángulo exacto θ° de cada borde (→ ↗ ↑ ↖)',
      'We combine Gx and Gy to get the exact angle θ° of every edge (→ ↗ ↑ ↖)'
    ),
    subtitle: L(
      'El ángulo del borde elige el carácter que sigue la curva de tu silueta: |  /  -  \\.',
      'The edge angle picks the character that follows the curve of your outline: |  /  -  \\.'
    )
  },
  'story-5': {
    title: L('Relleno de luz + color 24-bit de tu cámara, en vivo', 'Light fill + 24-bit color from your camera, live'),
    subtitle: L(
      'Muévete frente a la cámara; toca o mueve el cursor para empujar los caracteres con viento o lanzar ondas.',
      'Move in front of the camera; tap or move the cursor to push the characters with wind or launch waves.'
    )
  },
  bloom: {
    title: L('Polen ASCII flotando sobre tu imagen en vivo', 'ASCII pollen floating over your live image'),
    subtitle: L(
      'Mueve el cursor para soplar viento sobre los caracteres; haz clic para lanzar una onda vectorial.',
      'Move the cursor to blow wind over the characters; click to launch a vector wave.'
    )
  },
  curtain: {
    title: L(
      'Izquierda: tu cámara · Derecha: lo que ve cv2.Sobel. Arrastra el asa ↔',
      'Left: your camera · Right: what cv2.Sobel sees. Drag the handle ↔'
    ),
    subtitle: L(
      '¿Mucho fondo de puntos? Sube «Recorte de fondo» en Ajustes para borrar lo que hay detrás de ti.',
      'Too many background dots? Raise “Background cutoff” in Settings to erase what is behind you.'
    )
  }
};
