import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { CHAR_RAMPS, DEFAULT_PARAMS, KERNEL_PRESETS } from '../src/sobelEngine.js';
import { buildCliArgs, buildStandalonePythonScript } from '../src/studio/pythonExport.js';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const ESC = String.fromCharCode(27); // inicio de los códigos de color ANSI

function runPython(code, args = []) {
  return execFileSync('python3', ['-c', code, ...args], { cwd: repoRoot, encoding: 'utf-8' });
}

// Analiza una línea de argumentos con el mismo argparse que usa ave_del_paraiso_sobel.py
function parseWithPythonCli(argLine) {
  const out = runPython(
    `
import json, shlex, sys
import ave_del_paraiso_sobel as m
print(json.dumps(vars(m.build_arg_parser().parse_args(shlex.split(sys.argv[1])))))
`,
    [argLine]
  );
  return JSON.parse(out);
}

function assertCliMatches(params) {
  const parsed = parseWithPythonCli(buildCliArgs(params));
  assert.equal(parsed.width, params.cols);
  assert.equal(parsed.threshold, params.edgeThreshold);
  assert.equal(parsed.ksize, KERNEL_PRESETS[params.kernelKey].ksize);
  assert.ok(Math.abs(parsed.saturation - params.saturationBoost) < 1e-9, `saturación ${parsed.saturation}`);
  assert.ok(Math.abs(parsed.contrast - params.contrastBoost) < 1e-9, `contraste ${parsed.contrast}`);
  assert.equal(parsed.ramp, params.rampKey);
  assert.equal(parsed.mode, params.viewMode);
  assert.equal(parsed.bg_cutoff, params.bgCutoff ?? DEFAULT_PARAMS.bgCutoff);
  assert.equal(parsed.background, params.background ?? DEFAULT_PARAMS.background);
}

test('el script de Python y la web usan los mismos valores por defecto', () => {
  const py = JSON.parse(
    runPython(`
import inspect, json
import ave_del_paraiso_sobel as m
args = vars(m.build_arg_parser().parse_args([]))
funcs = {}
for name in ("sobel_ascii_arrays_from_resized", "compute_sobel_ascii_arrays", "compute_sobel_ascii_frame"):
    p = inspect.signature(getattr(m, name)).parameters
    funcs[name] = {k: p[k].default for k in ("edge_threshold", "ksize", "saturation_boost", "contrast_boost", "mode", "bg_cutoff", "background")}
print(json.dumps({"args": args, "funcs": funcs}))
`)
  );

  const expected = {
    edge_threshold: DEFAULT_PARAMS.edgeThreshold,
    ksize: KERNEL_PRESETS[DEFAULT_PARAMS.kernelKey].ksize,
    saturation_boost: DEFAULT_PARAMS.saturationBoost,
    contrast_boost: DEFAULT_PARAMS.contrastBoost,
    mode: DEFAULT_PARAMS.viewMode,
    bg_cutoff: DEFAULT_PARAMS.bgCutoff,
    background: DEFAULT_PARAMS.background
  };
  assert.deepEqual(
    {
      edge_threshold: py.args.threshold,
      ksize: py.args.ksize,
      saturation_boost: py.args.saturation,
      contrast_boost: py.args.contrast,
      mode: py.args.mode,
      bg_cutoff: py.args.bg_cutoff,
      background: py.args.background
    },
    expected
  );
  assert.equal(py.args.ramp, DEFAULT_PARAMS.rampKey);
  for (const [name, defaults] of Object.entries(py.funcs)) {
    assert.deepEqual(defaults, expected, `valores por defecto de ${name}()`);
  }
});

test('con los valores por defecto, el comando del estudio solo lleva --width y --threshold', () => {
  assert.equal(buildCliArgs(DEFAULT_PARAMS), '--width 88 --threshold 52');
});

test('el comando "Copiar CLI" reproduce en Python los parámetros del estudio', () => {
  assertCliMatches(DEFAULT_PARAMS);
  assertCliMatches({
    cols: 120,
    edgeThreshold: 80,
    kernelKey: '5',
    saturationBoost: 1.5,
    contrastBoost: 1.3,
    rampKey: 'blocks',
    viewMode: 'edges'
  });
  assertCliMatches({
    cols: 64,
    edgeThreshold: 14,
    kernelKey: 'scharr',
    saturationBoost: 0.9,
    contrastBoost: 0.72,
    rampKey: 'botanical',
    viewMode: 'vectors'
  });
  assertCliMatches({ ...DEFAULT_PARAMS, bgCutoff: 72, background: 'light' });
  assertCliMatches({ ...DEFAULT_PARAMS, bgCutoff: 0 });
  for (const rampKey of Object.keys(CHAR_RAMPS)) {
    assertCliMatches({ ...DEFAULT_PARAMS, rampKey, viewMode: 'magnitude' });
  }
});

test('el script de Python exportado se ejecuta y dibuja la flor en color ANSI', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ave-sobel-'));
  try {
    const scriptPath = join(dir, 'exportado.py');
    writeFileSync(
      scriptPath,
      buildStandalonePythonScript({ ...DEFAULT_PARAMS, cols: 60, kernelKey: 'scharr', bgCutoff: 40 })
    );
    const out = execFileSync('python3', [scriptPath, 'public/ave-del-paraiso.jpg'], {
      cwd: repoRoot,
      encoding: 'utf-8'
    });
    const lines = out.trimEnd().split('\n');
    assert.ok(lines.length >= 20, `${lines.length} líneas`);
    assert.match(out, new RegExp(`${ESC}\\[38;2;\\d+;\\d+;\\d+m[|/\\\\-]`));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
