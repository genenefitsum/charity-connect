// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

/**
 * Flat config shared across every workspace.
 *
 * Deliberately non-type-checked (no `projectService`): a single lint pass over the
 * whole monorepo must stay fast and must not depend on each workspace's build graph.
 * Per-workspace type safety is enforced by `npm run typecheck`.
 */
export default tseslint.config(
  {
    // Nothing generated or vendored should ever be linted.
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/out/**',
      '**/.expo/**',
      '**/coverage/**',
      '**/build/**',
      '**/*.config.js',
      '**/next-env.d.ts',
      'apps/api/prisma/migrations/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Config and script files run in Node and may use console freely.
    files: ['**/*.{js,cjs,mjs}', 'scripts/**/*'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  // Keep ESLint out of Prettier's lane.
  prettier,
);
