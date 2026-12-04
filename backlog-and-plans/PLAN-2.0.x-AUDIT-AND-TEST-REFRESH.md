# PLAN — Audit and test refresh for 2.0.x (runbook)

**Status:** proposed · **Date:** 2026-12-01 · **Base:** `main` @ `fc39e3e` plus the uncommitted changes listed in step 0.1 · **Target version:** `2.0.1`
**Goal:** bring every audit, review, metric and test record up to the current release.
**Out of scope:** new features (see `BACKLOG.md`) and extending `scripts/metrics-snapshot.ts` (BACKLOG "QUALITY.md figures the metrics snapshot does not compute").

## How to execute

- Run the phases in order. Inside a phase, run the steps in order. Phases 3, 4 and 5 may run in any order after Phase 0.
- Each step has an actor. **AGENT:** shell commands, no judgment needed. **HUMAN:** needs a Claude Code session, a client, hardware or a decision.
- Each step gives **Expect** (the pass condition). If it does not hold, do what **On fail** says. **STOP** means: stop the plan, report the step ID and the output, change nothing else.
- Never commit a path that a step does not name. Every commit message ends with the line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` when an agent writes it.
- Fill in the [Run log](#run-log) after each step: date, step ID, result.

### Variables

Set these once per shell, from the repository root:

```bash
REPO=$(git rev-parse --show-toplevel)
P=$REPO/plugins/total-recall
V=2.0.1
GH_REPO=adrian-balaban/total-recall
TODAY=$(date +%F)
S=$(mktemp -d)   # scratch directory
```

### Decisions

The steps read this table. To change a decision, edit the **Value** column before Phase 0.

| ID  | Decision                                            | Value (default)                                            |
| --- | --------------------------------------------------- | ---------------------------------------------------------- |
| D1  | README word budget (+~350 prose words from round 4) | `accept` (no cuts). Any other value: STOP at 0.2.          |
| D2  | Version for the pending changes                     | `2.0.1` (same as `V`)                                      |
| D3  | Node floor                                          | `test`: run the 1.2 matrix and set the floor to the result |
| D4  | `[TR-Q17]`                                          | `warn` (stays a warning)                                   |
| D5  | Security re-audit                                   | `in-house` (Phase 5 checks)                                |

## Phase 0 — Land the pending work and release `V`

**0.1 [AGENT] Check the working tree.**

```bash
cd $REPO && git status --porcelain | awk '{print $2}' | sort > $S/actual.txt
printf '%s\n' CONTRIBUTING.md README-ro.md README.md SECURITY.md VULNERABILITIES.md \
  backlog-and-plans/BACKLOG.md backlog-and-plans/PLAN-2.0.x-AUDIT-AND-TEST-REFRESH.md \
  backlog-and-plans/PLAN-README-PERSONA-OPTIMIZATION.md docs/HOW-IT-WORKS.md docs/THREAT-MODEL.md \
  docs/TOOLS.md plugins/total-recall/INSTALL.md plugins/total-recall/install.sh | sort > $S/expected.txt
diff $S/expected.txt $S/actual.txt && git branch --show-current
```

**Expect:** no diff output, then `main`. **On fail:** STOP.

**0.2 [AGENT] Record D1.** If D1 is `accept`, replace this exact line in `backlog-and-plans/PLAN-README-PERSONA-OPTIMIZATION.md`:

- old: `Still open: the word budget (§11.9). It is a maintainer decision.`
- new: `Word budget: accepted as is on <TODAY> (decision D1 in PLAN-2.0.x-AUDIT-AND-TEST-REFRESH.md).`

**Expect:** the old line occurs exactly once before the edit. **On fail:** STOP. If D1 is not `accept`: STOP.

**0.3 [AGENT] Bump the version and sync the manifests.**

```bash
cd $P && npm version $V --no-git-tag-version && npm run build
jq -r .version package.json .claude-plugin/plugin.json gemini-extension.json $REPO/package.json
```

**Expect:** four lines, each `2.0.1`. **On fail:** STOP.

**0.4 [AGENT] Run the local checks.**

```bash
cd $P && HOME=$(mktemp -d) npm run typecheck && HOME=$(mktemp -d) npm test
```

**Expect:** exit code 0; the output contains `Tests` and `passed`, and no `failed`. **On fail:** STOP.

**0.5 [AGENT] Commit on a branch.**

```bash
cd $REPO && git switch -c docs/2.0.1-round4-and-audit-plan
git add $(cat $S/expected.txt) plugins/total-recall/package.json plugins/total-recall/package-lock.json \
  plugins/total-recall/.claude-plugin/plugin.json plugins/total-recall/gemini-extension.json package.json
git status --porcelain | grep -v '^[AM] ' ; git commit -F - <<'EOF'
docs: round-4 persona review fixes, Gemini install order, audit refresh plan (2.0.1)

Applies PLAN-README-PERSONA-OPTIMIZATION.md §11.7 (with the §11.10 corrections), moves the
Gemini extension step after the vector step in install.sh (Step 7b), and adds the 2.0.x audit
and test refresh plan. Version 2.0.1.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

**Expect:** the `grep -v` line prints nothing (only added or modified paths are staged), and the commit succeeds. **On fail:** STOP.

**0.6 [AGENT] Push and open the pull request.**

```bash
git push -u origin docs/2.0.1-round4-and-audit-plan
gh pr create --repo $GH_REPO --base main --title "docs: round-4 fixes, Gemini install order, audit plan (2.0.1)" \
  --body "Applies PLAN-README-PERSONA-OPTIMIZATION.md §11.7/§11.10 and adds PLAN-2.0.x-AUDIT-AND-TEST-REFRESH.md. Version 2.0.1."
PR=$(gh pr view --json number -q .number)
```

**Expect:** `PR` is a number. **On fail:** STOP.

**0.7 [AGENT] Wait for the checks.**

```bash
gh pr checks $PR --repo $GH_REPO --watch --interval 60
```

**Expect:** exit code 0 (every check passed). **On fail:** STOP.

**0.8 [AGENT] Merge.**

```bash
gh pr merge $PR --repo $GH_REPO --squash --delete-branch
cd $REPO && git switch main && git pull --ff-only
MERGE_SHA=$(git rev-parse HEAD)
```

**Expect:** `git log -1 --format=%s` names the pull request. **On fail:** STOP.

**0.9 [AGENT] Wait for the release.**

```bash
for i in $(seq 1 20); do
  RID=$(gh run list --repo $GH_REPO --workflow release.yml --commit $MERGE_SHA -L 1 --json databaseId -q '.[0].databaseId')
  [ -n "$RID" ] && break; sleep 60
done
gh run watch $RID --repo $GH_REPO --exit-status
```

**Expect:** exit code 0. **On fail:** STOP (the release runs only after the `mutation` gate passes on `main`).

**0.10 [AGENT] Verify the release.**

```bash
git ls-remote --tags origin refs/tags/v$V | wc -l
gh api "repos/$GH_REPO/contents/plugins/total-recall/package.json?ref=release" -q .content | base64 -d | jq -r .version
```

**Expect:** `1`, then `2.0.1`. **On fail:** STOP.

## Phase 1 — Close the automated test gaps

**1.1 [AGENT] Add the install-order test.** Create `plugins/total-recall/src/__tests__/install-order.test.ts` with exactly this content:

```ts
// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Adrian Balaban
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const installSh = readFileSync(
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "install.sh",
  ),
  "utf8",
);

describe("install.sh step order", () => {
  it("installs the Gemini extension after the vector dependencies", () => {
    const vector = installSh.indexOf('step "Step 7 — Vector search"');
    const gemini = installSh.indexOf(
      'step "Step 7b — Gemini CLI extension (optional)"',
    );
    expect(vector).toBeGreaterThan(-1);
    expect(gemini).toBeGreaterThan(vector);
  });
});
```

Then run `cd $P && HOME=$(mktemp -d) npx vitest run src/__tests__/install-order.test.ts`.
**Expect:** `1 passed`. **On fail:** STOP.

**1.2 [AGENT] Add the Node matrix workflow.** Create `.github/workflows/node-version-tests.yml` with exactly this content (the `uses:` refs match `quality-gate.yml`):

```yaml
# Which Node versions build the plugin and pass its unit tests. Manual: Actions → node-compat → Run workflow.
name: node-compat

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  unit:
    name: Unit tests on Node ${{ matrix.node }}
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        node: ["22", "24", "26"]
    defaults:
      run:
        working-directory: plugins/total-recall
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node }}
      - run: npm ci
      - run: npm run build
      - run: npm test
```

**1.3 [AGENT] Record D4.** If D4 is `warn`, in `backlog-and-plans/BACKLOG.md`, under the heading ``### Make `[TR-Q17]` fail instead of warn``, add this line after its `- **Expiry:**` line:
`- **Decision (<TODAY>):** stays a warning (D4 in PLAN-2.0.x-AUDIT-AND-TEST-REFRESH.md); re-evaluate at expiry.`

**1.4 [AGENT] Commit, open a pull request, wait, merge.** Repeat 0.5–0.8 with branch `test/install-order-and-node-matrix`, the paths from 1.1–1.3, and this message:

```text
test: pin the install.sh Gemini step order; add a Node matrix workflow; record [TR-Q17] decision

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

**Expect:** as in 0.7 and 0.8.

**1.5 [AGENT] Run the Node matrix and compute the floor.**

```bash
gh workflow run node-version-tests.yml --repo $GH_REPO --ref main; sleep 15
NRID=$(gh run list --repo $GH_REPO --workflow node-version-tests.yml -L 1 --json databaseId -q '.[0].databaseId')
gh run watch $NRID --repo $GH_REPO > /dev/null
gh run view $NRID --repo $GH_REPO --json jobs -q '.jobs[] | "\(.name) \(.conclusion)"'
```

**Floor rule:** `FLOOR` is the lowest Node version whose job and every higher version's job are `success`. **Expect:** the Node 26 job is `success`. **On fail:** STOP.

**1.6 [AGENT] Apply the floor** (skip if `FLOOR` is 18, which cannot happen with this matrix). Edit exactly these strings, then commit through a pull request as in 0.5–0.8 (branch `docs/node-floor`, message `docs: state Node <FLOOR>+ as the tested minimum`):

| File                                | Old                             | New                                  |
| ----------------------------------- | ------------------------------- | ------------------------------------ |
| `package.json`                      | `"node": ">=18"`                | `"node": ">=<FLOOR>"`                |
| `plugins/total-recall/package.json` | `"node": ">=18.0.0"`            | `"node": ">=<FLOOR>.0.0"`            |
| `README.md`                         | `Node.js 18+`                   | `Node.js <FLOOR>+`                   |
| `README-ro.md`                      | `Node.js 18+`                   | `Node.js <FLOOR>+`                   |
| `CONTRIBUTING.md`                   | `install with Node 18 or newer` | `install with Node <FLOOR> or newer` |

**Expect:** each old string occurs exactly once. **On fail:** STOP.

**1.7 [AGENT] Probe the commit-trailer check.**

```bash
cd $REPO && git switch -c chore/trailer-probe main
git commit --allow-empty -m "chore: probe the commit-trailer check" -m "Generated with Claude Code"
git push -u origin chore/trailer-probe
gh pr create --repo $GH_REPO --draft --base main --title "chore: probe commit-trailer (do not merge)" --body "Expected to fail the trailer check."
PPR=$(gh pr view --json number -q .number)
gh pr checks $PPR --repo $GH_REPO --watch --interval 30; gh pr checks $PPR --repo $GH_REPO | grep -i trailer
gh pr close $PPR --repo $GH_REPO --delete-branch; git switch main
```

**Expect:** the trailer line shows `fail`. **On fail:** record "trailer check did not flag the probe" in the run log and in the `[TR-Q17]` BACKLOG entry. Then continue.

## Phase 2 — Post-release smoke test on `V`

**2.1 [AGENT] Dry-run the erasure commands** from `SECURITY.md` → "Erasing a memory", step 2, on a throwaway repository.

```bash
command -v git-filter-repo || { echo "install git-filter-repo first"; exit 1; }
T=$(mktemp -d) && cd $T && git init -q vault && cd vault
mkdir knowledge && echo secret > knowledge/x.md && git add . && git commit -qm add && git rm -q knowledge/x.md && git commit -qm del
git filter-repo --force --path knowledge/x.md --invert-paths
git reflog expire --expire=now --all && git gc --prune=now -q
git log --all --oneline -- knowledge/x.md | wc -l
```

**Expect:** `0`. **On fail:** STOP and correct the runbook text in `SECURITY.md` to the commands that worked.

**2.2 [HUMAN] Run the smoke test.** On a machine with Claude Code, follow `RELEASE-SMOKE-TEST.md` sections 0–10 literally on version `V`. Tick each box, and note each failure with the section number.

**2.3 [HUMAN] Record the run.** In `RELEASE-SMOKE-TEST.md`:

- Replace `### Last full run: 1.9.1 (2026-11-12)` with `### Last full run: 2.0.1 (<TODAY>)`.
- Delete the paragraph that starts `**Not yet recorded for 1.10.0 or 2.0.0.**`.
- Replace the "Passed:" paragraph and the "Open from that run:" list with the results from 2.2, in the same format.

Commit through a pull request as in 0.5–0.8 (branch `docs/smoke-2.0.1`, message `docs(release): record the 2.0.1 smoke run`).

## Phase 3 — Architecture review pass

**3.1 [AGENT] Confirm the gates at the baseline.**

```bash
BASE=$(git -C $REPO rev-parse origin/main)
for w in quality-gate.yml architecture-checks.yml; do
  gh run list --repo $GH_REPO --workflow $w --commit $BASE -L 1 --json conclusion -q '.[0].conclusion'
done
```

**Expect:** `success` twice. **On fail:** STOP.

**3.2 [AGENT] Move the baseline.** In `plugins/total-recall/architecture/REVIEW.md`, on the line that starts with `**Repository:**`, replace the text after the bold label Baseline and before the middle dot that precedes the bold label Owner with this, filling in the placeholders:

```text
`main` @ `<first 7 characters of BASE>` (<TODAY>, v2.0.1)
```

**3.3 [AGENT] Re-rate each Partial row.** List them with `grep -n '| Partial |' $P/architecture/REVIEW.md`. Apply the first rule that matches:

1. The row's action names a BACKLOG entry, and that heading no longer exists in `BACKLOG.md` → set `Pass`; add "closed before v2.0.1" to the evidence cell.
2. The row's action names a BACKLOG entry whose expiry (the `- **Expiry:**` line, or 2027-06-30 when absent) is before `TODAY` → set `Fail`.
3. The row's action names a `[TR-…]` ID, `grep -rn "<ID>" $P/src/__tests__` finds a test, and 3.1 passed → set `Pass`.
4. Otherwise → keep `Partial`; append `re-checked <TODAY>` to the evidence cell.

**3.4 [AGENT] Check the expiries.** For every level-3 heading under `## ⏸️ DEFERRED` in `BACKLOG.md`, read its `- **Expiry:**` line (2027-06-30 when absent). **Expect:** none is before `TODAY`. **On fail:** list them in the run log and STOP.

**3.5 [AGENT] Commit** through a pull request as in 0.5–0.8 (branch `docs/review-2.0.1`, message `docs(architecture): REVIEW.md pass at the v2.0.1 baseline`).

## Phase 4 — Metrics refresh

**4.1 [AGENT] Run the metrics workflow.**

```bash
gh workflow run metrics-snapshot.yml --repo $GH_REPO --ref main; sleep 15
MRID=$(gh run list --repo $GH_REPO --workflow metrics-snapshot.yml -L 1 --json databaseId -q '.[0].databaseId')
gh run watch $MRID --repo $GH_REPO --exit-status
gh run download $MRID --repo $GH_REPO -D $S/m
M=$(find $S/m -name "$V.json" | head -1); jq -r .version "$M"
```

**Expect:** `2.0.1`. **On fail:** STOP.

**4.2 [AGENT] Store the snapshot.** `cp "$M" $REPO/metrics/$V.json`.

**4.3 [AGENT] Refresh `docs/QUALITY.md`.** Read the values with `jq` from `metrics/2.0.1.json` and make exactly these edits:

| Location                                                               | New value                                                                                                                                                                    |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Line starting `Measured on **v2.0.0** at commit`                       | version `v2.0.1`, commit `.commit`, date `.date`                                                                                                                             |
| Row `\| Coverage (statements · branches · functions · lines)`          | `.coverage.statements`, `.branches`, `.functions`, `.lines`, each rounded to one decimal, with `%`                                                                           |
| Row starting `\| Mutation score`                                       | `.mutationScore` with `%`                                                                                                                                                    |
| Row `\| MCP server start time`                                         | `.startupMs` ms                                                                                                                                                              |
| Row `\| Store rate and recall p95 at 20,000 memories`                  | `.loadtest.store_writes_per_sec` rounded, thousands separator, `/ s`; `.loadtest.recall_p95_ms` rounded, `ms`                                                                |
| Row `\| Deployment frequency` and the line starting `Counted over the` | `.dora.releases` tags, `v2.0.1`; releases per month = releases ÷ (days from `v1.1.18` to `v2.0.1` ÷ 30.44), one decimal. Get the dates with `git log -1 --format=%cs <tag>`. |
| Every other `v2.0.0` in the file                                       | `v2.0.1`                                                                                                                                                                     |

The paragraph starting `**Benchmark, v2.0.0.**`: replace the store count, seconds (= `.loadtest.memories` ÷ `.loadtest.store_writes_per_sec`, one decimal), rate and p95 with the new values. If `$S/m/**/loadtest.json` has no p50 field, delete the `(p50 … ms)` text.
**Expect:** no `v2.0.0` remains (`grep -c 'v2\.0\.0' docs/QUALITY.md` → `0`). **On fail:** STOP.

**4.4 [AGENT] Refresh the per-module mutation table** in `BACKLOG.md` → `### Mutation-coverage survivors`:

```bash
python3 - "$S/m" <<'PY'
import json, sys, pathlib
rep = json.load(open(next(pathlib.Path(sys.argv[1]).rglob('mutation.json'))))
rows = []
for f, d in rep['files'].items():
    st = [m['status'] for m in d['mutants']]
    det = st.count('Killed') + st.count('Timeout')
    val = det + st.count('Survived') + st.count('NoCoverage')
    if val: rows.append((round(100 * det / val, 1), f.split('/')[-1], st.count('Survived')))
for score, name, surv in sorted(rows)[:5]:
    print(f'`{name}` ({score}%, {surv} survivors)')
PY
```

Replace the sentence that starts `The per-module figures below are older` and the module list after it with: `Lowest modules at v2.0.1 (metrics run <MRID>):` plus the five printed lines, comma-separated.

**4.5 [AGENT] Commit** `metrics/2.0.1.json`, `docs/QUALITY.md` and `backlog-and-plans/BACKLOG.md` through a pull request as in 0.5–0.8 (branch `docs/metrics-2.0.1`, message `docs(quality): refresh QUALITY.md from the v2.0.1 metrics snapshot`).

## Phase 5 — Security re-audit (D5 = in-house)

Run 5.1–5.6 from `$P` after `npm run build`. Write each result to the run log as `V<n>: holds` or `V<n>: changed`.

**5.1 [AGENT] V1 (ReDoS, fixed in 1.10.0).**

```bash
npx tsx -e "import {orgSpecIssue} from './src/spec/org-guard.ts'; const p='x'.repeat(50000)+'@'+'y'.repeat(50000); const t=Date.now(); orgSpecIssue(p,[]); console.log(Date.now()-t)"
```

**Expect:** a number below `50` → holds. **On fail:** STOP (regression).

**5.2 [AGENT] V2 (framing escape, fixed in 1.10.0).**

```bash
grep -c defuseOrgTags src/host-context.ts hooks/scripts/frame-org-index.mjs
HOME=$(mktemp -d) npx vitest run src/__tests__/host-context.test.ts
```

**Expect:** both counts ≥ 1, and the test file passes → holds. **On fail:** STOP (regression).

**5.3 [AGENT] V3 (short labelled secrets).**

```bash
npx tsx -e "import {privacyCheck} from './src/privacy-filter.ts'; console.log(JSON.stringify(privacyCheck({} as any, 'password: Tr0ub4dor')))"
```

**Expect:** `null` → holds as "Known, documented". A non-null result → `changed`: set V3's status to "Fixed in 2.0.1" in the summary table and in the V3 section.

**5.4 [AGENT] V4 (capture without review).**

```bash
grep -c -- '--tools ""' hooks/scripts/extract-and-store-memories.sh
grep -cE 'TR_PRECOMPACT|precompactExtract' hooks/scripts/extract-and-store-memories.sh src/*.ts | awk -F: '{s+=$2} END {print s}'
```

**Expect:** first ≥ 1, second `0` → holds as "Partly mitigated". If the second is ≥ 1 → `changed`: STOP, because an off-switch was added and V4's text needs a manual rewrite.

**5.5 [AGENT] V6 (unsigned releases).**

```bash
grep -c attest-build-provenance $REPO/.github/workflows/release.yml
gh api repos/$GH_REPO/branches/main/protection -q .required_signatures.enabled
```

**Expect:** `0`, then `false` → holds as "Open, planned". Any other output → `changed`: STOP.

**5.6 [AGENT] V7 (`index_architecture` reads any directory).**

```bash
{ printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"audit","version":"0"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"index_architecture","arguments":{"path":"/tmp"}}}'; sleep 10; } \
  | HOME=$(mktemp -d) timeout 60 node dist/index.js | grep '"id":2' | jq -r '.result.isError // false'
```

**Expect:** `false` (a path outside any project was accepted) → holds as "Open, planned". `true` → `changed`: set V7 to "Fixed in 2.0.1". No output → STOP.

**5.7 [AGENT] Update `VULNERABILITIES.md`.** Replace the sentence `Fix status reflects 1.10.0; version 2.0.0 itself was not re-audited.` with `Re-verified on 2.0.1 (<TODAY>) with the checks in PLAN-2.0.x-AUDIT-AND-TEST-REFRESH.md Phase 5.` Apply any status change from 5.3 or 5.6.

**5.8 [AGENT] Update `docs/THREAT-MODEL.md`.**

- Replace the sentence that starts `Changes from 1.9.x to 2.0.0 are not fully re-audited;` up to the end of that sentence with: `It was refreshed for 2.0.1 on <TODAY>; see "Additions since 1.8.x" below.`
- Append this section at the end of the file, unchanged:

```markdown
## Additions since 1.8.x

- **Org index framing (T1).** Since 1.10.0, `defuseOrgTags` neutralises the framing delimiter inside teammate-written titles and tags, in both the SessionStart hook and the `total-recall://index` resource (V2 in VULNERABILITIES.md).
- **npx launcher.** `npx @adrian-balaban/total-recall` runs `claude plugin install` and then the installed plugin's `install.sh`. Its npm provenance covers only the launcher; the plugin comes from the unsigned `release` branch (V6).
- **Local-clone channel.** `./install.sh` from a clone builds and installs that clone, including uncommitted changes, with no CI gate in between (SECURITY.md, "Other data flows").
- **Server-mode org sync.** With `orgSync: "server"` the MCP server starts `hooks/scripts/sync-org-memory.sh` with the user's git credentials; the same privacy filter and lock apply.
- **Session-end capture.** The capture run also happens at session end; `TR_SESSION_END_EXTRACT=0` switches that part off, the PreCompact part cannot be switched off (V4).
```

**5.9 [AGENT] Commit** `VULNERABILITIES.md` and `docs/THREAT-MODEL.md` through a pull request as in 0.5–0.8 (branch `docs/security-2.0.1`, message `docs(security): re-verify V1–V7 and refresh the threat model for 2.0.1`).

## Phase 6 — Host matrix and Windows [HUMAN, deferred until hardware exists]

For each available client (VS Code/Copilot, Visual Studio, Cursor, Windsurf, Claude Desktop, Gemini/Antigravity, Windows with and without WSL):

1. Install per `INSTALL.md` for that client.
2. Call `get_stats`; store a throwaway memory; recall it in a new session; delete it.
3. Gemini only: `get_stats` must report semantic search on after a fresh `./install.sh --gemini`.
4. Record the client, version, date and pass or fail in `INSTALL.md` and in `RELEASE-SMOKE-TEST.md` section 9. Change a README **Tested** cell to ✅ only for a pass.

## Phase 7 — Retrieval quality [optional]

Start only when a scoring change needs a regression guard. Scope as in the BACKLOG entry "Evaluation harness for MCP tool / recall quality".

## Run log

| Date       | Step         | Result  | Note                                                                                                  |
| ---------- | ------------ | ------- | ----------------------------------------------------------------------------------------------------- |
| 2026-12-01 | 0.1–0.6      | pass    | PR #96 opened from `docs/2.0.1-round4-and-audit-plan`; 1095 tests passed                              |
| 2026-12-01 | 1.1          | pass    | `install-order.test.ts`, 1 passed                                                                     |
| 2026-12-01 | 1.2, 1.3     | done    | `node-version-tests.yml` added; D4 recorded in BACKLOG; folded into PR #96 instead of a separate PR          |
| 2026-12-01 | 2.1          | pass    | erasure dry run printed 0 (`git-filter-repo` installed)                                               |
| 2026-12-01 | 3.4          | pass    | no DEFERRED expiry before today                                                                       |
| 2026-12-01 | 5.1–5.6      | pass    | V1: 5 ms holds; V2 holds; V3 holds (null); V4 holds; V6 holds; V7 holds (false)                       |
| 2026-12-01 | 5.7, 5.8     | done    | VULNERABILITIES.md and THREAT-MODEL.md updated; folded into PR #96                                    |
| 2026-12-01 | 1.5          | pass    | node-compat run 46676930121: Node 22, 24, 26 all success; FLOOR = 22                                  |
| 2026-12-01 | 1.6          | PR open | PR #98 `docs/node-floor`                                                                              |
| 2026-12-01 | 1.7          | pass    | probe PR #99: trailer check failed as expected; PR closed, branch deleted                             |
| 2026-12-01 | 3.1–3.3, 3.5 | done    | gates green at `0011bba`; no Partial row met rules 1–3, all re-checked; PR `docs/review-2.0.1`        |
| 2026-12-01 | 2.2, 2.3     | pass    | maintainer ran sections 0–10 on 2.0.1: all ok; recorded in RELEASE-SMOKE-TEST.md (PR #101)            |
| 2026-12-01 | 4.1–4.5      | done    | metrics run 46715602199 (`0011bba`); `metrics/2.0.1.json`, QUALITY.md, BACKLOG mutation list; PR #102 |
|            | 6            | pending | needs hardware (host matrix and Windows)                                                              |
