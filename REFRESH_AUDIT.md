# Refresh audit — 2026-12-22

Follow-up: the repair branch restores PR creation, imports the successful December
22 refresh, and corrects insurance/2016 legislation and Council-period dates. See
ISSUES.md for execution results. Findings below preserve the original audit state.

The site needs an operational and editorial refresh before more features. The
published crash snapshot is 169 days old. The pipeline still works: the latest
scheduled run rebuilt and validated new data, pushed a branch, then failed to open
its pull request. Several hand-curated policy records are independently stale.

## Scope and repository state

- The local workspace was empty. Cloned `pranava0x0/VisionZeroDC`; local `main`
  matches `origin/main` at `f4fe1de` (2026-07-10).
- No open PRs or issues were returned by `gh pr list` / `gh issue list`.
- Production returned HTTP 200 for all five HTML pages and `crash-summary.json`;
  their bytes matched local main. Deployment is serving the committed snapshot.
- Reviewed the two Python pipelines, frontend/data consumers, workflows, project
  guidance, backlog/plans, recent PR review comments, and data provenance.
- Used bounded official-source checks and existing remote snapshots rather than
  re-downloading roughly 95,000 crash records.
- This audit changes documentation only. It does not merge data, publish policy
  changes, alter repository permissions, or deploy the site.

## 1. P0 — Restore refresh PR creation and recover the existing data

**Evidence:** all 27 scheduled runs listed from June 22 through December 21 have
failure conclusions. This does not establish that every run had the same cause.
The latest run's rebuild and validation steps succeeded. Its final error was:

`GitHub Actions is not permitted to create or approve pull requests (createPullRequest)`

The repository workflow-permissions API returns
`can_approve_pull_request_reviews: false`. YAML already grants `contents: write`
and `pull-requests: write`, so adding the same YAML permissions will not resolve
the repository-level restriction.

- [Failed run and job](https://github.com/pranava0x0/VisionZeroDC/actions/runs/50874076565/job/157028253381)
- Recovery candidate: remote branch `data-refresh/2026-12-21`, commit `c58ca85`.
- Files: `.github/workflows/refresh-data.yml`, `DEPLOYMENT.md`, `README.md`.

**Next:** review the repository Actions setting that allows automated PR creation,
then open/review the existing branch instead of fetching everything again. Keep
human data review and the test gate. Under the current documented GitHub behavior,
PRs created with `GITHUB_TOKEN` can create CI runs that require a writer's approval;
document and verify that step before describing the flow as fully automatic.
[GitHub workflow-trigger documentation](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)

**Acceptance:** a manual refresh creates a PR; its complete JS/Python checks run;
same-day reruns leave an existing PR intact; merge/deployment is a separate review
step. Add an explicit failure summary with the setting link and recovery branch,
so another quarter of failed runs cannot look like healthy refresh automation.

## 2. P0 — Replace the July crash and corridor snapshots together

| Measure | Published July 6 snapshot | December 21 recovery branch |
| --- | ---: | ---: |
| 2026 reported crashes | 8,836 | 17,193 |
| 2026 people killed | 18 | 32 |
| 2026 people seriously injured | 149 | 301 |
| Crashes fetched for the 2022-present corridor analysis | 86,929 | 95,320 |
| Crashes assigned to HIN corridors | 29,589 | 32,546 |
| Georgia Ave NW KSI | 55 | 62 |

These are police-reported open-data counts, not reconciled DDOT totals. The newer
2026 figures cover more of the year and may include historical corrections; this
table is not a same-period trend comparison. The recovery branch's top five
corridors are Georgia Ave NW, Connecticut Ave NW, Alabama Ave SE, 14th St NW,
and Benning Rd NE. The published top five instead include New York Ave NE.

**Files:** `data/crash-summary.json`, `data/hin-corridors.json`,
`data/hotspots.geojson`. Review them as one refresh because the landing page, map
ward rates, corridor profiles, and ANC resolution drafts consume them together.

**Acceptance:** reconcile citywide/ward/year sums, inspect changed rankings and
coverage, check dates/IDs/coordinates from raw records as needed, and verify all
three files describe the same capture period. Existing tests pass on the recovery
branch, but they do not complete this editorial/data review.

## 3. P1 — Correct the insurance bill and year-end legislative context

`data/bills.json` still labels B26-0057 as `introduced`, with an unverified-status
badge. The official Law Library now identifies it as **D.C. Law 26-155, Motor
Vehicle Insurance Modernization Amendment Act of 2026**, and explicitly references
Bill 26-57. The introduction-stage description is obsolete even with that badge.
[Official enacted law](https://code.dccouncil.gov/us/dc/council/laws/26-155)

PR #16's inline review already flagged the passed status; the merged data still
contains it. PR #15's separate missing-plan prerequisite comment is now resolved
by the presence of `PLAN.md` and `PERF.md` on main.
[PR #16 review comments](https://github.com/pranava0x0/VisionZeroDC/pull/16)

Both `bills.json` and `pitch-targets.json` also call Council Period 26
“Jan 2 – Dec 31, 2026.” The Council states that it began January 2, 2025 and ends
January 2, 2027; the next period is imminent.
[Council explanation and exact dates](https://dccouncil.gov/council-kicks-off-legislative-prime-time-as-year-end-deadline-looms/)

**Next:** move/link the insurance measure into the enacted-law inventory, verify
effective/applicability dates separately, update its campaign framing and lineage,
recheck the remaining proposals, and refresh recipients/calendars for CP27 when
official assignments are published. Do not guess incoming chairs or meetings.

The committee-list URL ending in `period-25` currently serves a page titled
“Committees for Council Period 26”; its path alone is not evidence of a dead link.
[Current Council page](https://dccouncil.gov/committees-for-council-period-25/)

## 4. P1 — Reassess the recommendation ranking before expanding it

In the published all-corridor inventory, automated speed cameras are the first
recommendation on **70 of 77** corridors; on the recovery branch, **69 of 77**.
`pipeline/hotspots.py:436` assigns cameras a base score of 0.5 plus fatality share,
while pedestrian and bicycle measures compete using mode shares. The source data
does not establish existing camera coverage or site-specific feasibility.

This is an editorial/model concern against CLAUDE.md's engineering-first and
non-default-enforcement principles, not a claim that cameras are ineffective.
The ANC draft uses the first recommendation in its concrete request, so ranking
has consequences beyond card order (`src/anc-logic.js`).

**Next:** review the rule in prose before changing weights. Distinguish screening
relevance from a recommended first action; consider existing infrastructure,
street geometry, and enforcement burden. Do not silently retune policy in a data
refresh. Add branch/boundary/missing-input tests for whichever rule is agreed.

## 5. P1 — Make freshness visible wherever people use the data

Only the landing page applies an explicit age threshold: `landing.js:300` marks
the snapshot stale after 45 days. Other pages can show dates or period labels
without an equivalent age warning, including ANC-generated material. The live
crash map and baked ward-rate panel can therefore describe different captures.

**Next:** show capture age and coverage period beside each dependent view and in
the printable ANC draft. Distinguish live map results from baked rates. Give bills,
contacts, and calendars review dates instead of implying the weekly crash job
refreshes them. A missed weekly refresh should become visible before day 46.

## 6. P1 — Strengthen pipeline completeness and provenance checks

- `snapshot.fetch_json` reuses cache entries indefinitely, but each `build` stamps
  the current time as `captured_at`. A cached rebuild can look freshly sourced.
  Preserve source-fetch time separately from build time; do not change dates alone.
- The Python HTTP helper has a timeout but no retry/backoff for 429/5xx, unlike
  the frontend. Cache files overwrite prior responses rather than preserving
  append-only captures. Failures currently stop writing, which is preferable to
  silently substituting missing data.
- Snapshot sanity is chiefly an all-time >100,000 crash check; corridor sanity is
  a nonempty result and top KSI >=10. Neither establishes complete pagination or
  plausible changes in each ward/year/corridor.
- `fetch_crashes` pages by mutable `OBJECTID` offsets without a source-count
  reconciliation or duplicate-ID gate. Source changes during a pull could affect
  completeness; no such corruption was established in this audit.
- `_where_for` has a lower date bound, not an as-of upper bound. Explicitly reject
  or flag future source dates, and validate raw geometry against the expected area.

**Acceptance:** fixture tests for truncated pagination, duplicate IDs, future dates,
missing fields, out-of-area points, transient failures, and cached timestamps;
stage and validate the complete output set before replacing canonical files.
The refresh workflow currently runs only the hotspot JS file, not the full JS
suite, before attempting its PR. Align that gate with the full suite.

## 7. P2 — Refresh selectors and prepare the 2027 rollover

`app.js:49` and `map.html:88` offer just five violation months, the newest February
2026. January 2026 and December 2025 count probes returned valid results. The
2026 service's top-level layer list omitted the month layers, but direct queries
worked: do not remove working endpoints based on catalog metadata alone.

Discover later months with one small probe per candidate and publish only verified
sources. Prefer a single checked source manifest over separately maintained JS
and HTML lists. Avoid equating “not offered” with “no violations.”

The date vocabulary is fixed at 2024/2025/2026/all in the pipeline, JS logic and
HTML. The annual scorecard advances automatically but a 2027 map option will not.
`hotspots.js:205` hardcodes “Crashes (2022–2026).” Add a year-boundary test and derive
labels/options from capture metadata while preserving old share URLs.

## 8. P2 — Refresh hand-curated evidence and denominators

| Inventory | Capture date | Refresh work |
| --- | --- | --- |
| Recommendations (6) | June 19 | Recompute frozen numeric evidence claims and align location suggestions with refreshed corridors. |
| Countermeasures (7) | June 7 | Check cited effect sizes and scope; verification flags are true but there are no per-item verification dates. |
| Organizations (10) | June 7 | Recheck campaign priorities and links; distinguish historical campaigns from current asks. |
| Enacted-law inventory (6) | June 22 | Add verified newer enactments; separate legal requirements from delivery evidence. |
| Pending/proposed items (3) | July 9 | Resolve enacted insurance measure, verify remaining proposal identifiers/statuses. |
| Pitch targets (11) | July 9 | Recheck contacts, current campaigns and 2027 meetings after official publication. |
| Ward population | June 8 capture; ~2022 vintage | Replace secondary compilation with boundary-consistent authoritative ward counts when obtained. |

The weekly job regenerates only three crash/corridor files. It does not maintain
the other inventories. The population-source limitation is already acknowledged
in ISSUES.md; rerunning `snapshot.py` does not fix it. Preserve the denominator
vintage and limitations until a verified replacement exists.

Open-data and DDOT curated death totals still need reconciliation, as the backlog
already notes. The scorecard's baseline is 2015–2019 (39 open-data deaths/year),
while its caveat describes using a settled 2020–2024 window; explain which metric
uses each window and resolve the known early-year anomaly before presenting
headline percentage changes as an official accountability comparison.

## 9. P2 — Update Actions and reconcile plans with shipped behavior

The latest run warns that `actions/checkout@v4` and `actions/setup-python@v5`
target deprecated Node 20 and are being forced onto Node 24. Update action majors
after checking the project's advisory index and official release notes; also
review the deploy workflow's setup-node/Pages actions. This is maintenance debt,
not the cause of the demonstrated PR failure. There is no npm or pip dependency
manifest: frontend libraries are SRI-pinned CDN assets, Python uses stdlib.
[Checkout changelog](https://github.com/actions/checkout/blob/main/CHANGELOG.md)
[Setup Python releases](https://github.com/actions/setup-python/releases)

`MAPS_PLAN.md` is a plan, not a shipped overhaul: the shared map-style module,
severity-first citywide aggregation, and single-map/corridor deep-link funnel
are absent. Existing canvas rendering and the 5,000-feature limit already ship;
do not count those as new work. `PERF.md` contains asset/DOM checks but no actual
Lighthouse LCP/TBT/CLS baseline.

`AGENTS.md` still says the project starts with documentation only; CLAUDE.md has
similarly historical suggested structure. BACKLOG.md both celebrates refresh
automation and retains a stale “cadence still open” note. Update these descriptions
alongside the operational repair, and record which milestones are still deferred.
The 311, camera evaluation, enforcement mismatch, memo audit, school analysis and
pitch-kit pipelines remain future work rather than existing datasets to refresh.

## Recommended delivery order

1. **Restore weekly delivery:** repair the PR permission path, review the already
   generated December snapshot, run full checks, then merge/deploy through review.
2. **Correct public policy facts:** insurance law/status, Council-period dates,
   evidence claims and dated campaign/calendar copy.
3. **Prevent recurrence:** freshness presentation, fetch/build timestamps,
   pipeline completeness checks, full refresh validation and 2027 selectors.
4. **Review policy rules and denominators:** camera ranking, baseline
   reconciliation, authoritative population and exposure limitations.
5. **Resume feature work:** measure actual browser performance, then implement the
   maps plan and the novel analyses as separate scoped changes.

## Verification results and limits

- `node --test`: **80/80 passed** on main and in an isolated archive of the
  December 21 recovery branch.
- `python3 tests/test_snapshot.py`: **11/11 passed** on both.
- `python3 tests/test_hotspots_pipeline.py`: **11/11 passed** on both.
- `unittest discover` discovers zero tests here; use the explicit scripts above.
- Production HTTP/content checks: all five HTML pages and crash summary passed.
- Official crash/HIN metadata probes succeeded; selected violation count queries
  succeeded. Law status and Council dates checked against official sources.
- No new browser/viewport walkthrough or Lighthouse run was performed. Existing
  PERF/UAT claims have not been re-certified. No exhaustive source-link audit,
  live full raw-data pull, vulnerability audit, or DDOT-total reconciliation was
  performed. Passing unit tests establish logic/schema checks, not current policy
  truth, complete source coverage, or a clean browser console.
