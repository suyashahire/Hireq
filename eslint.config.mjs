import { FlatCompat } from '@eslint/eslintrc';
import { fileURLToPath } from 'node:url';

const compat = new FlatCompat({ baseDirectory: fileURLToPath(new URL('.', import.meta.url)) });

const config = [
  { ignores: ['.next/**', '.venv/**', 'backend/**', 'next-env.d.ts', 'out/**', 'coverage/**'] },
  ...compat.extends('next/core-web-vitals'),
];

export default config;
