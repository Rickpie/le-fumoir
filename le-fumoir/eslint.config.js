import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Les pages chargent leurs données à l'ouverture via useEffect(() => { charger() }, []),
      // où charger() met à jour l'état (chargement, données). C'est le schéma standard sans
      // librairie de cache ; cette règle stricte le signale à tort à chaque page.
      'react-hooks/set-state-in-effect': 'off',
      // Les fichiers de contexte exportent leur Provider et le hook qui va avec : c'est voulu.
      'react-refresh/only-export-components': ['error', { allowExportNames: ['useAuth', 'usePanier', 'useNotifications'] }],
    },
  },
])
