import { defineConfig, devices } from '@playwright/test';

// Pruebas de la interfaz en un navegador real (Chromium) contra la versión compilada del estudio.
// La cámara es simulada: Chromium genera un video de prueba y concede el permiso sin preguntar.
const PORT = 4173;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  timeout: 30_000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    trace: 'off',
    launchOptions: {
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
    }
  },
  projects: [
    {
      name: 'escritorio',
      testMatch: /escritorio\.spec\.js/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        // El estudio habla el idioma del navegador: las pruebas esperan el español salvo donde digan otra cosa
        locale: 'es-ES',
        permissions: ['camera', 'clipboard-read', 'clipboard-write']
      }
    },
    {
      name: 'movil',
      testMatch: /movil\.spec\.js/,
      use: { ...devices['Pixel 7'], locale: 'es-ES' }
    }
  ],
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
});
