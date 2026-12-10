import type { Config } from 'jest';

const config: Config = {
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  testMatch: ['**/tests/**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': '<rootDir>/tests/esbuildTransformer.cjs',
  },
  transformIgnorePatterns: ['/node_modules/'],
  setupFiles: ['<rootDir>/tests/setupEnv.ts'],
};

export default config;
