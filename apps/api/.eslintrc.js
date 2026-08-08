module.exports = {
  extends: ['../../packages/config/eslint'],
  parserOptions: {
    project: './tsconfig.json',
  },
  rules: {
    'import/no-unresolved': ['error', { ignore: ['^hono/'] }],
  },
};