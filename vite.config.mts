import {defineConfig} from 'vite';
import {resolve} from 'path';
import react from '@vitejs/plugin-react';
import {execSync} from 'child_process';

let gitSha = '';
let gitTime = '';
try {
  gitSha = execSync('git rev-parse --short HEAD').toString().trim();
  gitTime = execSync('git log -1 --format=%ci').toString().trim();
} catch (e) {
  console.error('Failed to get git info', e);
}

export default defineConfig({
  // depending on your application, base can also be "/"
  base: '',
  define: {
    'import.meta.env.VITE_GIT_SHA': JSON.stringify(gitSha),
    'import.meta.env.VITE_GIT_TIME': JSON.stringify(gitTime),
  },
  plugins: [
    react(),
    {
      name: 'strip-fontsource-woff',
      enforce: 'pre' as const,
      transform(code: string, id: string) {
        const cleanId = id.split('?', 1)[0].replace(/\\/g, '/');
        if (!cleanId.includes('/@fontsource/') || !cleanId.endsWith('.css')) {
          return null;
        }
        const stripped = code.replace(
          /,\s*url\([^)]+\.woff\)\s*format\(['"]woff['"]\)/g,
          '',
        );
        return stripped === code ? null : {code: stripped, map: null};
      },
    },
    {
      name: 'transform-index-plugin',
      transformIndexHtml(html: string) {
        // Remove Google Analytics code if VITE_GOOGLE_ANALYTICS is set to 'false'
        if (process.env.VITE_GOOGLE_ANALYTICS?.trim() === 'false') {
          return html.replace(/<!-- GOOGLE_ANALYTICS_START -->[\s\S]*?<!-- GOOGLE_ANALYTICS_END -->/, '');
        }
      },
    },
  ],
  build: {
    assetsInlineLimit(filePath: string) {
      if (/\.(woff2?|ttf)$/i.test(filePath)) {
        return false;
      }
      return undefined;
    },
  },
  resolve: {
    tsconfigPaths: true,
    alias: [
      {
        // Remove Google Analytics code if VITE_GOOGLE_ANALYTICS is set to 'false'
        // Handles both formats of import statements used in this project
        find: /\.?\.\/util\/analytics/, replacement: process.env.VITE_GOOGLE_ANALYTICS?.trim() === 'false'
          ? resolve(import.meta.dirname, 'src/util/analytics_noop.ts')
          : resolve(import.meta.dirname, 'src/util/analytics.ts')
      },
    ],
  },
  server: {
    // this ensures that the browser opens upon server start
    open: true,
    // this sets a default port to 3000
    port: 3000,
  },
});
