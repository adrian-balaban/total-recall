# Contributing to total-recall

Thanks for your interest. total-recall is licensed under **AGPL-3.0-or-later** from version 2.0.0; earlier versions are MIT.

## Contributor License Agreement (required)

Pull requests will be merged only after the author has signed the Contributor License Agreement (CLA). The CLA and its [CLA Assistant](https://github.com/cla-assistant/cla-assistant) check are being set up and will be in place before the first external pull request is accepted; you will sign once per GitHub account.

By signing, you agree that your contribution is distributed under AGPL-3.0-or-later, and you grant the maintainer (Adrian Balaban) the right to **relicense your contribution under any license**, including proprietary and commercial licenses. A right to use the contribution is not enough: the grant must allow relicensing. This is what allows a commercial license to be offered later without asking every contributor.

The CLA text itself: _to be linked here before the first external pull request is accepted._

Dependabot pull requests are exempt from the CLA check, because they only bump versions and carry no authored code.

## Before you open a pull request

- Run the checks in `plugins/total-recall`: `npm run typecheck`, `npm run build`, `npm run test:coverage`, `npm run test:integration`.
- Do not add a dependency whose license is outside the allow-list in the `licenses` job of `.github/workflows/mutation.yml` (MIT, ISC, BSD-2/3-Clause, Apache-2.0, 0BSD, LGPL-3.0-or-later). The CI job fails otherwise.
- New `.ts` files start with the SPDX header used by the rest of the code:

  ```ts
  // SPDX-License-Identifier: AGPL-3.0-or-later
  // Copyright (C) 2026 Adrian Balaban
  ```
