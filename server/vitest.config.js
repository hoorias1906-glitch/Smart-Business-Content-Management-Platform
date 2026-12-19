import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary', 'lcov'],
      reportsDirectory: './coverage',
      include: ['app.js', 'config/**/*.js', 'middleware/**/*.js', 'routes/**/*.js', 'utils/**/*.js'],
      exclude: ['config/swagger.js', 'tests/**'],
    },
  },
});
