// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  // Texte français : les apostrophes droites dans le JSX sont voulues.
  {
    rules: {
      'react/no-unescaped-entities': 'off',
      // Les ViewModels chargent leurs données et synchronisent leurs formulaires dans des effets :
      // c'est le contrat voulu de la couche ViewModel (état initial -> chargement asynchrone).
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  { ignores: ['dist/*', 'supabase/functions/**', '.expo/*'] },
]);
