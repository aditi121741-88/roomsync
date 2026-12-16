import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const HOSTED_RENDER_API_BASE_URL = 'https://roomsync-api-x24n.onrender.com/api/v1';

function isUnroutableOrLocalApiUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    return (
      host === '0.0.0.0' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]'
    );
  } catch {
    return false;
  }
}

function isZeroBindHostUrl(rawUrl: string): boolean {
  return /^https?:\/\/0\.0\.0\.0(:\d+)?(\/|$)/i.test(rawUrl.trim());
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const rawConfigured = (env.VITE_API_BASE_URL ?? '').trim();
  const isAiStudioRuntime = Boolean(
    process.env.CONTROL_PLANE_PORT ||
      process.env.K_SERVICE ||
      /ais-(dev|pre)-.*\.run\.app/i.test(process.env.APP_URL ?? ''),
  );

  const shouldUseHostedRenderUrl =
    isZeroBindHostUrl(rawConfigured) ||
    (mode === 'production' && (!rawConfigured || isUnroutableOrLocalApiUrl(rawConfigured))) ||
    (isAiStudioRuntime && (!rawConfigured || isUnroutableOrLocalApiUrl(rawConfigured)));

  return {
    define: shouldUseHostedRenderUrl
      ? {
          'import.meta.env.VITE_API_BASE_URL': JSON.stringify(HOSTED_RENDER_API_BASE_URL),
        }
      : undefined,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
