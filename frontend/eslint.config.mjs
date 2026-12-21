import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Architecture guard: import a feature only through its public index.
    //   ✅ import { LoginForm } from '@/features/auth'
    //   ❌ import { PinPad } from '@/features/auth/components/pin-pad'
    files: ['src/app/**', 'src/components/**', 'src/lib/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['@/features/*/*'], message: 'Import from the feature index, e.g. @/features/auth' }] },
      ],
    },
  },
  {
    // Shared UI and lib must not depend on features (keeps dependencies one-way).
    files: ['src/components/**', 'src/lib/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['@/features/*'], message: 'components/ and lib/ must not import features' }] }],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'public/ocr/**']),
]);

export default eslintConfig;
