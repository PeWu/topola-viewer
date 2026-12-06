import path from 'node:path';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: [
      {
        find: new RegExp('^[\\s\\S]*?(?:^topola/(.*)$)[\\s\\S]*$'),
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/topola/dist/$1/index.js',
        ),
      },
      {
        find: 'topola',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/topola/dist/index.js',
        ),
      },
      {
        find: 'd3-array',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-array/dist/d3-array.js',
        ),
      },
      {
        find: 'd3-color',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-color/dist/d3-color.js',
        ),
      },
      {
        find: 'd3-ease',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-ease/dist/d3-ease.js',
        ),
      },
      {
        find: 'd3-dispatch',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-dispatch/dist/d3-dispatch.js',
        ),
      },
      {
        find: 'd3-interpolate',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-interpolate/dist/d3-interpolate.js',
        ),
      },
      {
        find: 'd3-hierarchy',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-hierarchy/dist/d3-hierarchy.js',
        ),
      },
      {
        find: 'd3-selection',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-selection/dist/d3-selection.js',
        ),
      },
      {
        find: 'd3-timer',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-timer/dist/d3-timer.js',
        ),
      },
      {
        find: 'd3-transition',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-transition/dist/d3-transition.js',
        ),
      },
      {
        find: 'd3-drag',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-drag/dist/d3-drag.js',
        ),
      },
      {
        find: 'd3-zoom',
        replacement: path.resolve(
          import.meta.dirname,
          'node_modules/d3-zoom/dist/d3-zoom.js',
        ),
      },
    ],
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
