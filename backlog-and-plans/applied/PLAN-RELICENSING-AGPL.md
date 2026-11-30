# Plan: relicensing total-recall from MIT to AGPLv3 (commercial license possibly later)

Date: 2026-11-30 · Source: the Claude Docs document "Plan: relicențiere total-recall MIT → AGPLv3 + licență comercială" (2026-11-28), reviewed and checked against the repo and the GNU license list.

> Not legal advice. This plan is general information.

## Context and decision

total-recall moves from MIT to **AGPL-3.0-or-later**. No commercial license for now. Rights to all of the code are kept through a CLA, so a commercial license can be added later.

- Repo: [adrian-balaban/total-recall](https://github.com/adrian-balaban/total-recall), an MCP stdio server in TypeScript (Node.js 18+), with hooks, for Claude Code and Gemini/Antigravity.
- Today: MIT, version 1.10.0, a single human author.
- Why AGPLv3: a memory system is easy to turn into a hosted service. GPLv3 does not require publishing the source when there is no distribution; AGPLv3 does.
- Why a CLA even though no licenses are sold now: by staying the sole holder of the rights to all of the code, you can add a commercial license (dual licensing) at any time later. Without a CLA from the start, contributors' code would block that. A DCO (`Signed-off-by`) would be enough for AGPL alone, but it does not grant relicensing rights.
- What does not change: everything already published (≤ 1.10.0 and every MIT commit) stays MIT forever.
- Decided on 2026-11-30: no commercial license now (no Phase 4, no `COMMERCIAL.md`, no "commercial license available" notes); the CLA stays.

## Phase 1 – Checks before the change

Nothing changes in the repo until all of these are ticked.

- [x] **npm dependencies.** Checked from `plugins/total-recall/node_modules/.package-lock.json` (494 packages, 169 production). All are compatible with AGPLv3:
  - mostly MIT, plus ISC, BSD-2/3-Clause, Apache-2.0, 0BSD (`tslib`), MIT OR Apache (`sqlite-vec`), dual MIT/WTFPL/CC0;
  - **LGPL-3.0-or-later**: `@img/sharp-libvips-linux-x64` (production, a native library pulled in by `@huggingface/transformers` through `sharp`). Compatible; mention it in README/NOTICE;
  - dev only: MPL-2.0 (`lightningcss`), CC-BY-4.0 (`caniuse-lite`, data), BlueOak-1.0.0 (`minimatch`). Not distributed;
  - `better-sqlite3`: MIT.
  - [x] macOS/Windows variants checked on 2026-11-30 with `npm view`: `@img/sharp-libvips-darwin-arm64`, `-darwin-x64`, `-win32-x64`, `-win32-ia32` are all LGPL-3.0-or-later. `license-checker --production --summary` run locally: nothing outside the allow-list (the only AGPL entry is the package itself).
- [x] **Hugging Face models** (checked on 2026-11-30 via the Hub API; downloaded by the user, not shipped in the repo, so not under the AGPL). Listed in the README with their licenses:
  - `Xenova/paraphrase-multilingual-MiniLM-L12-v2` (default);
  - `Xenova/all-MiniLM-L6-v2` (English-only option).
  - `Xenova/paraphrase-multilingual-MiniLM-L12-v2` declares no license on the Hub. Its upstream, `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`, is apache-2.0 (model card). `Xenova/all-MiniLM-L6-v2` is apache-2.0 (Hub metadata).
- [x] **Outside contributions** (`git shortlog -sne HEAD`):

  | Identity | Commits | Period |
  |---|---|---|
  | `adrian.n.balaban@gmail.ro` | 275 | 2026-06-19 → 2026-09-13 |
  | `adrian.n.balaban@gmail.com` | 164 | 2026-10-27 → 2026-11-28 |
  | `50263077+adrian-balaban@users.noreply.github.com` | 71 | 2026-06-22 → 2026-11-28 (commits made in the GitHub web UI) |
  | `dependabot[bot]` | 5 | 2026-11-11 → 2026-11-28 |

  The 3 identities belong to the same person (Adrian Balaban). The dependabot commits are version bumps with no authored code, so they are negligible.
  - [x] Confirm that `gmail.ro` is yours (it is not Google's usual domain; it looks like an old misconfiguration). Confirmed by the maintainer on 2026-11-30.
  - [ ] Optional: a `.mailmap` that merges the 3 identities in `git shortlog`.

## Phase 2 – Changes in the repo

All changes go into a single PR, so the switch has one clear point in history.

> **Status 2026-12-01: APPLIED.** Phases 1, 2 and 3 are done: PR #94 merged the relicensing, `v1.10.0-mit-final` marks the last MIT commit, 2.0.0 is released on GitHub and npm under AGPL-3.0-or-later, and the release notes carry the licence note. Still open, tracked in `BACKLOG.md`: Phase 2b (the CLA), deferred until before the first external pull request. The GNU recommendations re-read was abandoned by the maintainer (gnu.org unreachable).

| File | Change |
|---|---|
| `LICENSE` | Replace the MIT text with the full AGPLv3 text from [gnu.org](https://www.gnu.org/licenses/agpl-3.0.txt). Keep the name `LICENSE` (GitHub detects it, and `test/pack-guard.mjs` only allows `LICENSE`, not `COPYING`). |
| `plugins/total-recall/LICENSE` | The second copy (identical to the root one today): the same AGPLv3 text. |
| `package.json` (root, the npm package) | `"license": "AGPL-3.0-or-later"` and `"version": "2.0.0"`. |
| `plugins/total-recall/package.json` | `"license": "AGPL-3.0-or-later"` and `"version": "2.0.0"`. |
| `plugins/total-recall/.claude-plugin/plugin.json` | **Has `"license": "MIT"`** (line 11) → `AGPL-3.0-or-later`; `"version": "2.0.0"`. |
| `plugins/total-recall/gemini-extension.json` | No license field; only `"version": "2.0.0"`. |
| `.claude-plugin/marketplace.json` | No license field and no version; nothing to change. |
| `README.md`, `README-ro.md` | MIT appears in the same 3 places in both files: the "License: MIT" badge (line 3); "free and open source (MIT)" / "free și open source (MIT)" (line 13); "License: MIT, free" / "Licență: MIT, free" (line 19). Add a License section: AGPLv3 from 2.0.0, earlier versions stay MIT, the Hugging Face model licenses, LGPL for `sharp-libvips`. |
| `plugins/total-recall/architecture/REVIEW.md` | Line 27 mentions "MIT" in the review table; update it. |
| `.ts` files (all 148 tracked in git: 142 in `src/` including tests, plus the vitest configs and scripts) | All get the header, applied by a script, not by hand: `// SPDX-License-Identifier: AGPL-3.0-or-later` and `// Copyright (C) 2026 Adrian Balaban`. |
| `CONTRIBUTING.md` (new) | Require a signed CLA before any PR. The CLA must explicitly grant you the right to relicense contributions under any license (MIT, GPL, commercial, etc.), not just a right to use them. Apache ICLA or Harmony are good starting points. |
| `.github` | Set up [CLA Assistant](https://github.com/cla-assistant/cla-assistant) to check the CLA signature on every PR. **Exempt `dependabot[bot]`**, or its PRs stay blocked. |
| `.github/workflows` (license check) | No workflow checks licenses today. Add a job that, in `plugins/total-recall`, runs `license-checker --production --onlyAllow "MIT;ISC;BSD-2-Clause;BSD-3-Clause;Apache-2.0;0BSD;LGPL-3.0-or-later"`, so the build fails when a production dependency brings in a license outside that list. Add `license-checker` as a pinned devDependency (no `npx --yes`). Production deps with dual or non-standard license strings (`sqlite-vec`: "MIT OR Apache"; `rc`, `expand-template`, `type-fest`) may need extra allow-list entries or `--excludePackages`; settle the final list on the first run. |

The MCP server stays local (stdio), so the AGPL network clause only matters if someone hosts it as a service. No code changes are needed.

## Phase 2b – CLA follow-up (DEFERRED — to complete later)

**Deferred on 2026-11-30 by the maintainer.** The CLA text (§1) and the CLA Assistant setup (§2) are left to complete later; they do not block merging the relicensing PR or releasing 2.0.0. They must be done before the first external pull request is accepted. Until then, `CONTRIBUTING.md` keeps its placeholder and no outside PR is merged.

### 1. CLA text

- [ ] **Choose the base.** Recommended: Project Harmony Contributor Agreement, which has an explicit relicensing clause. Alternative: Apache ICLA with one added clause that the copyright holder may relicense contributions under any license, including commercial.
- [ ] **Adapt the text.** Keep the base text unchanged, with the exact holder name (Adrian Balaban), date and version. Add one clause: the contributor grants the right to relicense the contribution under any license, not only the right to use it.
- [ ] **Legal review.** A lawyer reads the final text before the first external PR. The plan calls for dual licensing, so this matters. The text is not drafted by the assistant.
- [ ] **Save it in the repo.** Create `CLA.md` at the root, with the text and its version.
- [ ] **Link it from CONTRIBUTING.** Replace the placeholder in `CONTRIBUTING.md` with a link to `CLA.md`.

### 2. CLA Assistant on GitHub

- [ ] **Install the app.** Sign in at cla-assistant.io with the maintainer account and authorize `adrian-balaban/total-recall`.
- [ ] **Point it at the document.** Set the URL of `CLA.md` on `main`. Check on the site which signature storage options exist now (a gist or a separate branch) and pick one. Do not assume the interface.
- [ ] **Exempt bots and the maintainer.** Add `dependabot[bot]` to the allowlist. If Actions opens PRs, add `github-actions[bot]` too. The maintainer's own account can stay exempt so its PRs are not blocked.
- [ ] **Make the check required.** In Settings → Branches for `main`, mark the CLA Assistant check as a required status check.
- [ ] **Test it.** Open a test PR from a second account. Check that it asks for a signature, that it passes after signing, and that Dependabot is not blocked. Close the test PR afterwards.

## Phase 3 – Release and communication

How the release works (`.github/workflows/release.yml`): it starts after the mutation check on `main`. It builds `dist/` and force-pushes it to the `release` branch, which the marketplace installs from. If the `v$VERSION` tag does not exist yet, it **automatically** creates the tag and the GitHub release (`gh release create --generate-notes`) and publishes the npm package (`npm publish --provenance`).

1. ✅ **Tag the last MIT commit**: `v1.10.0-mit-final`, on the `main` commit just before the relicensing PR is merged. Note: `v1.10.0` is not the last MIT commit; there are already 58 commits after it, so the separate tag is needed.
2. ✅ **Merge the relicensing PR** with the bump to 2.0.0 in the 4 files from Phase 2. The workflow creates the `v2.0.0` tag, the GitHub release and the npm publish on its own. No manual tag.
3. ✅ **Release notes** (added 2026-12-01) are generated automatically, so after the run edit the `v2.0.0` release and add: "From this version on, the license is AGPL-3.0-or-later. Earlier versions remain MIT." Same text in the changelog, if there is one.
4. ✅ **Checks after publishing** (2026-12-01: GitHub reports `AGPL-3.0`; the `release` branch has the AGPL `LICENSE` and `plugin.json` 2.0.0 / `AGPL-3.0-or-later`, which is what the `my-claude-plugins` marketplace installs; npm shows 2.0.0 / `AGPL-3.0-or-later`):
   - GitHub detects the license from `LICENSE` (the README badge updates on its own);
   - the `release` branch has the new `LICENSE` (the workflow copies the whole tree, so this should be automatic);
   - the npm package holds only `bin/`, `package.json`, `README` and `LICENSE` (as allowed by `test/pack-guard.mjs`), so npm gets both the new license field and the new text;
   - the marketplaces where the plugin is listed.

## Checked against the GNU license list

Source: [license-list.html#GPLCompatibleLicenses](https://www.gnu.org/licenses/license-list.html#GPLCompatibleLicenses), read on 2026-11-30 (verbatim for about the first 75% of the page; the rest only as a summary).

| License in the dependency tree | GNU verdict | Effect on this plan |
|---|---|---|
| MIT (GNU calls it "Expat") | GPL-compatible. GNU advises against the name "MIT License" because it is ambiguous. | None. In the README you may write "MIT (Expat)" for the old versions. |
| ISC | GPL-compatible (with a note on its old wording). | None. |
| BSD-2-Clause (FreeBSD), BSD-3-Clause (Modified BSD) | GPL-compatible. | None. |
| Apache-2.0 | Compatible with GPLv3 (not with GPLv2). | None: the target is AGPLv3, which works with GPLv3-compatible terms. |
| 0BSD (`tslib`) | GPL-compatible, with a caveat about relying on it if notices are removed. | Keep `tslib`'s notices in the bundle. |
| LGPLv3 (`sharp-libvips`) | Compatible with GPLv3. | Confirmed: mention it in README/NOTICE. |
| MPL-2.0 (`lightningcss`) | Compatible through MPL section 3.3, unless the code is marked "Incompatible With Secondary Licenses"; MPL files stay available under the MPL. | Dev only, not distributed; nothing to do. |
| WTFPL (`expand-template`, dual MIT) | GPL-compatible, though GNU does not recommend it. | None; you can use the MIT side anyway. |
| CC-BY-4.0, CC0, BlueOak-1.0.0 | Not checked verbatim (the summary says CC licenses should not be used for software; BlueOak may not be listed). | Dev only or dual licensed; nothing to do. |
| AGPLv3 + GPLv3 | Not compatible in the strict sense, but section 13 of both licenses allows combining separate modules under each in one project. | Not relevant today: no GPLv3-only dependencies. |

[license-recommendations.html](https://www.gnu.org/licenses/license-recommendations.html) **could not be read**: gnu.org refused or timed out on every attempt. Based on general knowledge, not verified on that page, it says:
- for programs commonly used over a network, consider AGPLv3, which matches this plan's choice;
- use "or any later version", which matches `AGPL-3.0-or-later`;
- GNU's guidance on applying the license recommends a copyright notice plus the license notice at the top of each source file and a copy of the license (traditionally named `COPYING`). The plan uses SPDX headers and `LICENSE`; adding the full notice to each file is optional.

- [x] ~~Re-read license-recommendations.html when gnu.org is reachable~~ Abandoned by the maintainer on 2026-12-01: gnu.org still timed out. The bullets above stay unverified general knowledge; they do not change the plan.

## Risks

| Risk | Effect | What to do |
|---|---|---|
| Someone forks the last MIT version | They can keep using that code in closed products | Nothing to do; the risk is low today. |
| Companies avoid AGPL | Fewer free users and contributors | Accept the risk for now. A commercial license can be added later, because the CLA keeps the rights. |
| A PR without a CLA | You can no longer offer a commercial license for that code later, or change its license (for example back to MIT) | CLA Assistant blocks merging without a signature. |
| An incompatible dependency is added later | License conflict | The license check job in CI (Phase 2) fails the build. |
| Dependabot PRs blocked by the CLA check | Security updates stop landing | Exempt the bot in CLA Assistant. |

## Final checklist

- [x] Phase 1: all checks ticked (including sharp on macOS/Windows, the model licenses, `gmail.ro`)
- [x] Phase 2: the relicensing PR has passed review (PR #94, merged 2026-11-30)
- [x] Phase 2: the license check job runs in CI and passes
- [ ] Phase 2b (deferred, tracked in `BACKLOG.md`, complete later): CLA text in `CLA.md`, linked from `CONTRIBUTING.md`, and CLA Assistant set up as a required check — before the first external PR
- [x] Phase 3: `v1.10.0-mit-final` tag, 2.0.0 release published, release notes edited
- [x] ~~GNU license-recommendations page re-read~~ abandoned by the maintainer (2026-12-01)

## Sources

- [total-recall repo](https://github.com/adrian-balaban/total-recall)
- [AGPLv3 license text](https://www.gnu.org/licenses/agpl-3.0.html)
- [GNU license list: GPL compatibility](https://www.gnu.org/licenses/license-list.html#GPLCompatibleLicenses)
- [GNU license recommendations](https://www.gnu.org/licenses/license-recommendations.html) (not read: abandoned, see above)
