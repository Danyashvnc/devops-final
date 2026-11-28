import js from '@eslint/js';

export default [
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { process: 'readonly', fetch: 'readonly', console: 'readonly' },
    },
    rules: { eqeqeq: 'error', 'prefer-const': 'error' },
  },
];
