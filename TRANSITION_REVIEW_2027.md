# Vision Zero DC: transition evaluation and improvement plan

Assessment date: December 25, 2026. Repository reviewed at `fb7218b` on the
refresh/legislation repair branch. [PR #19](https://github.com/pranava0x0/VisionZeroDC/pull/19)
is open and its CI passed; those changes are not yet merged/deployed. This document
is a strategy proposal, not a new dataset, a compliance finding, or an endorsement.

## Judgment

The project has a useful technical foundation and a plausible public-interest
role. It is not yet ready to substantiate claims about an administration's delivery
or the effectiveness of specific treatments. Its strongest opportunity is a small,
independent record connecting a specific promise to a location, responsible body,
funding decision, delivery evidence, and eventual outcomes.

The transition makes that record timely. The priority should be preserving a
credible starting point and tracking a few commitments well. Larger maps, more
recommendation cards, or additional rankings will not supply the missing delivery
evidence. Keep the static architecture and redirect effort toward provenance,
editorial review, and a tightly scoped delivery pilot.

## What has changed outside the repository

The current date matters: the December 23 announcement below is newer than the
December 22 repair. Do not silently present an announced nominee as a confirmed
agency leader.

- Mayor-elect Janeese Lewis George's December 18 transition release identifies
  resuming delayed bus-priority work, including Florida Avenue, and dangerous-driver
  accountability as early transportation priorities. It also describes a 311
  improvement effort. These are useful initial subjects for monitoring; they are
  transition commitments, not evidence of funding or implementation. The release
  names Wheeler Road/Savannah Street SE as a concern raised by residents.
  [Transition priorities](https://janeesefordctransition.com/2026/12/mayor-elect-janeese-lewis-george-unveils-the-peoples-report-and-her-first-100-day-priorities/)
- The transition announced Kim Lucas for DDOT director on December 23, explicitly
  subject to Council confirmation. Delivery of transit, bicycle connections and
  street-safety work features in the announcement. Track nomination, confirmation
  and actual tenure separately.
  [DDOT director announcement](https://janeesefordctransition.com/2026/12/mayor-elect-janeese-lewis-george-picks-kim-lucas-as-ddot-director/)
- The campaign platform also discusses bus lanes, pedestrian areas, protected
  cycling connections, intersection redesign, STEER and curb space. A campaign
  position belongs in a different evidence class from a transition action, a
  funded agency plan, or an enforceable legal requirement.
  [Transportation platform](https://janeesefordc.com/platform/reliable-transportation-for-all/)
- The Council says swearing-in is January 2, its organizational meeting January 4,
  and the first CP27 legislative meeting January 5. Verify new committee assignments
  after organization; do not carry the July recipient inventory into 2027 as current.
  [Council transition calendar](https://dccouncil.gov/two-year-council-period-concludes-with-two-legislative-meetings-in-two-days/)

These are primary statements of intentions and schedules. They do not establish
that an initiative is feasible, funded, completed or effective. The transition's
listening-tour figures should not be republished as representative citywide survey
estimates without reviewing its recruitment and methodology.

## Product state: what is strong, partial and absent

| Capability | Assessment | Implication |
| --- | --- | --- |
| Lightweight public site | Strong foundation: vanilla frontend, stdlib pipeline, baked files | Preserve low operating cost; no framework or hosting migration needed for the pilot. |
| Crash exploration | Useful screening, with live queries and historical aggregates | Gives leads; incomplete exposure and reporting-lag reconciliation limit comparison claims. |
| Refresh operations | Immediate failure repaired; successful live run; code still in PR #19 | Merge/release is a near-term dependency. Scheduled success is distinct from reviewed publication. |
| Legislative record | Improved in PR #19; implementation evidence remains absent | Separating enacted/effective/applicable is a good pattern to extend. |
| Corridor prioritization | Screening works, but geography and recommendations need repair | Do not issue location-specific prescriptions from the current automatic ordering. |
| ANC workflow | Valuable distribution format; stronger than another dashboard | Require explicit human selection of the proposed action before generating a resolution. |
| Delivery accountability | Mostly links, prose, and future plans | This is the primary product gap. |
| Evaluation of interventions | Not implemented as a credible comparative design | Do not label pre/post counts as treatment effectiveness. |
| Maintenance ownership | Implicit and incomplete | A curated tracker needs a review owner and an affordable cadence. |

## Fix the trust problems first

### 1. Suggestions are turning into prescriptions without enough evidence

The current December 22 file gives cameras first position in 69 of 77 source rows;
52 of 60 rows with crashes also lead with cameras. This is not solely an artifact
of empty rows. The camera score starts at 0.5 plus fatality share, while several
engineering measures compete using mode share (`pipeline/hotspots.py:436`).

All 17 zero-crash rows still have recommendations. A concrete output pairs
`0 traffic death(s) on this corridor` with a camera and `0 KSI concentrated on one
arterial` with a road diet. A zero count is not sufficient evidence for a specific
intervention, nor proof that a place is safe.

More consequentially, `src/anc-logic.js` uses the first suggested intervention in
its concrete request to DDOT. A disclaimer elsewhere does not resolve this
conversion from screening output to a proposed action.

**Fix:** separate observed pattern, candidate treatments, and reviewed action.
Suppress unsupported triggers, show a missing-evidence state, and require the user
or curator to select the action. Review existing infrastructure, street geometry,
accessibility and maintenance needs before making a specific request. Do not just
change camera weights until engineering wins; that would replace one unsupported
ordering with another. Recommendation confidence must reflect evidence relevance,
not merely the number of recorded crashes.

**Acceptance:** zero-data fixtures generate no confident prescription; automatic
rank order cannot populate the final requested intervention without selection;
all exported asks include their evidence and outstanding questions.

### 2. Corridor and ward units need to be explicit

The all-corridor file has 77 source rows but 59 distinct CORRIDORID values. The
previous repair correctly preserved repeated IDs after checking that official
source segments share them. That does not make 77 rows equivalent to 77 independent
whole corridors. Repeated whole-corridor length attributes can also be misleading
if summed across segments; verify the length definition before exposing totals.

`fetch_corridors` retains only the longest geometry path in a multipart feature.
The join then works on that retained path. Audit whether discarded parts affect
coverage; do not create connecting lines between disjoint paths when fixing it.

Ward membership is inferred from wards accounting for at least 10% of a source
row's joined crashes (`_ward_list`). It is not a geometric corridor/ward
intersection. The ANC selector then ranks full-corridor KSI for corridors associated
with a ward; its comment describes this as the ward's burden. These are different
measurements. A corridor can pass through a ward whose crash share is small, and
a cross-ward corridor's complete KSI total is not a ward-local KSI total.

**Fix:** retain source feature IDs and paths, define a documented logical-corridor
aggregation, and separately compute corridor-by-ward measures or clearly label
whole-corridor totals. Keep historical mappings for reproducibility. Compare
25 m joins against a small set of ground-truthed intersections and parallel roads.

**Acceptance:** multipart, cross-ward, shared-ID and intersection tie fixtures;
geometry-derived membership where claimed; no repeated length summing; counts are
conserved through aggregation and displayed with the right geographic unit.

### 3. Create a transition baseline without manufacturing an administration effect

The local snapshot has a December 22 capture and incomplete 2026 coverage. Its
32 deaths in 2026 are preliminary open-data counts, not a final annual figure or
an incoming-administration baseline ready for causal comparison. Preserve the
capture and its caveats; create a later reviewed full-year release separately.

The official DDOT dashboard already reports its data-update date, latest crash
record and comparison lag. Use it as a reconciliation partner and link it. This
project should document why its series differs rather than present a competing
number as more definitive.
[Official dashboard](https://dcvisionzero.github.io/Crash-Injury-Dashboard/)

**Fix:** store source-fetched time, generated time, latest covered event date,
publication date and reporting-maturity status separately. Do not refresh capture
dates from indefinitely cached responses. Keep a revision log for historical
changes. Compare equal elapsed periods, show revision sensitivity, and separate
raw crash data from curated official counts. Replace the unsupported implication
that per-square-mile counts measure an individual's relative safety; they measure
spatial concentration. Population rates also do not measure traveler exposure.

For the first 100 days, measure actions and delivery milestones. Crash outcomes
will be lagging and noisy. A project designed or funded before January 2 may be
built later; tag inherited commitments and the decisions each administration
actually controls. Include completed improvements and favorable outcomes when
supported, using the same evidence standard as delays.

### 4. Make maintenance a first-class operating task

The weekly job rebuilds three files and opens a PR. It does not keep legal status,
project delivery, meeting dates, campaign statements or officeholders current.
The 169-day publishing gap demonstrated why successful extraction is not the
same as a current public product.

**Fix:** a release manifest with source coverage, validation result, latest reviewed
publication and pending refresh PR age; a named reviewer; an issue/alert for missed
publication; and review dates per claim. Check monthly contacts and quarterly
editorial inventories initially, with event-driven reviews for legislation and
appointments. These are proposed cadences, not claims about current automation.

Restrict manual deployment to `main`: `deploy.yml` currently excludes pull-request
events but allows workflow_dispatch on another branch to reach deployment. Test
and deploy should be separate permissions/conditions, so branch validation cannot
publish a preview as production by accident. Review artifact contents and Action
runtime versions in the same operational pass.

## Choose a clear product direction

| Option | Benefit | Cost or limitation | Recommendation |
| --- | --- | --- | --- |
| Polish the crash atlas | Faster exploration and less map duplication | Much overlaps the existing official dashboard; does not prove delivery | Necessary supporting work, not the main next phase. |
| Add broad novel analyses first | Potentially interesting findings | High source/causal/methodology burden; easy to overstate | Defer most until basic trust and review processes work. |
| Build a small commitment-to-delivery record | Directly useful during transition, oversight and budgeting | Requires editorial maintenance and evidence collection | Lead with a 5–10 commitment pilot. |

The recommended unit is one specific obligation or promise, not a politician's
composite score. Each record should capture:

- Original source and exact claim, source type, capture and review dates.
- Whether it is an inherited legal duty, a campaign position, a transition pledge,
  an adopted agency plan, or a new administrative commitment.
- Location and responsible institution; people/roles with dated terms, not a
  permanent name attached to an office.
- Announced milestone and actual deadline, if one exists. A suggested review date
  must never become an invented government deadline.
- Funding stage, design/procurement/construction stage, latest delivery evidence,
  uncertainty and next verification step.
- The action a reader can reasonably take, its recipient and the evidence packet.

Keep delivery stage, evidence strength and outcome assessment in separate fields.
A press release is evidence of an announcement. A budget appropriation is not an
expenditure. A contract award is not an installed treatment. A closed 311 case is
not sufficient proof of resolution. Lack of public evidence should display as
unknown or not publicly documented, not automatically failed or noncompliant.

This is a proposed data contract for review; it is not a schema change to implement
silently across the existing pipeline, UI and tests.

## The most useful initial features

### A. A small transition delivery page

Start with three verifiable strands: Florida Avenue bus-priority restart, dangerous-
intersection work, and the 311 resolution effort. Add specific STEER delivery
questions only after verifying responsible agencies and administrative milestones.
The mayor's platform gives leads for additional records, not a ready-made scorecard.

A record should answer: what was said, what stage is it at, what evidence would
establish the next stage, and who can provide it? Include a chronological source
history so later revisions cannot erase the original statement. Pilot review
should explicitly mark sources unavailable or contradictory.

### B. A delivery evidence page for a small corridor/intersection sample

Start with five sites selected using documented criteria: a mix of high-injury
locations, inherited projects and transition-named locations. Review project IDs,
plans, dated public records and appropriately verified field evidence. Sample
selection must not be represented as citywide prevalence.

The existing DDOT memo surface already includes post-crash follow-up. Inspect
what it supplies before proposing another memo scraper. The useful addition is
linking follow-up to an independently reviewed delivery timeline, not claiming
that nobody else tracks it.
[DDOT fatal-crash memos](https://dcvisionzero.github.io/Crash-Injury-Dashboard/memo/)

### C. A reviewed ANC and oversight packet

Reuse the existing brief generator. Add evidence cutoff, specific project/milestone,
reviewed question, named institutional recipient, and a requested response date
chosen by the author. Clearly distinguish that requested date from a statutory
one. Offer a briefing question as the default until a treatment has been reviewed.
No outbound email automation is needed.

### D. One atlas with corridor links

Use the existing MAPS_PLAN direction: a severity-focused overview, corridor/record
drill-down, consistent geographic labels and shareable links. Keep exact matches
and display caps visible. The code orders crash fetches by OBJECTID and limits the
rendered set to 5,000; that view must not be interpreted as an unbiased spatial
sample. Compute aggregate view totals separately from drawn records when needed.
Do not hide property-damage-only data; make it available through filters.

## Reorder the older roadmap

The July plan puts 311-to-later-crash findings first and memo delivery last. For
this transition, reverse the emphasis: deliver a small traceable record of actions
first, then ask more ambitious analytical questions.

- **311:** closure quality and documented response are the initial questions.
  A later nearby crash does not establish agency fault. Requests are self-selected;
  reporting propensity, baseline traffic, location accuracy, repeat submissions,
  intervention timing and unequal observation windows complicate comparisons.
  Use corridor aggregates and privacy safeguards; do not publish personal reports.
- **Cameras:** reconcile installation/activation dates, enough observation time,
  comparison locations, seasonality and regression to the mean before claiming
  effectiveness. First month with tickets is only a proxy, not proven activation.
- **Enforcement:** spatial ticket/crash mismatch can reflect traffic exposure,
  enforcement type and jurisdiction. Counts alone do not establish misplaced
  enforcement or unequal burdens. Do not infer individual drivers or debts.
- **Schools:** prefer coverage and implementation review before small age/location
  crash breakdowns. Any legal-compliance claim needs current codified authority,
  applicability and verified evidence, not just the original act's summary.

Remove unverified claims in PLAN.md that these joins are unique to this project.
Novelty is not an acceptance criterion; a reproducible, useful answer is.

## Proposed delivery sequence and acceptance gates

These are suggested work blocks, not promised calendar estimates. Each is a small
reviewable change. Stop at the stated sample rather than expanding the research.

| Block | Deliverable | Exit criterion |
| --- | --- | --- |
| 1. Release and trust | Review/merge PR #19; remove unsupported prescriptions; clarify ward/corridor units; 2027 date handling | Published snapshot matches reviewed release; zero-data cases cannot write an ANC treatment request; shared links still work. |
| 2. Baseline and provenance | Immutable transition release, covered-through date, revision log, publication-health signal | A reviewer can reproduce source capture and distinguish data revisions from new events. |
| 3. Commitment pilot | 5–10 source-checked records with owners, source types and staged evidence | Every claim has an accountable review owner; unknowns stay visible; no guessed deadlines or officials. |
| 4. Evidence pilot | Five corridor/intersection delivery timelines | Every stage is source-supported; unresolved conflicts are exposed; achievements and delays follow the same standard. |
| 5. Practical output | One-page ANC/oversight brief from reviewed records | A reader can verify the evidence, identify the recipient and ask one precise question without editing site code. |
| 6. Expand selectively | One validated 311 or intervention-evaluation question | Source feasibility, privacy and comparison design established before a citywide pull. |

For the near-term transition window: archive commitments and inherited projects
before taking office. After January 4, verify Council assignments. During the first
100 days, update delivery evidence and publish a small reviewed account of progress
and gaps. Schedule outcome evaluation only after coverage and reporting maturity
support it. Do not invent hearing dates from the generic oversight season.

## How to judge whether this is worth maintaining

Proposed success criteria for the pilot:

1. Every published commitment has a source, source class, owner and review date.
2. No broken/unsupported claim is concealed by a generic verification badge.
3. A commissioner or resident can produce a defensible briefing question in under
   five minutes; verify this with a small consent-based usability test.
4. A reviewer can maintain the 5–10 records within an agreed weekly time budget.
   Measure the actual time before expanding; if it is too large, reduce scope.
5. Public evidence distinguishes announcements, funding and delivery; review
   requests/agency responses are recorded without calling silence an admission.
6. The site produces an auditable correction when the source changes.

The pilot is unsuccessful if it becomes a second manually maintained citywide
project database without reliable updates, or if “accountability” amounts to
unsourced red/green judgments. Keep the unit small enough to sustain.

## Scope of this evaluation

Reviewed the roughly 6,220 tracked Python/JS/HTML lines selectively through mechanism
searches and targeted reads, existing data and prior verification results, current
PR status, and a bounded set of primary transition/Council/DDOT sources. New counts
above were computed directly from the December 22 baked files. No production
changes, additional raw-data pulls, recommendation retuning, new schema, outbound
contact or deployment occurred. No new browser/performance sweep was needed for
this documentation-only evaluation. The previous 108-test result is historical
validation of PR #19, not a test of these proposed features.
