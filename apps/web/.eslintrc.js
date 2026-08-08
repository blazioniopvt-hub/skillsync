module.exports = {
  extends: ['next/core-web-vitals', '../../packages/config/eslint'],
  rules: {
    '@next/next/no-html-link-for-pages': 'off',
    'react/no-unescaped-entities': 'off',
  },
};