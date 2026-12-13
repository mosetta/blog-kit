import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: { target: 'es2022', tsconfigRaw: { compilerOptions: { experimentalDecorators: true, jsx: 'react-jsx' } } },
  test: {
    maxWorkers: 2,
    minWorkers: 1,
    // These npm packages ship TypeScript sources, including decorated classes and JSX.
    server: { deps: { inline: [/@mosetta\//] } },
  },
});
