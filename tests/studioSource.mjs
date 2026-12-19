import { readdirSync, readFileSync } from 'node:fs';

// El estudio web está repartido entre src/main.js y los módulos de src/studio/: estas pruebas
// buscan texto en todo ese código como si fuera un solo archivo.
export function readStudioSource() {
  const studioDir = new URL('../src/studio/', import.meta.url);
  const files = [
    new URL('../src/main.js', import.meta.url),
    ...readdirSync(studioDir)
      .filter(name => name.endsWith('.js'))
      .sort()
      .map(name => new URL(name, studioDir))
  ];
  return files.map(url => readFileSync(url, 'utf-8')).join('\n');
}
