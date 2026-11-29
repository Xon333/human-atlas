import {defineConfig} from 'vitest/config';

export default defineConfig({
  test: {
    include: ['scripts/**/*.test.{mjs,ts}'],
    maxWorkers: 2,
    testTimeout: 120_000,
  },
});
