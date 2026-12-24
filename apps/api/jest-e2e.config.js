module.exports = {
  testEnvironment: 'node',
  rootDir: '.',
  roots: ['<rootDir>/test'],
  testRegex: '.*\\.e2e-spec\\.ts$',
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }],
    '^.+\\.js$': '<rootDir>/jest-esm-transform.js',
  },
  transformIgnorePatterns: [
    'node_modules[/\\\\](?!(@nestjs|@standard-schema|file-type|strtok3|token-types|peek-readable|uint8array-extras|load-esm|es-toolkit|iterare|uid|@fastify)[/\\\\])',
  ],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  clearMocks: true,
};
