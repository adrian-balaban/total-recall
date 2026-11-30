// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Adrian Balaban
import { defineConfig, configDefaults } from 'vitest/config';

// Dedicated config for the architecture-kata fitness functions
// (src/__tests__/architecture/k1-*.test.ts … k11-*.test.ts since 2026-11-30;
// see backlog-and-plans/PLAN-ARCHITECTURE-KATAS.md). They also run in the default
// suite; this config runs them on their own via `npm run test:architecture-checks`
// and .github/workflows/architecture-checks.yml.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    pool: 'forks',
    maxWorkers: 1,
    include: ['src/__tests__/architecture/k[0-9]*.test.ts'],
    exclude: [...configDefaults.exclude, '**/.stryker-tmp/**'],
    // The kata tests exist; a pattern that matches nothing is a broken config,
    // so it must fail instead of passing silently.
    passWithNoTests: false,
  },
});
