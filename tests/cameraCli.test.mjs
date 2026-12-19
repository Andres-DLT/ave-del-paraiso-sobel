// Cámara en el script de terminal: --camera con un video generado aquí mismo (la CI no tiene cámara),
// y el recorte de fondo con --bg-cutoff / --background.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'ave-sobel-camara-'));
after(() => rmSync(dir, { recursive: true, force: true }));

const ESC = String.fromCharCode(27);
const stripAnsi = text => text.replace(new RegExp(`${ESC}\\[[0-9;?]*[A-Za-z]`, 'g'), '');

// Video de 12 cuadros: un círculo naranja que se mueve sobre un fondo gris oscuro (como una habitación)
const videoPath = join(dir, 'prueba.avi');
execFileSync(
  'python3',
  [
    '-c',
    `
import sys, cv2, numpy as np
w, h = 320, 240
vw = cv2.VideoWriter(sys.argv[1], cv2.VideoWriter_fourcc(*"MJPG"), 10, (w, h))
for i in range(12):
    f = np.full((h, w, 3), 40, np.uint8)
    cv2.circle(f, (60 + i * 15, 120), 50, (30, 140, 250), -1)
    vw.write(f)
vw.release()
`,
    videoPath
  ],
  { cwd: repoRoot }
);

function runScript(args) {
  return spawnSync('python3', ['ave_del_paraiso_sobel.py', ...args], { cwd: repoRoot, encoding: 'utf-8' });
}

test('--camera con un video y --static dibuja el primer cuadro', () => {
  const out = runScript(['--camera', videoPath, '--static', '--no-code', '--width', '48']);
  assert.equal(out.status, 0, out.stderr);
  const lines = stripAnsi(out.stdout).trimEnd().split('\n');
  assert.equal(lines.length, 18); // 320×240 a 48 columnas: 48 * 240/320 * 0.5 = 18 filas
  assert.match(lines.join('\n'), /[|/\\-]/); // el borde del círculo
});

test('--bg-cutoff borra el fondo gris de la habitación y deja el círculo', () => {
  const args = ['--camera', videoPath, '--static', '--no-code', '--width', '40'];
  const sinRecorte = stripAnsi(runScript(args).stdout);
  const conRecorte = stripAnsi(runScript([...args, '--bg-cutoff', '60']).stdout);
  const puntos = text => (text.match(/\./g) || []).length;
  assert.ok(puntos(sinRecorte) > 200, `${puntos(sinRecorte)} puntos de fondo sin recorte`);
  assert.equal(puntos(conRecorte), 0);
  assert.match(conRecorte, /[|/\\-]/);
});

test('--background light recorta un fondo claro', () => {
  const blanco = join(dir, 'blanco.png');
  execFileSync(
    'python3',
    [
      '-c',
      `
import sys, cv2, numpy as np
f = np.full((240, 320, 3), 235, np.uint8)
cv2.circle(f, (160, 120), 60, (30, 90, 200), -1)
cv2.imwrite(sys.argv[1], f)
`,
      blanco
    ],
    { cwd: repoRoot }
  );
  const args = ['--image', blanco, '--static', '--no-code', '--width', '40'];
  const oscuro = stripAnsi(runScript(args).stdout);
  const claro = stripAnsi(runScript([...args, '--background', 'light', '--bg-cutoff', '40']).stdout);
  const llenas = text => (text.match(/[^\s]/g) || []).length;
  assert.ok(llenas(claro) < llenas(oscuro) / 2, `${llenas(claro)} celdas con fondo claro, ${llenas(oscuro)} sin`);
  assert.match(claro, /[|/\\-]/);
});

test('el modo en vivo dibuja todos los cuadros del video y devuelve el cursor', () => {
  const out = spawnSync(
    'python3',
    [
      '-c',
      `
import sys, ave_del_paraiso_sobel as m
cap, is_device = m.open_video_source(sys.argv[1])
frames = m.run_camera_ascii(cap, is_device, 32, {"bg_cutoff": 60}, show_code=True, fps=200, duration=None)
sys.stderr.write(f"cuadros={frames}")
`,
      videoPath
    ],
    { cwd: repoRoot, encoding: 'utf-8' }
  );
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.stderr, 'cuadros=12');
  // Un ESC[H al limpiar la pantalla y uno por cuadro
  assert.equal(out.stdout.split(`${ESC}[H`).length - 1, 1 + 12);
  assert.ok(out.stdout.includes('EN VIVO'));
  assert.ok(out.stdout.endsWith(`${ESC}[?25h${ESC}[0m\n`));
});

test('--camera con una ruta que no existe explica el problema', () => {
  const out = runScript(['--camera', join(dir, 'no-existe.avi'), '--static']);
  assert.notEqual(out.status, 0);
  assert.match(out.stderr, /No se pudo abrir el video .*Revisa la ruta del archivo/);
});
