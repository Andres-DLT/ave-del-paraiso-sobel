// Textos de la historia en 5 pasos y de los subtítulos de cada modo.

export const STORY_ACTS = [
  {
    act: 1,
    chapter: 'Foto real',
    shortLabel: '1. Foto Real',
    badge: 'PASO 1 DE 5 • LA FLOR REAL',
    title: 'Empezamos con la fotografía real del Ave del Paraíso (Strelitzia reginae)',
    subtitle:
      'Mira cómo la cortina escanea la foto original: cada pétalo naranja, lengua azul y pico verde se mide píxel a píxel.',
    codeLine: 1
  },
  {
    act: 2,
    chapter: 'Escáner Gx',
    shortLabel: '2. Escáner Gx (|)',
    badge: 'PASO 2 DE 5 • DERIVADA HORIZONTAL Gx',
    title: 'cv2.Sobel(dx=1, dy=0) detecta cambios de luz de izquierda a derecha → traza "|"',
    subtitle:
      'Donde la luz salta horizontalmente (como en el tallo y los pétalos verticales), Sobel dibuja barras verticales "|".',
    codeLine: 5
  },
  {
    act: 3,
    chapter: 'Escáner Gy',
    shortLabel: '3. Escáner Gy (-)',
    badge: 'PASO 3 DE 5 • DERIVADA VERTICAL Gy',
    title: 'cv2.Sobel(dx=0, dy=1) detecta cambios de luz de arriba a abajo → traza "-"',
    subtitle:
      'Donde la luz salta verticalmente (como en el pico horizontal del ave), Sobel dibuja guiones horizontales "-".',
    codeLine: 6
  },
  {
    act: 4,
    chapter: 'Brújula',
    shortLabel: '4. Brújula (/ | \\ -)',
    badge: 'PASO 4 DE 5 • BRÚJULA DE ÁNGULOS arctan2(Gy, Gx)',
    title: 'Combinamos Gx y Gy para obtener el ángulo exacto θ° de cada pétalo (→ ↗ ↑ ↖)',
    subtitle:
      'En vez de usar letras al azar, el ángulo del borde elige el carácter que sigue la curva del pétalo: |  /  -  \\.',
    codeLine: 9
  },
  {
    act: 5,
    chapter: 'Floración',
    shortLabel: '5. Floración Viva',
    badge: 'PASO 5 DE 5 • ARTE ASCII VIVO + CORTINA RAYOS X',
    title: 'Relleno de luz + color botánico 24-bit + floración cinética y polen vivo',
    subtitle:
      'Toca o mueve el cursor sobre la flor para empujar los pétalos con viento, lanzar ondas de choque o deslizar la cortina.',
    codeLine: 11
  }
];

export const CHOREO_CAPTIONS = {
  bloom: {
    badge: 'MODO FLORACIÓN',
    title: 'La flor abre y cierra sus sépalos mientras suelta polen ASCII',
    subtitle: 'Mueve el cursor para soplar viento sobre los pétalos; haz clic en uno para lanzar una onda vectorial.'
  },
  curtain: {
    badge: 'MODO CORTINA',
    title: 'Izquierda: foto real · Derecha: lo que ve cv2.Sobel. Arrastra el asa ↔',
    subtitle: 'Arrastra el asa amarilla ↔ para comparar; un clic fuera del asa lanza una onda vectorial.'
  },
  pulse: {
    badge: 'MODO PULSO',
    title: 'Un pulso de luz recorre solo los bordes detectados por cv2.Sobel',
    subtitle: 'Los anillos iluminan los contornos (/ | \\ -) para que se vea qué celdas son borde y cuáles relleno.'
  }
};
// Con la cámara en vivo los subtítulos hablan de tu imagen en vez de la flor
export const CAMERA_CAPTIONS = {
  'story-1': {
    title: 'Empezamos con tu cámara en vivo: cada cuadro es una foto real',
    subtitle: 'La cortina recorre la imagen de tu cámara y cv2.Sobel la mide píxel a píxel, solo en tu navegador.'
  },
  'story-2': {
    subtitle:
      'Donde la luz salta horizontalmente (el contorno de tu cara, el marco de una puerta), Sobel dibuja barras "|".'
  },
  'story-3': {
    subtitle: 'Donde la luz salta verticalmente (cejas, boca, el borde de una mesa), Sobel dibuja guiones "-".'
  },
  'story-4': {
    title: 'Combinamos Gx y Gy para obtener el ángulo exacto θ° de cada borde (→ ↗ ↑ ↖)',
    subtitle: 'El ángulo del borde elige el carácter que sigue la curva de tu silueta: |  /  -  \\.'
  },
  'story-5': {
    title: 'Relleno de luz + color 24-bit de tu cámara, en vivo',
    subtitle:
      'Muévete frente a la cámara; toca o mueve el cursor para empujar los caracteres con viento o lanzar ondas.'
  },
  bloom: {
    title: 'Polen ASCII flotando sobre tu imagen en vivo',
    subtitle: 'Mueve el cursor para soplar viento sobre los caracteres; haz clic para lanzar una onda vectorial.'
  },
  curtain: {
    title: 'Izquierda: tu cámara · Derecha: lo que ve cv2.Sobel. Arrastra el asa ↔',
    subtitle: '¿Mucho fondo de puntos? Sube «Recorte de fondo» en Ajustes para borrar lo que hay detrás de ti.'
  }
};
