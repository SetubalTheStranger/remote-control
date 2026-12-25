// ESLint: aponta erros e más práticas. Rode com `npm run lint`.
// Base: configuração oficial da Expo. O eslint-config-prettier desliga as regras de formatação,
// que ficam por conta do Prettier (`npm run format`).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['node_modules/*', '.expo/*', 'dist/*', 'android/*', 'ios/*'],
  },
]);
