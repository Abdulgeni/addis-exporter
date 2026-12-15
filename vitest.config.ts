import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // The first test in a file pays for loading modules (pdf-lib, sharp, Intl data). On a busy Windows machine with
    // antivirus scanning that can pass the 5 s default, so allow a generous limit and fewer parallel workers.
    testTimeout: 30_000,
    hookTimeout: 30_000,
    maxWorkers: 4,
  },
})
