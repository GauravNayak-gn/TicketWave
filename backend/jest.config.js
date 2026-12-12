/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/support/load-env.ts'],
  globalSetup: '<rootDir>/tests/support/global-setup.ts',
  clearMocks: true,
  testTimeout: 20000,
  // Tests hit a real database; keep suites sequential so they never race each other.
  maxWorkers: 1,
};
