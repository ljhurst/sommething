import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(globalIgnores(['.next/**', 'coverage/**', 'next-env.d.ts']), {
  files: ['**/*.{ts,tsx}'],
  extends: [
    js.configs.recommended,
    react.configs.flat.recommended,
    reactHooks.configs.flat.recommended,
    tseslint.configs.recommended,
    prettier,
  ],
  settings: { react: { version: 'detect' } },
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',
    'react/no-unknown-property': [
      'error',
      {
        ignore: [
          'args',
          'position',
          'rotation',
          'castShadow',
          'receiveShadow',
          'intensity',
          'metalness',
          'roughness',
          'shadow-mapSize-width',
          'shadow-mapSize-height',
        ],
      },
    ],
    'react-hooks/set-state-in-effect': 'off',
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/no-explicit-any': 'warn',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'prefer-const': 'error',
    'no-var': 'error',
  },
});
