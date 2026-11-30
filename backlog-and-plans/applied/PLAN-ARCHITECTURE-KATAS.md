# Plan — Architecture Katas on the `total-recall` repo

**Date:** 2026-11-25 · **Updated:** 2026-11-30 · **Status:** APPLIED 2026-11-30 (K1–K12 applied; K9-01 promoted as `TR-P6`/`TR-P7` with P4 after the gate was lowered to 2 green runs; §12 re-audit confirmed; see §7–§8) · **Owner:** Adrian Balaban
**Source repo:** `/home/adrianb/_/in-progress/total-recall` — branch `main` @ `2ea8d53` (the plan was verified against the code at this commit)
**Replaces:** `PLAN-ARCHITECTURE-KATAS-TOTAL-RECALL.md` from `cursuri/masterclassNealFord2026/` (deleted at the pivot; the orphan drafts `sysops-squad/` and `monitor-me/` stay as raw material, untouched). Note: `cursuri/masterclassNealFord2026/` is outside this repo and is not under git, so the deletion leaves no trace in this repo's history. Checked on disk on 2026-11-30: the old plan is gone; the two drafts are at `/home/adrianb/_/in-progress/cursuri/masterclassNealFord2026/{sysops-squad,monitor-me}/`. Each has its own `.git`, but with no commit and no remote (all content untracked), so the drafts have no history either. Their `answers.md` and `REVIEW-*.md` are empty directories, not files.
**Reason for the pivot:** the course katas (Make the Grade, Sysops Squad, Monitor Me) become exercises on the real `total-recall` repo, not in separate repos. The repo already had a mature AaC system at the pivot: 9 production ADL files in `plugins/total-recall/architecture/adl/` (10 today, plus the 11 kata sketches moved there on 2026-11-30), the `adl-coverage.test.ts` gate (plus `adl-consistency.test.ts`, `adl-repo-rules.test.ts`, `stressor-residues.test.ts`), ArchUnitTS fitness functions (`fitness.test.ts`), the mutation gate, `capabilities.adl` + the budgeted benchmark (`scripts/loadtest.ts` + `scripts/loadtest-budget.json`), `GOVERNANCE.md`/`REVIEW.md`. The katas are no longer built separately — they run on total-recall itself, with synthetic fixtures in temporary directories and through the existing gates.

> **Path convention:** paths in the tables without a prefix (`src/…`, `hooks/…`, `architecture/…`, `scripts/…`) are relative to `plugins/total-recall/`. Prefixed paths (`katas/…`, `backlog-and-plans/…`, `.github/…`) are relative to the repo root.

## 0. Executive summary

`total-recall` becomes the "playground" for architecture katas:

- **3 series (4+4+3) + a final K12 — 12 katas in total (K1–K12)**, applied directly to the real repo: S1 = K1–K4, S2 = K5–K8, S3 = K9–K11, K12 = the decision finale.
- The `TR-*` assertions in the production ADL files (9 at the pivot, 10 today) (e.g. `TR-S1`, `TR-D5`, `TR-Q3`, `TR-P2`) are already in `architecture/adl/` and are validated by `adl-coverage.test.ts` — the katas do not invent a parallel system, they exercise the existing one.
- Each round = one session (~1–1.5 h) = branch `feat/katas-kX` + a PR through the existing gate `.github/workflows/mutation.yml`: npm audit → typecheck → build (+ version-sync check) → `test:coverage` (thresholds 95/95/90/95) → `test:integration` → Stryker ≥ 65 → `npx` launcher tests (`npm test` at the root + `test/pack-guard.mjs`); in parallel, the `benchmark-smoke` job (`LT_N=250`, budget enforced). Since 2026-11-30 all architecture tests (ADL gates and kata tests, in `src/__tests__/architecture/`) run only in `.github/workflows/architecture-checks.yml` (renamed from `katas.yml`), and `release.yml` publishes only a SHA on which it is green (§8.2).
- **Load-bearing, not wallpaper:** every new fitness function protects data integrity, privacy (`privacy-filter`), write atomicity, crash safety — nothing cosmetic.
- **Fail = feedback, not a bug:** every failing assertion gets an explicit disposition (fix implementation / revise ADL / exemption with expiry — the format in `architecture/GOVERNANCE.md` §3).
- **ADL sandbox until K12 (changed 2026-11-30):** the sketches are now in `plugins/total-recall/architecture/adl/`, as files ending in `-kata.adl`, moved from `architecture/katas/**/adl/`. Their IDs are still `[K<n>-<nn>]`, not `TR-*`, but the ADL gates read that folder now, so the sketches are inside them and must pass them (`[TR-A1]` quanta and `[K11-02]` owner rows, completed on 2026-11-30; see §7).
- **Sketch IDs, not `TR-*`:** sandbox assertions carry `[K<n>-<nn>]` IDs (e.g. `# [K5-01]`). `validate_architecture` and `trace` recognise them (they accept any tag `[A-Za-z][A-Za-z0-9_.-]*`), but `adl-coverage` ignores them (its regex is `TR-[A-Z][0-9]+`) — so no `TR-*` IDs are allocated prematurely (see §3.6). Since the move on 2026-11-30 the other ADL gates (`[TR-A1]`, `[K11-02]`) do read the sketches, and they pass.
- **Two manifestations:** every fitness function generated from ADL is verified on one case that passes and one that fails, before it is believed (see §3.3 — "fails" means the test demonstrates detection, not that CI is red).
- **Dogfood integration:** every kata runs the plugin itself on its own materials (`index_architecture`, `validate_architecture record:false`, `trace(id=...)`, `store_memory` with `elements: ["assert:K*-*"]`). Findings that are not promoted now go into `backlog-and-plans/BACKLOG.md` with a trigger, as in the compliance pass.

## 1. Program structure

The deliverable of each kata, in the format of the course folders (`make-the-grade-pages-28-29` … `73-74` — `answers.md` + `adl/*.adl`):

```
plugins/total-recall/architecture/katas/
  s1-k1-structure/       └─ answers.md   (scenario, answers, dispositions)
  ...
  s3-k11-team/           (same for K1–K11; K12 has no sketch — only answers.md, the wrap-up and decisions)

plugins/total-recall/architecture/adl/
  *-kata.adl …           (the 11 ADL sketches, moved here on 2026-11-30 — sandbox, IDs [K<n>-<nn>])

plugins/total-recall/src/__tests__/architecture/
  k1-*.test.ts … k11-*.test.ts   (kata fitness functions, moved here on 2026-11-30)
```

| Series                               | Kata          | What is exercised on total-recall                                                                                                                                                                                                                                                                                                                                                     | ADL reference / real file                                                                             | Course pages (`AaC-2day_ex`)                                                   |
| ------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **S1 — structure, code, contracts**  | **K1**        | Entity Trap vs the real structure: the singletons in `state.ts`, junk drawers, versus the partition and the forbidden dependencies                                                                                                                                                                                                                                                    | `structure.adl` (`TR-S1..S15`), `src/state.ts`, `src/__tests__/architecture/components.ts`            | 21–24                                                                          |
|                                      | **K2**        | Quality of agent-generated code: cyclomatic complexity + A/I/D, agent vs human thresholds                                                                                                                                                                                                                                                                                             | `code-quality.adl`, `src/__tests__/architecture/complexity.ts` + `complexity-baseline.json`           | 28–29                                                                          |
|                                      | **K3**        | 3 install channels (`npx` bootstrap / marketplace from the `release` branch / `--local`) + STRICT/PERMISSIVE contracts (tool schema, hook envelope `hooks.json` vs `hooks.gemini.json`, frontmatter, index.json)                                                                                                                                                                      | `contracts.adl`, `src/__tests__/hooks-parity.test.ts`                                                 | 30–31 (channels with different release cadences) + the ADL guide (`AS STRICT`) |
|                                      | **K4**        | Repo topology & shared code: `install.sh` (root vs plugin), the Gemini copy (`agy plugin install`, `--gemini`), the `release` branch (`.github/workflows/release.yml`) — the share-vs-duplicate table                                                                                                                                                                                 | `src/__tests__/architecture/adl-repo-rules.test.ts`, `src/__tests__/plugin-manifest.test.ts`, `TR-Q3` | 26–27                                                                          |
| **S2 — the vault as a database**     | **K5**        | The write matrix (index.json / sqlite / org vault / `.md` files) + privacy — "only written by" in ADL (existing model: `TR-W8`, a single writer for `.index-cache.txt`; `TR-D1/D2` for the vaults)                                                                                                                                                                                    | `data-governance.adl`, `src/privacy-filter.ts`                                                        | 33–38                                                                          |
|                                      | **K6**        | Org-sync as a saga: failure modes. The "no memory lost or duplicated after a queue drain" reconciliation **already exists** (`TR-W9`, `TR-W10`) — the kata audits it against the course saga and looks for uncovered failure modes (`TR-W5`, `TR-W6`)                                                                                                                                 | `workflows.adl`, `src/org-sync.ts`                                                                    | 44–45                                                                          |
|                                      | **K7**        | Quanta & coupling: MCP server vs hook processes vs CLI — marker files, the fixed 10 s poll (`DEFAULT_POLL_MS`), the `# edge: sync/async` convention (enforced by `adl-consistency.test.ts` on `system.adl`)                                                                                                                                                                           | `system.adl`, `src/auto-reconcile.ts`                                                                 | 40–43                                                                          |
|                                      | **K8**        | Stressor × component: the matrix **already exists** (`S1..S7` in `architecture-style.adl`, format enforced by `TR-E1` / `stressor-residues.test.ts`). The kata confronts it with the missing stressors (Node version, config without restart) and checks the residues for a Claude CLI change (S1), sqlite ABI (S2), 20k scale (S4)                                                   | `architecture-style.adl`, `capabilities.adl`, `runtime-safety.adl`                                    | 66–67 (from the S3 block — see §2)                                             |
| **S3 — capabilities, agents, teams** | **K9**        | Fitness functions before architecture: recall quality is declared unmeasured in the README ("Retrieval quality is not yet measured"); eval harness = DEFERRED in BACKLOG                                                                                                                                                                                                              | `capabilities.adl`, `scripts/eval/spec-eval.ts`, `scripts/loadtest.ts`                                | 52–53, 64–65                                                                   |
|                                      | **K10**       | "No memory may be lost": supersede chain (`TR-D11`), `.md` → index ordering (`TR-W3`), PreCompact extraction without provenance, non-atomically written `.md` files (`fs.writeFileSync` in `src/tools/store.ts`, `src/tools/mutate.ts` — only the indexes go through `atomicWrite`), index without a lock (documented decision in `src/persistence.ts`, `mergeRuntimeFieldsFromDisk`) | `workflows.adl`, `hooks/scripts/extract-and-store-memories.sh`                                        | 35–36 (no-lost-answer reconciliation)                                          |
|                                      | **K11**       | Human + agent team: team ADL, commit history as governance; checks that cannot be deterministic stay interactive evaluations (human/LLM), not proof (checklist §9)                                                                                                                                                                                                                    | `architecture/GOVERNANCE.md`, `plugins/total-recall/CLAUDE.md` (the repo root has no `CLAUDE.md`)     | 47–50, 69–74                                                                   |
|                                      | **K12 FINAL** | Wrap-up: each sketch ASSERT → (a) promoted into `architecture/adl/` + a test with a `TR-*` ID (procedure in §5), (b) an interactive (human/LLM) check recorded in `architecture/REVIEW.md`, (c) rejected with a reason; checklist §1–12 renewed; §12 minimum release gate = acceptance                                                                                                | all the ADLs + `REVIEW.md`                                                                            | 54–55, 62–63 + the whole checklist                                             |

## 2. Sources and map

All in `/home/adrianb/_/in-progress/cursuri/masterclassNealFord2026/`. The pages per kata are in the column in §1; the ranges below are indicative — K8 (S2) uses pp. 66–67, from the S3 block, and K10 (S3) uses pp. 35–36, from the S2 block.

| Material                                                                                                                                                                                                                                               | Used for                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `AaC-2day_ex.pdf/txt`, pp. 21–31 (structure vs implementation, repo topology, code quality, in-flight change)                                                                                                                                          | S1 (K1–K4)                               |
| `AaC-2day_ex.pdf/txt`, pp. 33–45 (data topology, data governance, quanta, coupling, saga)                                                                                                                                                              | S2 (K5–K7), K10                          |
| `AaC-2day_ex.pdf/txt`, pp. 47–74 (governance, fitness-driven, capabilities, constant change, teams)                                                                                                                                                    | S3 (K9–K11), K8, K12                     |
| `AaC-2day_ex.pdf/txt`, pp. 75–123 (the ADL guide: directives, assertion catalogue, pitfalls)                                                                                                                                                           | the notation in all rounds               |
| `SECTIONS.md` — the index pages → folder → what is produced                                                                                                                                                                                            | choosing the model folder per kata       |
| `HTTAA-2day_ex_solutions.pdf/txt` — the official solutions                                                                                                                                                                                             | comparison after each kata               |
| `CC-AA-REF.pdf/txt` — the ADL reference, written on Sysops Squad examples                                                                                                                                                                              | S2                                       |
| `ARCHITECTURE_AS_CODE_CHECKLIST.md` — 12 sections + §12 minimum release gate + review template                                                                                                                                                         | K12 and the acceptance of each kata      |
| `TeamTopologies.pdf/txt`                                                                                                                                                                                                                               | K11                                      |
| `CALM.md` (FINOS CALM)                                                                                                                                                                                                                                 | K12 — the non-adoption revisited, or not |
| `make-the-grade-pages-*` — 21 folders. Format model = the 18 from pp. 28–74 (`answers.md` + `adl/`; 69–70 has only `answers.md`). Those from pp. 21–27 use an illustrative YAML notation (21–22 has no `answers.md` either) — content only, not format | the deliverables' format                 |
| `workshop2024/` — the origin of the katas format                                                                                                                                                                                                       | background, read-only                    |

## 3. Program rules (repo hygiene)

1. **No real data.** Every new check is written exclusively on synthetic fixtures under `os.tmpdir()` (the convention in `src/__tests__/assert-tmp-path.ts`: any destructive operation outside the temp dir throws); nothing from the real vault enters the diff.
2. **Zero new dependencies.** Every promoted test uses only existing dependencies (vitest, ArchUnitTS, fast-check, tsx). The runtime footprint stays untouched: 2 hard dependencies (`@modelcontextprotocol/sdk`, `zod`) + 3 optional (`@huggingface/transformers`, `better-sqlite3`, `sqlite-vec`).
3. **Two manifestations.** Every fitness function generated from ADL is verified on one case that passes and one that fails, before it is believed. Concretely (`GOVERNANCE.md`: "a known-passing and a known-failing fixture"): two green tests — one on the good fixture (the check reports nothing), one on the bad fixture (the check reports exactly the expected violation). CI is not made red on purpose; `[TR-Q4]` (at least one assertion) and `[TR-Q5]` (no tautologies) apply to kata tests too.
4. **Load-bearing walls, not wallpaper.** Data integrity, privacy, write atomicity and crash safety are protected — nothing cosmetic.
5. **Fail = feedback, not a bug.** Every failing assertion gets an explicit disposition: fix implementation / revise ADL / temporary exemption — a `DEFERRED` entry in `backlog-and-plans/BACKLOG.md` **with an expiry date** (`GOVERNANCE.md` §3; an expired exemption is a Fail at the next REVIEW pass).
6. **ADL sandbox until K12.**
   - The sketches live in `plugins/total-recall/architecture/adl/` as files ending in `-kata.adl` (moved on 2026-11-30 from `architecture/katas/**/adl/`). The ADL gates read that folder, so the sketches are inside them; see §7.
   - Sketch IDs have the form `[K<n>-<nn>]`, never `[TR-…]`. A kata test may cite an **existing** `[TR-xx]`, but not a new one: `adl-coverage` fails on any `[TR-xx]` in a test name that has no production ASSERT.
   - Kata tests live in `plugins/total-recall/src/__tests__/architecture/` as `k1-*.test.ts` … `k11-*.test.ts` (moved on 2026-11-30 from `src/__tests__/katas/`). `vitest.config.ts` excludes `src/__tests__/architecture/**`; `vitest.katas.config.ts` includes it, so all architecture tests run once, through `test:architecture-checks` / `architecture-checks.yml` (§8.2).
7. **ADL notation** is the one in the guide pp. 75–123: `DEFINE SYSTEM X AS id`, `ASSERT(...)`, indentation = containment. Prefer `IS DEPENDENT ON` + an explicit `HAS NO DEPENDENCY ON` over the exclusive form `IS ONLY DEPENDENT ON` (the guide, "Prefer …"). `IS DEPENDENT ON` is an existence claim: the generated check is "at least one class", not a per-class rule. Note: the production ADL writes assertions in natural language, with the ID as a trailing comment (`ASSERT(Tool Registry depends only on State and Paths) # [TR-S6]`). Sketches may use the form from the guide, but at promotion (K12) they are rewritten in the house style.
8. **External materials stay read-only.** The folders `make-the-grade-pages-*`, `workshop2024/` and the orphan drafts (`sysops-squad/`, `monitor-me/`) in the masterclass are not modified — read only.

## 4. Mechanics of a kata round (per session)

1. Read the scenario and tasks from the course material (the matching row in §1 + the sources in §2; the model folder from `SECTIONS.md`).
2. Write or update the sketch `architecture/adl/<name>-kata.adl` — assertions with sketch IDs `# [KY-nn]`, no `TR-*`.
3. Write the fitness function in `plugins/total-recall/src/__tests__/architecture/kY-*.test.ts` (ArchUnitTS on the real code, or a check on a synthetic fixture under `os.tmpdir()`), with test names carrying the sketch ID (`it('[KY-nn] …')`), verified known-pass + known-fail (§3.3).
4. The dogfood loop:
   - `index_architecture` on the kata folder, so the index contains only the sketch.
   - `validate_architecture` with `record:false` on the **repo root** — only there does it see both `plugins/total-recall/architecture/adl/*-kata.adl` and the tests in `plugins/total-recall/src/__tests__/architecture/k*.test.ts` (on the kata folder, every ID would show up without a test). `record:false` is mandatory: otherwise every sketch failure becomes a `troubleshooting/fitness-*` memory in the personal vault.
   - `trace(id=...)`, then `get_architecture_context(...)` before any code generation.
   - Kata decisions are saved through `store_memory` with `elements: ["assert:KY-nn"]`.
   - Note: the `architecture-change` hook fires on any `.adl` edit (including in `architecture/adl/`) and suggests `index_architecture` on the cwd — this is expected, not an error.
5. `answers.md` for the round: question → answer → evidence (link to the ADL/test).
6. Every unresolved item gets one of the 3 dispositions — no gap without a disposition.
7. PR `feat/katas-kX` → gates → merge; product findings that are not promoted go into `BACKLOG.md` with a trigger.

## 5. Cadence & validation

- **One kata = one session** (~1–1.5 h) = branch `feat/katas-kX` in total-recall.
- Validation commands (the same as in `mutation.yml`):

```bash
npm --prefix plugins/total-recall run typecheck
npm --prefix plugins/total-recall run test:coverage     # unit tests with the CI coverage thresholds (architecture tests excluded since 2026-11-30)
npm --prefix plugins/total-recall run test:architecture-checks        # all architecture tests: ADL gates + kata fitness functions (workflow `architecture-checks.yml`)
npm --prefix plugins/total-recall run test:integration  # builds and runs against the real bundle
npm --prefix plugins/total-recall run mutation          # Stryker ≥ 65 (break), when promoting new tests
npm test && node test/pack-guard.mjs                    # at the root: the npx launcher + the package guard
```

- **Exit checklist per round:** clean `git status` — empty working tree, zero debugging artifacts (including `.stryker-tmp/`). Every disposition leaves a trace: fix implementation → commit in the PR; revise ADL → the sketch diff; exemption → a `DEFERRED` entry with expiry in `BACKLOG.md`.
- **Promotion (only at K12):** the decision is taken in `architecture/REVIEW.md`, based on the evidence accumulated over all rounds. For each promoted assertion:
  1. Allocate the next free ID from the matching series. The follow-ups already took `TR-S16`, `TR-S17` and `TR-D14`. The IDs allocated at K12 are listed in `architecture/REVIEW.md` ("K12 decision") and in `s3-k12-final/answers.md` §1; `TR-P6`/`TR-P7` (K9-01) were the last, allocated with P4.
  2. Move the ASSERT into the production ADL file, in the house style (§3.7).
  3. Rename the test tag from `[KY-nn]` to `[TR-xx]` and, if its suite lives elsewhere, move the test next to it. The kata tests are already in `src/__tests__/architecture/`, which runs in `architecture-checks.yml` (§8.2).
  4. If the assertion is the residue of a new stressor, add the line `# S<n> …: residue TR-xx` in `architecture-style.adl` (the `TR-E1` format).
  5. ~~Delete the remaining sketch and kata test.~~ **Decided 2026-11-30: keep them.** The sketches (`architecture/adl/*-kata.adl`) and the kata tests (`src/__tests__/architecture/k*.test.ts`) stay after promotion as the record; `answers.md` is the record of each decision. (Recorded in `architecture/REVIEW.md`, section "K12 decision".)

## 6. Non-goals (explicit)

- No separate repos/katas in `cursuri/masterclassNealFord2026/` — all rounds run on total-recall.
- No importing requirements from the katas into the product (200k students, brokers, medical devices — method sources only; lesson §1.3 of `PLAN-ARCHITECTURE-AS-CODE-COMPLIANCE.md`).
- No microservices/broker/mesh — the local-first monolith stays non-negotiable.
- No mandatory CALM — it stays only an optional stretch at K12 (support was removed in 1.3.0, recorded in `docs/SPEC-DRIVEN.md`); if retried, the dependency sits in tooling/CI, not at runtime.

---

## 7. Status (2026-11-30)

Checked against the repo on 2026-11-30. Only the items below are verified; the rest of the plan is not claimed as done.

| Item | State |
| --- | --- |
| Katas K1–K11: `answers.md` in `architecture/katas/`, sketches and kata tests | Sketches moved to `architecture/adl/*-kata.adl` and kata tests to `src/__tests__/architecture/k*.test.ts` (`git mv`). Empty `adl/` folders under `architecture/katas/` deleted |
| Where the kata tests run | Only `test:architecture-checks` / `architecture-checks.yml` (all of `src/__tests__/architecture/**`, `passWithNoTests: false`); excluded from the default suite (§8.2) |
| ADL gates on the sketches | Completed, not exempted: `system.adl` quantum `vault` now holds `Index` and `Vector Store` (`[TR-A1]`); `GOVERNANCE.md` §1 has 11 owner rows for the sketches (`[K11-02]`, pinned count 21) |
| K12 folder: `answers.md`, no sketch | Applied |
| K12 stage 1 (PR #92): ADL revisions in `contracts.adl`, `system.adl`, `architecture-style.adl`, and the comment in `capabilities.adl` | Applied (commit `015788d`) |
| K12: tagging in `capabilities.adl` | Applied 2026-11-30 (`TR-P6`, `TR-P7`) via `PLAN-ARCHITECTURE-AS-CODE-COMPLIANCE-FOLLOWUPS.md` §P4 (gated on 2 green scheduled runs (lowered from 3 to 2 on 2026-11-30, maintainer decision); met 2026-11-30) |
| K12 promotion (§5): ID allocation, tag rename `[Kn-nn]` → `[TR-xx]` | Applied 2026-11-30 for 15 of the 16 `(a)` items: `TR-S18`, `TR-Q12`–`TR-Q16`, `TR-C11`, `TR-C12`, `TR-D15`, `TR-D16`, `TR-W11`, `TR-R9`, `TR-R10`, `TR-E2`, `TR-E3`. The ASSERT lives in the production ADL, the kata test carries the `TR-*` tag, and the sketch line says it was promoted. After the backlog fixes, the three held items were promoted too: `TR-D17` (K10-03), `TR-D18` (K10-02), `TR-W12` (K6-02). `K9-01` promoted as `TR-P6`/`TR-P7` on 2026-11-30 (follow-ups §P4) |
| §8.2 all architecture tests under `architecture-checks.yml` | Applied 2026-11-30: excluded from the default suite (`vitest.config.ts`), `vitest.katas.config.ts` runs `src/__tests__/architecture/**`, workflow renamed and path-filtered, `release.yml` requires the check to be green on the same SHA, docs updated. Verified: 19 files / 153 tests |
| §8.3 K10-03 → `TR-D17` | Applied 2026-11-30: `store.ts` records the failed supersede archive (`recordError`), overwrite still proceeds; unit test `[TR-D17]` in `index.test.ts`; BACKLOG entry removed; promoted into `data-governance.adl`. Verified: coverage 72 files / 1070 tests |
| §8.4 K10-02 → `TR-D18` | Applied 2026-11-30: `store-learning.mjs` tags every PreCompact extract `precompact-extract`; behaviour test `[TR-D18]` in `store-learning-behavior.test.ts`; promoted into `data-governance.adl`; BACKLOG entry removed. Verified: store-learning suite 14/14 |
| §8.5 K6-02 → `TR-W12` | Applied 2026-11-30: six failure paths have behavioural tests in `sync-org-memory.e2e.test.ts`; the NUL-byte guard (unreachable through the CLI, Node rejects a NUL in argv) is extracted as the exported `hasNulByte` and tested in `sync-org-nul-guard.test.ts`. Pinned list empty; promoted into `workflows.adl`; BACKLOG entry removed |
| §8.5 side fix | The org-sync e2e branch test pins `orgBranch` in config, because without it the script targets the current branch and never attempts the switch |
| CI fix (run 46502211429, commit `d758db0`) | Stryker job failed because `server.integration` expected one system (`tr`). The 11 kata sketches declare `trk<n>` systems in the same folder, so the test now accepts `tr` plus `trk<n>` systems |
| §8.6 K9-01 / P4 | Applied 2026-11-30 through `PLAN-ARCHITECTURE-AS-CODE-COMPLIANCE-FOLLOWUPS.md` §P4: gated on ≥2 green scheduled runs (lowered from 3 to 2 on 2026-11-30, maintainer decision); 2 exist (2026-11-23: 4423/s, p95 84 ms; 2026-11-30: 2862/s, p95 106 ms); budget calibrated, ASSERTs tagged, K9-01 promoted |
| §8.7 §12 re-audit | Applied 2026-11-30 as a DRAFT in `architecture/REVIEW.md` ("§12 re-audit"): 10 rows, all `Pass`: the 8 drafted `Pass` rows confirmed by the maintainer; items 1 and 6 moved to `Pass` when P4 closed |
| §8.1 Stryker | Applied 2026-11-30: exit 0, mutation score 85.83% (break 65) |
| K12 sketches and kata tests after promotion (§5 step 5) | Decided 2026-11-30: keep them as the record |
| `architecture/REVIEW.md`: K12 decision and sign-off | Applied 2026-11-30. §12 re-audit drafted (§8.7) |
| `s3-k12-final/answers.md` header | Corrected (commit `097b476`) |
| `[TR-G2]` latest release | Applied: only semver tags (`vX.Y.Z`) set the cutoff |
| Validation | `typecheck` green; after §8.2–§8.5: `test:coverage` 73 files / 1080 tests, `test:architecture-checks` 19 files / 153 tests, `test:integration` 24 tests, all green; `validate_architecture` (`record:false`) ok on all 12 systems (94 production assertions before `TR-D17`, `TR-D18`, `TR-W12`; recount at the next run). Stryker last run locally on `c4f272d`: exit 0, 85.87% (break 65); CI Stryker green on `9649c80`; the `hasNulByte` change (`09a071f`) is checked by CI on the next push |

**Next actions:** none.

## 8. Remaining work, step by step

Rules for every step:

- Work from the repo root `/home/adrianb/_/in-progress/total-recall`. `PLUGIN` means `plugins/total-recall`.
- Change only the files the step names. If a command in "Check" fails, stop and report the output; do not change other files to make it pass.
- After each step, update the matching row in §7 (state + commit) and run `git status`: only the files the step names may be modified.
- The validation set (§5) is:
  ```bash
  npm --prefix plugins/total-recall run typecheck
  npm --prefix plugins/total-recall run test:coverage
  npm --prefix plugins/total-recall run test:architecture-checks
  npm --prefix plugins/total-recall run test:integration
  npm test && node test/pack-guard.mjs
  ```

### 8.1 Run Stryker on the promoted state

- **Why:** §5 requires Stryker ≥ 65 before the first promoted test merges. A run was started on 2026-11-30 and not recorded.
- **Do:** `npm --prefix plugins/total-recall run mutation`. It takes 5–10 minutes.
- **Check:** the last lines print a mutation score; the command exits 0 (the `break: 65` threshold in `stryker.conf.json` makes it exit 1 below 65).
- **Then:** write the score in the §7 "Validation" row. Delete `PLUGIN/.stryker-tmp/` if it is left behind (it is gitignored, but §5 asks for a clean tree).

### 8.2 Move all architecture tests under `architecture-checks.yml`

- **Status:** applied 2026-11-30, commit `c4f272d`. Verified: 19 files / 153 tests.

- **What:** every test in `PLUGIN/src/__tests__/architecture/` (the ADL gates `adl-*`, `fitness`, `stressor-residues`, `backlog-expiry`, `fixture-pairing`, `structure-required`, and the `k*` kata tests) runs only in `.github/workflows/architecture-checks.yml`, not in the default suite.
- **Risk to handle in the same step:** `release.yml` starts only after the `mutation` workflow. Once the architecture tests leave `mutation`, a red architecture check would no longer block a release. Step 6 below closes that gap.
- **Do:**
  1. `PLUGIN/vitest.config.ts`: in `test.exclude`, add the line `'src/__tests__/architecture/**',` right after `'src/__tests__/integration/**',`. Add the comment above it: `// Architecture tests (ADL gates + kata fitness functions) run in .github/workflows/architecture-checks.yml.`
  2. `PLUGIN/vitest.katas.config.ts`: change `include` to `['src/__tests__/architecture/**/*.test.ts']`. Update the header comment to say it runs all architecture tests.
  3. `.github/workflows/architecture-checks.yml`: change the job `name:` to `Architecture checks (ADL gates + kata fitness functions)`. Rewrite the header comment: it runs every test under `src/__tests__/architecture/`, and `release.yml` requires it (step 6).
  4. `PLUGIN/vitest.stryker.config.ts`: do nothing. Its allow-list has no file under `src/__tests__/architecture/` (checked 2026-11-30).
  5. Coverage: run `npm --prefix plugins/total-recall run test:coverage`. If a threshold (95/95/90/95) fails, stop and report: some source file was covered only by an architecture test.
  6. `.github/workflows/release.yml`: in the `release` job, add a first step that fails unless the architecture checks passed on the same commit:
     ```yaml
           - name: Require green architecture checks on this commit
             if: github.event_name == 'workflow_run'
             env:
               GH_TOKEN: ${{ github.token }}
             run: |
               conclusion=$(gh api "repos/${{ github.repository }}/commits/$SHA/check-runs" \
                 --jq '[.check_runs[] | select(.name | startswith("Architecture checks"))][0].conclusion')
               echo "architecture checks: $conclusion"
               test "$conclusion" = "success"
     ```
     `SHA` is already defined in the job `env`. If the architecture run has not finished yet, this step fails; re-run the release with `workflow_dispatch` once it is green.
  7. Docs that say architecture tests run in `mutation`: `PLUGIN/CLAUDE.md` (section "Build artifacts", the `mutation.yml` bullet), `PLUGIN/architecture/GOVERNANCE.md` §1 (the "Trigger" column says `every push/PR (mutation.yml)` for `structure.adl`), and this plan (§0 bullet "Each round", §3.6, §5 comment on `test:coverage`). Change "mutation" to "architecture-checks.yml" only where the sentence is about the architecture tests.
- **Check:** the validation set passes. `npx vitest run --config vitest.katas.config.ts` (in `PLUGIN`) reports 19 test files. `npx vitest run` no longer lists any `architecture/` file.

### 8.3 K10-03: record a failed supersede archive (BACKLOG "Supersede archive failure is swallowed silently")

- **Status:** applied 2026-11-30 as `TR-D17`, commit `c4f272d`.

- **Do:**
  1. `PLUGIN/src/tools/store.ts`: find the `try` that writes under `.superseded/` (near the comment "to `<vault>/.superseded/<category>/<slug>.<ts>.md`", ~line 252). Its `catch` is empty. Make it `catch (e) { recordError(\`supersede archive failed for ${key}: ${(e as Error).message}\`); }`. Import `recordError` the way the other tools import it (search `recordError` in `src/tools/`). The overwrite must still go ahead (do not rethrow).
  2. Add a unit test in `PLUGIN/src/__tests__/index.test.ts` next to the existing supersede tests: make `<vault>/.superseded` a file (not a directory) in the temp vault, call `store_memory` with `force: true` on an existing key, and assert that `get_stats` `recentErrors` contains `supersede archive failed`.
  3. `PLUGIN/src/__tests__/architecture/k10-no-lost-memory.test.ts`: the test `[K10-03] the real store.ts: the archive failure is swallowed (finding, pinned)` expects the swallowed state. Flip it to expect the fixed state and rename it `[K10-03] the real store.ts records the archive failure`.
  4. Promote with ID `TR-D17` (procedure §5): move the `[K10-03]` ASSERT from `PLUGIN/architecture/adl/no-lost-memory-kata.adl` to the end of the ASSERTs in `data-governance.adl` as `… # [TR-D17]`; in the sketch, replace that line with `# K10-03 promoted as TR-D17 on <date>; the assertion now lives in data-governance.adl.`; replace every `[K10-03]` with `[TR-D17]` in the k10 test.
  5. Delete the BACKLOG entry and update `REVIEW.md` "K12 decision" (move K10-03 from "held" to promoted).
- **Check:** validation set passes; `grep -c "TR-D17" PLUGIN/architecture/adl/data-governance.adl` prints 1.

### 8.4 K10-02: stamp provenance on PreCompact extracts (BACKLOG "PreCompact extracts carry no provenance")

- **Status:** applied 2026-11-30 as `TR-D18`, commit `c4f272d`.

- **Do:**
  1. `PLUGIN/hooks/scripts/store-learning.mjs` (~line 136): the frontmatter gets `tags: Array.isArray(obj.tags) ? obj.tags : []`. Append the tag `precompact-extract` when it is not already there. Keep `sessions: []` and everything else (`[TR-C6]` schema rules).
  2. In the existing store-learning tests (`grep -rl store-learning PLUGIN/src/__tests__`), assert that a written file's tags include `precompact-extract`.
  3. Flip the pinned test `[K10-02] the real writers: … (finding, pinned)` in the k10 test to the fixed state.
  4. Promote with ID `TR-D18` exactly as in 8.3 step 4 (`[K10-02]` → `[TR-D18]`, ASSERT into `data-governance.adl`).
  5. Delete the BACKLOG entry; update `REVIEW.md`.
- **Check:** validation set passes.

### 8.5 K6-02: test the seven untested org-sync failure paths (BACKLOG "Org-sync failure modes with no behavioural test")

- **Status:** applied 2026-11-30 (six paths in commit `c4f272d`; the NUL-byte guard extracted as `hasNulByte` and tested directly, then K6-02 promoted as `TR-W12`).

- **Do:** in `PLUGIN/src/__tests__/sync-org-memory.e2e.test.ts` (reuse its `GIT_ENV` and fixture helpers), add one test per path in `scripts/sync-org-memory.mjs`, each asserting the script exits without pushing and logs the reason:
  1. usage error (no arguments); 2. `orgRepo` unset in config; 3. a key containing a NUL byte; 4. a key that escapes the vault (`../x`); 5. a missing org file; 6. a failed branch switch (must skip, never push from the wrong branch); 7. a note tagged both `org` and `personal` (rejected before staging).
  After each test, remove its row from the pinned list in `k6-org-sync-saga.test.ts`. When the list is empty, flip the pinned test to "nothing untested" and promote `[K6-02]` as `TR-W12` into `workflows.adl` (same procedure as 8.3 step 4).
- **Check:** validation set passes; the pinned list in the k6 test is empty.

### 8.6 K9-01 and the `capabilities.adl` tagging (WP P4, gated)

- **Status:** applied 2026-11-30 through the follow-ups §P4, after the gate was lowered from 3 to 2 green runs (maintainer decision).

- **Gate:** do this only when `gh run list --workflow mutation.yml --event schedule --limit 5 --json conclusion` shows at least 2 `"success"` entries in a row (was 3 until 2026-11-30). If not, stop: nothing to do yet.
- **Do:** the checklist in `backlog-and-plans/applied/PLAN-ARCHITECTURE-AS-CODE-COMPLIANCE-FOLLOWUPS.md` §P4 (recalibrate `scripts/loadtest-budget.json`, tag the two ASSERTs in `capabilities.adl` as `[TR-P6]` and `[TR-P7]`, remove "TR-P6/P7 pending" from GOVERNANCE §2, update `RELEASE-SMOKE-TEST.md` §10). Then rename `[K9-01]` to the new IDs in `k9-fitness-first.test.ts` and mark the sketch line promoted.

### 8.7 Re-audit the §12 minimum release gate

- **Status:** applied 2026-11-30 as a DRAFT in `architecture/REVIEW.md` ("§12 re-audit"), commit `c3b2f9e`: 8 `Pass` confirmed by the maintainer on 2026-11-30; items 1 and 6 moved to `Pass` when P4 closed.

- **Do:** open `/home/adrianb/_/in-progress/cursuri/masterclassNealFord2026/ARCHITECTURE_AS_CODE_CHECKLIST.md`, section 12. For each item, write one row in `PLUGIN/architecture/REVIEW.md` §12: item, `Pass` / `Partial` / `Fail`, the evidence (a file, test or workflow that exists today), and the action. Do not mark `Pass` without evidence. Add a sign-off bullet with the date.
- **Who decides:** the LLM drafts; the maintainer confirms the `Pass` rows.

### 8.8 Commit and update the PR

- **Status:** applied; the plan closed on 2026-11-30 and moved to `applied/`.

- Commit each step separately on the current branch with a message that names the step (`8.2`, `8.3`, …). Push only when the maintainer asks. After a push, update the PR description so it lists what changed.


_The plan is designed to be runnable in kata sessions (~1–1.5 h/round), on the existing gates; every new fitness function must have known-pass + known-fail + an explicit disposition._
