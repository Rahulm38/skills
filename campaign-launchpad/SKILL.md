---
name: campaign-launchpad
description: Build an Excel campaign workbook for a product or feature launch, lifecycle campaign, or relaunch. Turn a brief and any previous campaign plans or results into audiences, exclusions, channel assets and copy, version-specific journeys, rollout and testing, measurement, and next actions.
---

# Campaign Launchpad

Build one `<campaign>-launch-plan.xlsx` that a marketing, product, or operations team can use to review and run a campaign. For market entry and channel strategy, use `gtm-strategy`. For release readiness and release communications, use `launch-plan`.

## 1. Establish the campaign brief

Read the supplied brief, product requirements, previous campaign plans and results, audience counts, event catalog, channel specs, and brand guidelines. Ask only for missing inputs that materially change the campaign. Start with the objective, intended audience, conversion action, and launch timing. Confirm eligibility, channel permissions, version availability, and rollout constraints when they affect delivery.

Draft the **Brief & Learnings** sheet first. Record confirmed facts, assumptions, and open questions with source references. For each useful prior campaign, capture the audience, channel, period, result and denominator when available, then record what to **Keep**, **Change**, or **Retire** and why. Compare like-for-like reporting windows and definitions. Mark unavailable evidence explicitly. If there is no prior campaign, record that and define how the first rollout will establish a baseline.

Show or summarize the consequential assumptions for review when their resolution changes the recommendation. Produce a usable draft when planning can proceed. Give each unresolved delivery dependency an action and identify which audience, asset, or rollout phase it blocks.

## 2. Build the eight sheets

Use stable IDs such as `AUD-01`, `ASSET-01`, and `QA-01` across sheets. Include a source and date or section for factual rows. Use numeric cells for known counts and measurable targets. Leave unknown counts, event keys, URLs, and owners blank and record the follow-up in **Decisions & Actions**. Label proposed dates, targets, and rules as proposals.

| Sheet | Columns | What to produce |
|---|---|---|
| Brief & Learnings | ID, Topic, Evidence status, Previous campaign, Current plan, Keep / Change / Retire, Source, Open question | Objective, conversion, rollout context, assumptions, and historical decisions. |
| Audiences | Audience ID, Segment, Priority, Size, Eligibility, Targeting filter, Trigger & timing, Channel, Exit rule, Source | One row per usable cohort. Describe the filter in plain language and supply exact platform syntax when confirmed. |
| Exclusions | Rule ID, Applies to, Suppression rule, Reason, Release condition, Source | Consent, eligibility, existing conversion, overlapping campaigns, and other relevant suppressions. Name exclusions explicitly even when they are inherited. |
| Journey & Events | Step ID, Audience ID, Journey step, Platform / version, Entry condition, Destination, Event key, Attributes, Verification status, Source | Map campaign touch through conversion or exit. Cover alternate paths and missing telemetry where they change the plan. |
| Assets & Copy | Asset ID, Audience ID, Channel & placement, Variant, Send moment, Headline, Body, CTA, Destination, Personalization default, Frequency cap, Status, Source | One row per audience, channel, and meaningful variant. Supply usable copy and link behavior for each. |
| Rollout & QA | Check ID, Phase, Type, Audience / asset IDs, Owner, Timing, Setup or test, Pass criterion, Pause / recovery action, Status, Source | Campaign setup, test cases, rollout gates, decision owners, timing and recovery. |
| Measurement | Metric ID, Metric, Definition, Population, Baseline, Target, Window, Source, Cadence, Decision rule | Primary conversion, channel metrics, funnel steps and guardrails. Record measurement gaps and proxies in the relevant row. |
| Decisions & Actions | ID, Type, Item, Options / next action, Owner, Due, Blocks, Status, Source | Log actual decisions and assigned actions. Put unresolved questions with a proposed decision owner when one is known. |

### Make the plan executable

- **Audiences.** Consider education, high-intent conversion, and drop-off recovery. Use each when the objective and available data support it. Resolve overlapping eligibility with a priority order and entry and exit rules. Define refresh timing and cross-channel suppression. Keep a baseline only where the audience definition and metric match.
- **Versions.** If availability differs by product version, platform, tier, or feature flag, write separate journey and asset rows for supported and unsupported cases. Specify the exact supported route once verified. For unsupported users, use an approved update path, alternate destination, or suppression. Test each applicable branch. For a relaunch, use what changed from the previous release to decide who needs new education, revised copy, or no outreach.
- **Assets.** Follow the supplied brand and channel specs. Match the message to the audience's trigger and the CTA to its destination. Include a working default for each personalization field. Draft timing, cooldown, and caps based on campaign needs and known channel constraints.
- **Rollout.** Specify audience allocation, duration, pass criteria, and the decision to expand, pause, or roll back. Test eligible and excluded audiences, post-conversion suppression, links, versions, personalization defaults, and conversion instrumentation wherever applicable. Use a holdout or experiment when the campaign needs an incremental impact estimate and the design supports one. Record the allocation and decision window.
- **Measurement.** Define the numerator, denominator, attribution window, and source for each rate. Keep baseline actuals and proposed targets distinct. For an experiment, distinguish incremental lift from channel attribution and use equivalent observation windows.

## 3. Export and check the workbook

Use the workspace's spreadsheet tools or [the workbook renderer](scripts/render_workbook.py) with Python and `openpyxl` installed. The renderer accepts a JSON object with `title` and `sheets`. Supply the eight sheets above in order as `{ "name": ..., "headers": [...], "rows": [...] }`. Each row is a list of cell values in header order. Use JSON `null` for a blank, and submit data as values. Use an empty `rows` list when a sheet has no applicable records and record the reason in **Brief & Learnings**.

```sh
python3 /path/to/campaign-launchpad/scripts/render_workbook.py plan.json campaign-launch-plan.xlsx
```

Keep one filterable worksheet per table with a title, frozen headers, and wrapped text. Open the saved workbook and verify the sheet order, readability, audience and asset ID references, supported and unsupported routes, and a concrete next action for each blocking gap. Return the Excel file and a short summary of any inputs still needed. If the environment cannot generate a workbook, return the eight tables in order in a grid that can be pasted into a spreadsheet.

For a completed workbook with fictional data, see the [checklist launch example](https://rahulm38.github.io/skills/examples/campaign-launchpad-demo.xlsx).
