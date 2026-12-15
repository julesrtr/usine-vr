import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.strict],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    // Code 3D : avec React Three Fiber, on modifie directement les objets Three.js
    // (textures, contrôles, curseur) hors du rendu React, ce qui est voulu et performant.
    files: ['src/scene/**/*.tsx', 'src/xr/**/*.tsx'],
    rules: {
      'react-hooks/immutability': 'off',
    },
  },
  {
    // Dans les tests, `x!` sur un résultat attendu est plus lisible qu'une garde.
    files: ['tests/**/*.ts', 'e2e/**/*.ts'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
)
