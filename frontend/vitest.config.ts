import { defineConfig } from 'vitest/config'

// Unit tests for the pure logic in src/**/utils (no DOM, no React). Kept apart from vite.config.ts so the
// dev-server middleware and virtual modules there never load under test.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
