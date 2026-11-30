# Plan — Architecture-as-Code checklist follow-ups

**Owner:** maintainer · **Created:** 2026-11-28 · **Baseline:** `main` @ `307c288`
**Inputs:** `plugins/total-recall/architecture/adl/*.adl`, `architecture/GOVERNANCE.md`, `architecture/REVIEW.md` (pass at `69116ef`), checklist `ARCHITECTURE_AS_CODE_CHECKLIST.md`
**Predecessor:** `applied/PLAN-ARCHITECTURE-AS-CODE-COMPLIANCE.md` (WP-0…WP-7). This plan finishes its open WPs and adds the gaps found in the 2026-11-28 re-review.
**Status: APPLIED 2026-12-01** (maintainer decision). P1–P6, P8 and P9 are applied; P7 and P10 are applied except three items moved to `BACKLOG.md`: the measured QUALITY.md refresh (P7 step 4), the decision to make `[TR-Q17]` fail, and the REVIEW.md pass at the new baseline (§4).

## 0. Starting point (2026-11-28)

- No open **Fail**. Every Partial in `REVIEW.md` has a WP or a BACKLOG entry with an expiry.
- 72 tagged assertions across 9 ADL files. `REVIEW.md` §3 still says 66.
- Items already registered and time-boxed: TR-P6/P7 tagging (applied 2026-11-30), WP-5 (measurement refresh), WP-7 (contract churn and version fixtures).
- Several governance rules are policy only, with no machine check: expiry enforcement, stale `it.fails`, the quantum rule, and the known-pass/known-fail fixtures.

## Status (2026-12-01)

| WP | State |
|---|---|
| P1, P2, P3, P8, P9 | Applied (`governance.adl`, `TR-A1`/`TR-A2`, `TR-S16`/`TR-S17`, `TR-D14`; REVIEW.md records them) |
| P4 | Applied 2026-11-30 (`TR-P6`/`TR-P7`, gate lowered to 2 green runs) |
| P5 | Applied 2026-11-30 (`TR-P8`/`TR-P9`, startup budget profile and `scripts/startup-bench.ts`) |
| P6 | Applied 2026-11-30 (`TR-C10`, `TR-C13`, `src/__tests__/fixtures/contracts/v1.0` and `v1.10`, `unwrapOrgIndex` exported) |
| P7 | Applied 2026-11-30 except step 4: `scripts/metrics-snapshot.ts`, `npm run metrics`, the release-notes diff, the test and the manual `metrics.yml` workflow exist. Step 4 (run `metrics.yml`, commit `metrics/<version>.json`, refresh `docs/QUALITY.md`) is in `BACKLOG.md` ("QUALITY.md baseline refresh") |
| P10 | Applied 2026-11-30: fixture pairing, `[TR-Q17]` (advisory) and the commit-trailer check, verified on 2026-12-01 in a throwaway repo (a trailer-less agent commit exits 1, the others 0). Making `[TR-Q17]` fail is in `BACKLOG.md` |

**Rules for every open step** (P5, P6, P7, P10):

- Work from the repo root. `PLUGIN` means `plugins/total-recall`.
- Change only the files the step names. If a check fails, stop and report the output; do not edit other files to make it pass.
- Every new ASSERT gets a test whose name carries its `[TR-…]` ID, with one known-pass and one known-fail case (`adl-coverage.test.ts` and `fixture-pairing.test.ts` enforce this).
- New tests under `PLUGIN/src/__tests__/architecture/` run only in `architecture-checks.yml`; all other tests run in `mutation.yml`.
- Validation set after each WP:
  ```bash
  npm --prefix plugins/total-recall run typecheck
  npm --prefix plugins/total-recall run test:coverage
  npm --prefix plugins/total-recall run test:architecture-checks
  npm --prefix plugins/total-recall run test:integration
  npm test && node test/pack-guard.mjs
  ```
- When a WP is done: tick its boxes, add `— APPLIED <date>` to its heading, update this status table, and update the matching row or line in `PLUGIN/architecture/REVIEW.md` (the "Still pending" sentence of the 2026-11-28 follow-up paragraph). Commit one WP per commit; push only when the maintainer asks.

## 1. Work packages

Ordered by value ÷ effort. **Expiry** is the date after which the item counts as a Fail at the next REVIEW pass (GOVERNANCE §3).

### P1 — Housekeeping (now, ~30 min) — APPLIED

- [x] `REVIEW.md` §3: change "66 tagged assertions" to 72.
- [x] `REVIEW.md` header: move the baseline to the commit where this plan lands.
- [x] Register this plan in `REVIEW.md` §12 and in the Actions column of the affected rows.

### P2 — Make governance self-enforcing (now, ~half day) — checklist §10.10, §10.11 — APPLIED

- [x] **Expiry gate:** add `src/__tests__/architecture/backlog-expiry.test.ts`. It parses the `Expiry:` lines of every DEFERRED entry in `BACKLOG.md`, treats an entry without one as 2027-06-30, and fails when today is past the expiry. Tag the test `[TR-G1]`.
- [x] **Stale `it.fails` gate:** list `it.fails('[TR-…]')` calls (there are none today) and fail if one is older than one release, using `git log -S` on the line. Tag `[TR-G2]`.
- [x] Add a new `governance.adl` with both ASSERTs, and a row for it in the GOVERNANCE §1 register.
- Known-pass case: the current tree passes. Known-fail case: a fixture BACKLOG with a past expiry, and a fixture test file containing `it.fails`.

### P3 — Quanta as checked assertions (now, ~half day) — checklist §5.3, §5.4 — APPLIED

- [x] `system.adl`: turn the quantum comments into a parseable line format, `# quantum <name> = { … }`, the same pattern as the stressor lines checked by `[TR-E1]`.
- [x] `ASSERT(Every actor, service, database and external belongs to exactly one declared quantum) # [TR-A1]`, enforced in `adl-consistency.test.ts`.
- [x] `ASSERT(Static coupling between quanta exists only through TR-S13, TR-S14 and TR-R5) # [TR-A2]`. Concretely: the hook bundles import nothing from the server entry, and session-end is the one exception. Most of this already exists across S13/S14/R5. The new assertion makes the quantum rule itself visible and tagged.

### P4 — Tag the scale targets TR-P6 / TR-P7 — APPLIED 2026-11-30 — checklist §10.3, §12.8

- **Trigger:** ≥ 2 green weekly `benchmark-full` runs on the same runner image (`mutation.yml`, Mon 03:00) (lowered from 3 to 2 on 2026-11-30, maintainer decision). Met on 2026-11-30 (runs of 2026-11-23 and 2026-11-30).
- [x] Recalibrate `scripts/loadtest-budget.json` on the CI runner and drop the "provisional" status.
- [x] Tag the two ASSERTs in `capabilities.adl` as `[TR-P6]` (≥ 1000 writes/s flat to 20k) and `[TR-P7]` (recall p95 < 150 ms). Two architecture tests carry both IDs: `capability-benchmark.test.ts` runs `loadtest.ts` at smoke scale (`LT_N=250`, TF-IDF via `LT_NO_VECTORS=1`) against the budget, with a known-fail on an impossible budget; the promoted K9-01 check in `k9-fitness-first.test.ts` keeps the ADL targets equal to the budget.
- [x] Remove "TR-P6/P7 pending" from GOVERNANCE §2.
- [x] Kata K9-01 (moved here when `applied/PLAN-ARCHITECTURE-KATAS.md` closed on 2026-11-30): in `src/__tests__/architecture/k9-fitness-first.test.ts` rename `[K9-01]` to the new IDs; in `architecture/adl/fitness-first-kata.adl` replace the K9-01 line with `# K9-01 promoted as TR-P6/TR-P7 on <date>`; in `architecture/REVIEW.md` mark K9-01 promoted and set §12 re-audit items 1 and 6 to `Pass`.
- [x] `RELEASE-SMOKE-TEST.md` §10: replace the interim "run locally and record" item with a checkbox against the latest scheduled run.
- **Expiry:** 2027-03-31 (decide after ≥ 12 scheduled runs).

### P5 — Remaining capability budgets (~2 h) — checklist §1.4, §4.8 — APPLIED 2026-11-30

Facts (checked 2026-11-30): the index cap lives in `PLUGIN/src/index-cache.ts` (`loadConfig().indexMaxEntries`, default 300); `PLUGIN/src/__tests__/index-cache.test.ts` already has the test "the default cap is 300 and indexMaxEntries in config.json overrides it" (~line 448). No test measures server start time; `docs/QUALITY.md` shows 99 ms from v1.6.8.

- [x] **Step 1 — ADL.** In `PLUGIN/architecture/adl/capabilities.adl`, after `DEFINE CONST MAX_SESSIONS_PER_MEMORY = 50` add:
  ```
  DEFINE CONST MAX_INDEX_ENTRIES = 300
  DEFINE CONST MAX_STARTUP_MS = 500
  ```
  After the `[TR-P7]` line add:
  ```
  ASSERT(The SessionStart index lists at most MAX_INDEX_ENTRIES memories by default) # [TR-P8]
  ASSERT(The MCP server answers list_tools within MAX_STARTUP_MS of process start) # [TR-P9]
  ```
- [x] **Step 2 — TR-P8 test.** In `index-cache.test.ts`, rename the test at ~line 448 to start with `[TR-P8] ` and keep its body (it is the known-pass: 300 lines from a larger set). Add a known-fail next to it: `[TR-P8] known-fail: a cap of 10 in config.json renders 10, not 300` (the existing override half of that test can move here).
- [x] **Step 3 — TR-P9 measurement.** Startup is measured in the benchmark job, not in unit tests (runner noise). Create `PLUGIN/scripts/startup-bench.ts`: spawn `node dist/server.mjs` with a throwaway `HOME` (`fs.mkdtempSync(os.tmpdir())`), connect with the MCP SDK `StdioClientTransport` the way `src/__tests__/integration/server.integration.test.ts` does, time from spawn to the first `listTools()` reply, repeat 5 times, print the median and write it to `LT_RESULT_JSON` if set. Exit 3 when the median is over `MAX_STARTUP_MS × tolerance`; read both from a new `startup` profile in `scripts/loadtest-budget.json` (`{ "max_startup_ms": 500, "tolerance": 2.0 }`).
- [x] **Step 4 — CI.** In `.github/workflows/mutation.yml`, job `benchmark-smoke`, after the loadtest step add a step `Startup benchmark` that runs `npm run build && npx tsx scripts/startup-bench.ts`.
- [x] **Step 5 — TR-P9 test.** Add `PLUGIN/src/__tests__/architecture/startup-budget.test.ts` with two tests named `[TR-P9] …`: known-pass, the ADL constant `MAX_STARTUP_MS` equals `profiles.startup.max_startup_ms` in the budget file; known-fail, a synthetic budget string with 900 is reported as drift (same pattern as `k9-fitness-first.test.ts` `targetDrift`).
- [x] **Step 6 — docs.** GOVERNANCE §1 row for `capabilities.adl`: add `scripts/startup-bench.ts` to "Data source". REVIEW.md: drop P5 from "Still pending".
- **Done when:** validation set green; `grep -c "TR-P8\|TR-P9" PLUGIN/architecture/adl/capabilities.adl` prints 2; the smoke job prints a startup median.

### P6 — Contract evolution (WP-7) — checklist §6.10, §6.11, §6.12 — APPLIED 2026-11-30

Facts (checked 2026-11-30): the server exposes 22 tools by default (17 core + 5 spec-driven), asserted by name in `src/__tests__/integration/server.integration.test.ts` (~line 94); tools are registered in `PLUGIN/src/tools/registry.ts`. `[TR-C6]` is tested in `src/__tests__/frontmatter.test.ts` (~line 164) through the exported `parseFrontmatter`. The org-index reader `unwrapOrgIndex` in `scripts/sync-org-memory.mjs` (~line 198) is not exported. Integration fixtures live in `src/__tests__/integration/__fixtures__/`; there is no `src/__tests__/fixtures/contracts/`.

- [x] **Step 1 — TR-C10 ADL.** In `PLUGIN/architecture/adl/contracts.adl` add `DEFINE CONST MAX_TOOLS = 24` (22 today + 2 headroom; write that in a comment) and `ASSERT(The server registers at most MAX_TOOLS tools) # [TR-C10]`.
- [x] **Step 2 — TR-C10 test.** In `server.integration.test.ts` add `[TR-C10] list_tools returns at most MAX_TOOLS tools`: read `MAX_TOOLS` from `contracts.adl` with a regex (`/DEFINE CONST MAX_TOOLS = (\d+)/`) and assert `tools.length <= MAX_TOOLS`. Known-fail: a pure helper `overTools(n, max)` tested with `(25, 24)` → non-empty.
- [x] **Step 3 — version fixtures.** Create `PLUGIN/src/__tests__/fixtures/contracts/v1.0/` with three files copied from `git show v1.0.0:<path>` output or written by hand in the old shape:
  - `memory.md` — a memory file with the oldest frontmatter (no `sessions`, no `importanceScore`);
  - `hook-envelope.json` — a SessionStart payload as `hooks.json` sent it at v1.0.0;
  - `org-index.json` — an org `index.json` in the bare (unwrapped) form.
  Do the same for the latest released shape under `v1.10/`.
- [x] **Step 4 — version-fixture test.** Export `unwrapOrgIndex` from `sync-org-memory.mjs` (add it to the existing `export { … }` line). Add `PLUGIN/src/__tests__/contract-fixtures.test.ts`: for each `v*/` folder, `[TR-C6] reads <version> memory.md without error` (`parseFrontmatter`), `[TR-C6] reads <version> org-index.json` (`unwrapOrgIndex` returns an object), and the hook envelope parses as JSON with the fields the hook scripts read. Known-fail: a fixture with broken YAML makes `parseFrontmatter` fall back (assert the fallback, not a throw).
- [x] **Step 5 — contract churn (advisory).** In `PLUGIN/architecture/adl/contracts.adl` add `DEFINE CONST MAX_CONTRACT_CHANGES_PER_RELEASE = 3` and `ASSERT(Contract files change at most MAX_CONTRACT_CHANGES_PER_RELEASE times between releases (warning only)) # [TR-C13]`. In `PLUGIN/src/__tests__/architecture/fitness.test.ts`, next to the `[TR-Q11]` test (~line 267), add `[TR-C13] …` using the same shape: `git log --oneline <latest semver tag>..HEAD -- <files>` over `src/__tests__/integration/__fixtures__/` (golden schema), `src/frontmatter.ts`, `hooks/scripts/*.mjs`, `scripts/sync-org-memory.mjs`; `console.warn` when the count exceeds the constant, never fail. Known-fail: a helper fed a synthetic count of 5 returns a warning.
- [x] **Step 6 — docs.** GOVERNANCE §1 `contracts.adl` row: add the fixture folder to "Threshold lives in". REVIEW.md: drop P6 from "Still pending".
- **Expiry:** 2027-06-30.
- **Done when:** validation set green; `ls PLUGIN/src/__tests__/fixtures/contracts` lists at least two versions.

### P7 — Measurement refresh and trends (WP-5) — checklist §1.9, §4.15, §7, §8.7 — APPLIED 2026-12-01 (step 4 moved to BACKLOG.md)

Facts (checked 2026-11-30): `docs/QUALITY.md` (repo root) measures v1.7.1 at `af0c7cf`; start time, lead time, time to restore and scale still show v1.6.8. Sections: Summary, Tests and mutation, Complexity, Components (A/I/D), Quantum coupling (NDQMS), Delivery (DORA), Scale, Reproduce. Stryker mutates 19 files (`stryker.conf.json` `mutate`). No `metrics/` folder exists.

- [x] **Step 1 — metrics script.** Create `PLUGIN/scripts/metrics-snapshot.ts` that writes `metrics/<version>.json` at the repo root with: `version`, `commit`, `date`, `tests` and `coverage` (read `PLUGIN/coverage/coverage-summary.json` after `test:coverage`), `mutationScore` (read `PLUGIN/reports/mutation/mutation.json` if present, else `null`), `complexity` (top 10 from `src/__tests__/architecture/complexity.ts`), `components` (A/I/D from `components.ts`, same method as QUALITY.md "Reproduce"), `dora` (release count and mean days between semver tags from `git tag`), `startupMs` and `loadtest` (from the P5 and P4 result JSON if present, else `null`).
- [x] **Step 2 — diff.** Same script, flag `--diff`: load the previous `metrics/*.json` by semver order and print a Markdown table of changed fields. Advisory: exit 0 always.
- [x] **Step 3 — wire it.** Add `"metrics": "tsx scripts/metrics-snapshot.ts"` to `PLUGIN/package.json`. In `.github/workflows/release.yml`, after "Create tag and release", add a step that runs `npm run metrics -- --diff` and appends the output to the release notes with `gh release edit v$VERSION --notes-file -` (append, do not replace).
- [ ] **Step 4 — refresh by hand once.** Run `test:coverage`, `mutation`, the loadtest and `npm run metrics` on the current version; write `metrics/<version>.json`; update every figure in `docs/QUALITY.md` from it and change the header line to the new version and commit. Re-measure start time on an idle machine (the note in "Reproduce" explains why). Update README "At a glance" with the same numbers.
  **How (2026-12-01):** run `.github/workflows/metrics.yml` (Actions → metrics → Run workflow). It runs coverage, Stryker, the startup benchmark and the full 20k benchmark on one runner, then `npm run metrics`, and uploads `metrics/<version>.json` with its inputs as the `metrics-<run id>` artifact. Download it, commit `metrics/<version>.json`, and refresh `docs/QUALITY.md` and the README from it.
- [x] **Step 5 — test.** `PLUGIN/src/__tests__/metrics-snapshot.test.ts`: known-pass, a synthetic pair of snapshots diffs to the changed fields only; known-fail, identical snapshots give an empty diff.
- [x] **Step 6 — docs.** REVIEW.md: drop P7 from "Still pending"; GOVERNANCE §4 "Trend metrics" row: name `npm run metrics`.
- **Expiry:** 2027-03-31.
- **Script deviations (2026-11-30):** `components` holds the production file count per component, not A/I/D (the QUALITY.md method needs the full import graph); `tests` is not recorded (coverage-summary has no test count); `mutationScore` stays `null` unless Stryker also wrote `mutation.json` (`metrics.yml` adds the `json` reporter on the command line; `stryker.conf.json` does not enable it); `coverage` needs the `json-summary` reporter, added to `vitest.config.ts`. `--diff` compares the two newest committed snapshots and prints nothing with fewer than two.
- **Done when:** `metrics/<version>.json` is committed, `docs/QUALITY.md` names the current version, validation set green.

### P8 — Positive dependency rules (~1 h) — checklist §2.7, §9.5 — APPLIED

- [x] `structure.adl` has only "has no dependency" rules. Add the required edges as tagged ASSERTs, for example `Each tool depends on Tool Registry` and `Server depends on Tool Registry`. Implement them the correct way: *at least one file depends on X*, not *every file depends on X*.
- [x] Known-fail fixture: a tool file with its registry import removed.

### P9 — Sensitive-data isolation, personal side (~2 h) — checklist §4.7 — APPLIED

- [x] `ASSERT(Journal entries and .superseded archives of Personal Vault never enter an org sync) # [TR-D14]`. Add it to the e2e sync test: seed both, sync, and assert they are absent from the remote tree.

### P10 — Agent governance hardening (advisory first) — APPLIED 2026-12-01 (the TR-Q17 failure decision moved to BACKLOG.md) — checklist §7.5, §9.4, §11.7, §11.9

Facts (checked 2026-11-30): `[TR-Q9]` in `PLUGIN/src/__tests__/architecture/fitness.test.ts` (~line 209) fails any function at `MAX_CC = 10` or above outside `complexity-baseline.json`; the measurer is `complexity.ts`. Agent commits carry `Co-Authored-By: Claude <model> <noreply@anthropic.com>` (122 in the last 200 commits, five model names).

- [x] **Fixture pairing:** a meta-test that every fitness test file added after this plan contains at least one known-fail case, for example a `describe('known-fail')` or an `it` tagged `(negative)`. Advisory until the spec-driven tools start generating checks in bulk, then gating.
- [x] **Agent complexity ratchet — Step 1 (ADL).** In `PLUGIN/architecture/adl/code-quality.adl` add `DEFINE CONST MAX_CC_AGENT = 5` and `ASSERT(A function first added in an agent-authored commit has a cyclomatic complexity below MAX_CC_AGENT (warning first)) # [TR-Q17]`.
- [x] **Step 2 (helper).** In `fitness.test.ts` add `agentNewFunctions(base)`: list commits since the latest semver tag whose body matches `/^Co-Authored-By: Claude/m` (`git log --format=%H%x00%B <tag>..HEAD`), take the `.ts` files under `src/` they touched, and for each function in those files (from `complexity.ts`) keep the ones whose name does not appear in the same file at the tag (`git show <tag>:<file>`). Return `{ key, cc }[]`.
- [x] **Step 3 (test).** `[TR-Q17] new agent-authored functions stay below MAX_CC_AGENT (warning only)`: `console.warn` each one at or above 5; the assertion is `expect(Array.isArray(list)).toBe(true)`. Known-fail: feed the filter a synthetic list with one cc 7 entry and assert it is reported. Turning the warning into a failure is a later, separate decision; record it in this WP when taken.
- [x] **Agent commit identity — Step 1.** Add `.github/workflows/commit-trailer.yml` (on `pull_request` to `main`): for every commit in the PR (`git log --format=%H%x00%an%x00%B origin/main..HEAD`), if the body mentions `Claude Code` or `Generated with` but lacks a `Co-Authored-By: Claude` line, print the SHA and fail. Human-only commits pass untouched.
- [x] **Step 2.** Put the parsing in `PLUGIN/scripts/check-commit-trailers.mjs` (exported function `missingTrailer(commits)`), called by the workflow, and test it in `PLUGIN/src/__tests__/check-commit-trailers.test.ts`: known-pass, a body with the trailer; known-fail, a body that says `Generated with [Claude Code]` without it.
- [x] **Step 3 — docs.** GOVERNANCE §2 "Agents" paragraph: name `[TR-Q17]` and `commit-trailer.yml`. CODEOWNERS stays out until a second maintainer joins (§2 "Not doing").
- **Done when:** validation set green; a test PR with a trailer-less agent commit fails `commit-trailer.yml`.
- **Verified 2026-12-01 (locally, no test PR):** in a throwaway repo, `check-commit-trailers.mjs` exits 1 and names the SHA for a commit that says `Generated with [Claude Code]` without the trailer, and exits 0 for the commit with the trailer and for a human-only range. `commit-trailer.yml` passed on PR #95, whose commits all carry the trailer.

## 2. Not doing (recorded tolerances)

| Item | Why it stays as is | Revisit trigger |
|---|---|---|
| `DEFINE QUANTUM` as a real dialect keyword | ADL here is pseudocode with no parser; P3's comment format plus a test is enough | a second deployment unit |
| Automatic org-sync drain at SessionStart (`[TR-W9]` is a manual `--drain`) | keeps the hook contract intact; the queue retries on the next sync | "heals without user action" becomes a driver |
| `config.orgVault` edit without restart silently stops sync (BACKLOG) | deferred product bug with trigger and shape | org-sync reliability rises in the REVIEW §0 driver table |
| N-of-M consensus, dead-letter queue, platform/enabling teams | no delegated business judgment; one maintainer | N/A register, PLAN-ARCHITECTURE-AS-CODE-COMPLIANCE §2 |
| Conflict and disruption tracking for agents | one maintainer, no parallel streams | second maintainer |

## 3. Sequencing

**Closed 2026-12-01:** all packages ran in this order; the leftovers are in `BACKLOG.md`.

1. **Now:** P1 → P2 → P3 → P8 → P9. These are cheap, deterministic, and mostly one file each.
2. **Next release:** P5, P7 (with the REVIEW.md pass due per GOVERNANCE §4).
3. **Gated or later:** P6 (by 2027-06-30), P10 (advisory now). P4 applied 2026-11-30.

## 4. Done when

- Every new rule is a tagged ASSERT with a test that carries its ID (`adl-coverage.test.ts` green), and each has a known-pass and a known-fail case.
- GOVERNANCE §1 has rows for the new families (`TR-G*`, `TR-A*`), and §2 has no "pending" text.
- A REVIEW.md pass at the new baseline shows the §1, §4, §5, §6, §7, §8 and §10 Partials closed or re-dated, with no expired BACKLOG entry. *(Not done when the plan closed: moved to `BACKLOG.md`, due at the next release per GOVERNANCE §4.)*
