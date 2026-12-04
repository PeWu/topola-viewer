import path from 'node:path';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'd3-array': path.resolve(
        import.meta.dirname,
        'node_modules/d3-array/dist/d3-array.js',
      ),
      'd3-color': path.resolve(
        import.meta.dirname,
        'node_modules/d3-color/dist/d3-color.js',
      ),
      'd3-ease': path.resolve(
        import.meta.dirname,
        'node_modules/d3-ease/dist/d3-ease.js',
      ),
      'd3-dispatch': path.resolve(
        import.meta.dirname,
        'node_modules/d3-dispatch/dist/d3-dispatch.js',
      ),
      'd3-interpolate': path.resolve(
        import.meta.dirname,
        'node_modules/d3-interpolate/dist/d3-interpolate.js',
      ),
      'd3-hierarchy': path.resolve(
        import.meta.dirname,
        'node_modules/d3-hierarchy/dist/d3-hierarchy.js',
      ),
      'd3-selection': path.resolve(
        import.meta.dirname,
        'node_modules/d3-selection/dist/d3-selection.js',
      ),
      'd3-timer': path.resolve(
        import.meta.dirname,
        'node_modules/d3-timer/dist/d3-timer.js',
      ),
      'd3-transition': path.resolve(
        import.meta.dirname,
        'node_modules/d3-transition/dist/d3-transition.js',
      ),
      'd3-drag': path.resolve(
        import.meta.dirname,
        'node_modules/d3-drag/dist/d3-drag.js',
      ),
      'd3-zoom': path.resolve(
        import.meta.dirname,
        'node_modules/d3-zoom/dist/d3-zoom.js',
      ),
    },
  },
  test: {
    environment: 'node',
    globals: true,
    include: [
      'src/**/__tests__/**/*.[jt]s?(x)',
      'src/**/?(*.)+(spec|test).[jt]s?(x)',
    ],
  },
});
