# Bicycle Ops — Phased Development PRD

**Version:** 1.0 · **Planning date:** 28 November 2026 · **Delivery lead:** Anti Gravity / Pandey, to confirm actual ownership · **Total: 20 phases**

This is the master development PRD for the unfinished, incompletely verified and requested work discussed across this chat. It supersedes the meeting-only PRD as the delivery index. The meeting requirements remain preserved and mapped; the meeting is one source, not the product name or the full scope.

The aim is a complete, meaningful Bicycle Ops experience: easy for staff with little technical familiarity, consistent across phone and web, and linked to the stock, money, learning and service processes they actually operate. A new dashboard alone is not a complete redesign. Each included screen, field, line of copy, button and state needs a purpose.

**This document does not certify that every item is absent.** Some capabilities exist in source or a cached live walkthrough, some are prototypes, and some are historical control gaps. Actual current Anti Gravity work, the deployed commit and accepted fixes must be reconciled in Phase 01. Reuse working features; develop only the confirmed residual gap. No phase completion or development percentage is invented here.

**Implementation boundary:** UI/UX can be refined while preserving behavior. Every change to stock posting, approval timing, permissions, imports, allocations, grading, authentication, automation or integrations is separately labelled and requires an explicit explanation of current→proposed behavior, impact and owner approval before code changes. Workflow answers establish design intent; they do not silently approve backend implementation. This deliverable changes no application code, production data, real access grants or external messages.

## Read and use this package

1. Read this master and [Phase 01](phases/01-baseline-reconciliation-and-delivery-register.md). Match actual deployed work before estimating or rebuilding.
2. Give Anti Gravity one [phase file](#the-20-phases) at a time, along with its dependencies, source register and selected design. A phase is a bounded delivery package, not necessarily one PR or a strictly serial calendar stage.
3. Update the [phase tracker](Phase-Tracker.md) and [work-item register](Work-item-register.json) with the actual task, owner, branch/PR, deployed build, blocker and acceptance evidence. See the [developer handoff protocol](Anti-Gravity-Handoff.md).
4. Use [route ownership](Route-Phase-Coverage.md), [feature disposition](Feature-Capability-Disposition.md), [ticket disposition](Ticket-Disposition.md), [retained meeting requirements](Retained-Requirements.md) and [cross-app appendix](Learning-Access-and-Cross-App-Appendix.md) to ensure nothing visible is silently omitted.

## The 20 phases

Phase 01 and Phase 20 are included in the total of 20. Deferred Attendance/GST work is not an unnumbered extra phase. The route count is ownership coverage, not a count of missing features or completed designs.

| Phase | Delivery scope | Primary route entries | Work items | Depends on |
| --- | --- | --- | --- | --- |
| [01](phases/01-baseline-reconciliation-and-delivery-register.md) | Baseline reconciliation and delivery register | 0 | 4 | None |
| [02](phases/02-shared-responsive-ui-login-and-navigation.md) | Shared responsive UI, login and navigation | 1 | 5 | P01 |
| [03](phases/03-roles-responsibilities-and-data-scopes.md) | Roles, responsibilities and data scopes | 7 | 5 | P01 |
| [04](phases/04-my-work-approvals-and-notifications.md) | My Work, approvals and notifications | 8 | 6 | P01, P02, P03 |
| [05](phases/05-catalog-stock-locations-bins-and-barcodes.md) | Catalog, stock, locations, bins and barcodes | 21 | 8 | P01, P02, P03 |
| [06](phases/06-purchasing-replenishment-and-vendors.md) | Purchasing, replenishment and vendors | 9 | 7 | P01, P02, P03, P05 |
| [07](phases/07-inbound-and-physical-receipt.md) | Inbound and physical receipt | 4 | 8 | P01, P02, P03, P05, P06 |
| [08](phases/08-stock-transfers-and-movement-documents.md) | Stock transfers and movement documents | 3 | 7 | P01, P02, P03, P05 |
| [09](phases/09-stock-audit-and-reconciliation.md) | Stock audit and reconciliation | 5 | 6 | P01, P02, P03, P05 |
| [10](phases/10-assembly-and-vendor-issues.md) | Assembly and vendor issues | 4 | 5 | P01, P02, P03, P05 |
| [11](phases/11-outbound-prebooking-and-deliveries.md) | Outbound, prebooking and deliveries | 14 | 11 | P01, P02, P03, P05, P08 |
| [12](phases/12-returns-secondhand-stock-and-complaints.md) | Returns, secondhand stock and complaints | 5 | 5 | P01, P02, P03, P05, P11 |
| [13](phases/13-expenses.md) | Expenses | 2 | 4 | P01, P02, P03 |
| [14](phases/14-vendor-finance-ledgers-discounts-credits-and-payments.md) | Vendor finance, ledgers, discounts, credits and payments | 7 | 8 | P01, P02, P03, P06, P07 |
| [15](phases/15-bank-pos-cash-and-customer-receivables.md) | Bank, POS, cash and customer receivables | 9 | 7 | P01, P02, P03, P13, P14 |
| [16](phases/16-unified-learning-and-lms.md) | Unified learning and LMS | 34 | 9 | P01, P02, P03 |
| [17](phases/17-workshop-service-operations.md) | Workshop/service operations | 13 | 8 | P01, P02, P03 |
| [18](phases/18-reports-forecasting-and-sheets-review.md) | Reports, forecasting and Sheets review | 10 | 8 | P01, P02, P03, P05, P06, P09, P14, P15 |
| [19](phases/19-integrations-central-users-settings-and-utilities.md) | Integrations, central users, settings and utilities | 9 | 7 | P01, P02, P03 |
| [20](phases/20-end-to-end-acceptance-and-controlled-release.md) | End-to-end acceptance and controlled release | 0 | 5 | P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P12, P13, P14, P15, P16, P17, P18, P19 |

## Decisions already settled

- **Language and devices:** simple English; every included screen fully usable on phone and web. Every Upload control includes its label. Icons, numbers and semantic colors help people scan; color alone never carries meaning.
- **Login:** cool bicycle background, visible access code and one clear Sign in action; preserve current authentication while changing the UI.
- **Home:** My Work becomes the single personalized dashboard. Own work requiring action comes first, most urgent first. Tapping opens the exact item and next step. Team/manager views follow permission and responsibility.
- **Receiving:** all shipments for selected store; identify by supplier, product names and total physical units. Count per model. Remove All from the main view and start Not approved, separating needs-counting from waiting-for-supervisor.
- **Receipt posting:** count first → submit count with zero stock effect → supervisor approves actual receipt → stock added once. Bill 10/count 8 means 8 approved stock, shortage 2 remains visible. Extras are recorded and flagged for supervisor, not auto-posted.
- **Ignore:** ignored invoices stay excluded on future fetches until an authorized Restore. Ignore is not Send back, Returned, deletion or financial cancellation.
- **Batch receipt:** one receive/submit-all action for physically checked eligible lines. Keep Home Bin Rule destinations; shared selected bin applies only to unmatched models. Zero counts and exceptions remain visible.
- **Transfers:** initiator authority comes from Roles & Permissions. Scan bicycle unit codes at dispatch and receipt; capture vehicle evidence and show route context. Exact destination receipt needs no additional supervisor approval; differences do.
- **Audits:** show expected quantity while counting. Stock changes only after supervisor approves the difference under the agreed adjustment policy.
- **People:** define organizational roles/responsibilities, not named-person labels. One central user location is desired, but relevant app/action/site access must be explicitly granted; create-once does not mean all-app admin access.
- **Learning:** relevant training first, permitted browsing available. New progress workflow tracks lessons/quizzes only; no new practical-skill supervisor sign-off. Preserve existing script/content review where already part of the app.
- **Supplier invoice reference:** display it on Bicycle Ops PO and inbound lists; this is not a request to customize Zoho SaaS lists.
- **Physical handover with stock mismatch:** employee task may finish while linked stock reconciliation stays open for the authorized resolver. Do not invent stock or silently mark the business exception resolved.
- **Deferred:** Attendance and dedicated GST pages are outside the active redesign, as explicitly requested. Existing reported deployments are not called missing. Payroll calculations depend on separate policies and deferred attendance inputs.

## Scope and coverage accounting

The baseline contains **164 Inventory source page files plus one known live-only /work route =165 route entries**, including 15 desktop entries, two aliases and 34 Inventory LMS routes. The34 LMS routes are already included in 165. Routes can contain many views; multiple routes can represent one screen. The count is not a final count of unique designs.

There are also **56 live-catalog capability rows** and a **77-ticket historical crosswalk**. A module entry or source implementation does not prove live acceptance; a historical owner “Not done” label does not prove the latest deployment still lacks it. All 77 tickets receive a primary task or an explicit deferred disposition in this package.

Neighbouring scope is separate: **60 feature/section entries across 32 KB/Service routes** (10 KB,22 Service); neighbouring Training source has 33 page files with 28 overlapping legacy concepts. Academy has 16 presentation entrypoints,37 URL-state examples,43 nested contracts and 76 product-field contracts. These are different denominators and must not be added as new independent finished/missing screens. See the cross-app appendix.

The list is complete against the known chat artifacts and registered routes, not a claim that an inaccessible/uninventoried production view cannot exist. P01 compares current deployment/source and adds newly discovered screens before phase acceptance. Every page, nested state and required field must then be reviewed under its primary phase.

## Delivery order and dependencies

First reconcile P01. Then establish shared presentation (P02) and role/data boundaries (P03). My Work (P04), catalog foundations (P05) and independent expense/learning/service design can progress in parallel once their inputs are understood. Stock-changing phases depend on the correct catalog/identity and permission contracts. Finance/reporting interfaces must align before financial automation.

Phase numbers are stable ownership IDs, not a promise to finish every phase strictly one after another. P14/P15 finance control revalidation starts in P01; a reproduced critical allocation/stock/assessment defect blocks the affected release immediately, even if its owning phase number is later. Do not wait until P20 to test or fix it. P19 cross-app SSO/provisioning is separately approved work, not a prerequisite to refreshing every existing screen.

Within each phase: review the screen purpose/questions → prepare phone/web design and rationale → identify UI-only versus functional differences → obtain approval for concrete logic/file changes → build in bounded PRs → run required checks → verify pages/workflows → record owner acceptance. Ask only unresolved questions relevant to that phase; do not reopen settled answers above.

## Common screen acceptance contract

For every page and applicable tab/modal/drawer, document:

| Contract | What the developer must show |
| --- | --- |
| Purpose and person | Who uses this, what they need to do, why this screen exists and what decision they can make. |
| Information and placement | What/quantity/item, where, when, responsible role, current state and next action; the rationale for each sentence, section, field and control. |
| Scan hierarchy | Clear title, meaningful numbers with nouns, status word/icon/color and one dominant next action. Secondary/history information stays accessible without competing. |
| Input and evidence | Exact product/unit/line IDs behind friendly names. Required fields clear; direct Take photo plus Upload fallback, preview/retake and truthful saved state. |
| State completeness | Loading, empty, no results, denied, error, partial, draft/saved/submitted, success, stale/conflict, offline/retry and unknown server outcome where applicable. |
| Phone/web | 320/390 phone and 768/1024/1440 web layouts; large touch targets, keyboard/scanner/focus, no clipped required actions, usable zoom and contrast. |
| Permissions | Same site/entity/action/cost scope for page, API, search, counts, exports and deep links. Hiding a button is not authorization. |
| Recovery and clicks | Preserve entry/draft, show the actual blocker and next step, avoid redundant confirmations. Visible tap alternatives for gestures; never gesture-only approve/dispatch/delete. |
| Outcome parity | Original required fields, checks and evidence survive redesign. No cosmetic label silently changes stock, finance, authentication, grading or approval semantics. |

The camera example is the intended principle: tapping Take photo should capture a still directly on supported devices, with a labelled Upload photo alternative. Avoid an unnecessary photo-versus-video question. A different interaction is acceptable when platform permissions or safety of the actual action require it; explain the reason.

## Recommended semantic colors

| Meaning | Color role | Example | Do not imply |
| --- | --- | --- | --- |
| Action/selection | Blue | Selected warehouse, Continue, scan target | A selected destination has received goods |
| Waiting/difference | Amber | Awaiting supervisor, shortage 2 | Confirmed failure or resolved stock |
| Confirmed success | Green | Approved receipt saved, exact transfer received | A local draft is submitted or merely selected |
| Blocked/error/destructive | Red | Upload failed, required document missing, destructive action | Every active navigation item is an emergency |
| History/inactive/context | Grey/neutral | Completed history, inactive brand | Missing data is0 |

Use consistent words/icons and accessible contrast with these colors. Do not use color as the only instruction or as an unsupported business state.

## Product and financial logic boundaries

**Physical inventory:** inbound adds approved actual stock; transfers move it within the company while preserving company total; assembly changes condition/work state without creating an extra unit; outward reduces actual supplying stock once; audits produce evidence and only an approved adjustment changes stock. Record in-transit/reserved/held quantities explicitly rather than counting them at both ends. Customer/secondhand returns require physical intake and approved disposition before availability.

**Financial sources:** Zoho is the requested official financial source; Ops provides operations, evidence and reconciliation. Tally is a requested additional reconciliation/integration target, not an established connector. PO commitments, supplier bills/payables, bank payments, claims, issued credits and customer receipts have distinct meanings. A PO must not become a second payable beside its bill. Physical shortage must not silently reduce the legal supplier bill. A selected account, prepared message or payment record is not proof that a transfer/message/bank payment happened.

**Source integrity:** immutable external IDs, organization/entity, vendor/customer, exact unit/line, version, actor/time and evidence connect the journey. Repeated requests and unknown external results must reconcile before another consequential action. Apply/approve/dispatch/receive/pay/grade paths need concurrency and retry handling in their owning phase; UI polish must preserve existing protections.

**AI:** use extraction/classification/match suggestions with source evidence. Staff do physical counts/handoffs and authorized reviews; AI does not assert physical receipt, invent balances, fabricate grades or automatically approve stock/finance. No fixed automation percentage is promised.

## Historical logical issues to revalidate, not certified live defects

| Area | Earlier evidence | Required treatment |
| --- | --- | --- |
| Inbound sequence | Inspected source approves first, then receives full billed lines and posts; target is count-first actual approval. | Explain migration and preserve once-only claim protections; P07. |
| Ignore/batch/store scope | Durable exclusion and batch endpoint not found; current list lacked authoritative pre-receipt store/supplier read contract. | Reproduce on deployed source, then implement approved storage/query/state contracts; P07. |
| PO/bill identity | Historical function/stub cases accepted total 100 versus local 1000, wrong-vendor bill and duplicate PO retry. | Revalidate and fix ownership/total/retry controls before dependent automation; P06. |
| Receivables | Historical import read source outstanding4000 as local 10000. | Reconcile current import/version/partial-payment balances; P15. |
| Vendor payment | Historical cases accepted vendor A payment for vendor B bill; bill 100 + cash 100 + discount 20 settled120; payment 200 retained allocations 50 without explained remainder. | Validate ownership/net payable/allocation totals and explicit unapplied amount policy; P14. |
| Settlement | Expected10000, matched 9500 could be labelled Fully matched. | Keep500 unresolved unless evidenced charges explain it; P15. |
| Unit balances | Reservations, simultaneous movement, legacy quantity/unit totals and stale audits have historical source concerns. | Test current branch with concurrent/retry cases; P05/P08/P09/P11. |
| LMS saves/assessment | Historical client/API disagreement, progress/revision inconsistencies, learner answer-key exposure and real-looking fallback score 85. | Reproduce safely and separately approve functional repairs; P16. |

The finance/PO examples came from actual local functions with in-memory database/auth stubs, including a historical ba32fd5 PO audit. They justify strong tests, not an assertion that today’s production still behaves this way. Authenticated learning navigation can itself award progress/XP; use safe fixtures or source inspection when audit-only access is required.

## Deferred and conditional work

| Backlog ID | Included historical tickets | Disposition |
| --- | --- | --- |
| D-ATT | INV-072, INV-073, INV-079 | Attendance, Petpooja import, late/leave/monthly working days are explicitly owner-deferred. Reopen only on instruction; do not describe owner-reported new live pages as absent. |
| D-GST | INV-082, INV-083, INV-084 | Dedicated GST reconciliation, liability/ITC, filing/challan/DRC-03 screens are explicitly owner-deferred. No rates, eligibility, filing or payment rules invented. |
| D-PAY | INV-080, INV-081 | OT/incentive/advance/salary-sheet expansion is future policy/dependency work, not authorized payroll implementation. Depends on approved HR/attendance and protected payment data. |
| Conditional catalog/documents | INV-085, INV-071 | Preserve accountant-approved HSN/tax metadata and applicable movement-document readiness in active P05/P08. GST-page deferral does not erase these operational dependencies. |
| Conditional TDS | INV-086 | P14-T08 inventories/revalidates TDS and obtains accountant-approved scope/rules. TDS is not automatically deferred because GST is deferred. |
| Missing original detail | INV-095 | P01-T02 recovers exact referenced requirements; do not reconstruct a feature from guesswork. |
| Operational access/content | INT03/INT04 | Authorized CCTV viewer setup and recording/training link remain tracked. This document neither grants camera access nor uploads/sends a recording. |

No salary/LOP jokes or meeting negotiation become payroll requirements. Relative meeting deadlines must be reconfirmed; a30-second entry aspiration is not a physical stock-audit deadline. New practical-competency sign-off was explicitly declined for the proposed LMS flow.

## How the owner sees where development is stuck

The tracker must show **phase → active work item → exact blocker → blocker owner → next action → last update**, alongside PR/build/demo/acceptance evidence. Status is one of NEEDS_BASELINE, READY, IN_PROGRESS, BLOCKED, IN_REVIEW, ACCEPTED or DEFERRED. Initial NEEDS_BASELINE means current execution has not been confirmed, not that no one has worked on it.

“Blocked” must state the unavailable input or failed dependency, not just “working on it.” Examples: P07-T04 cannot proceed because count snapshot schema/stock-posting change has no explicit logic approval; P08-T04 waits for accountant site-to-entity/document mapping; P16-T01 lacks a matched deployed training source. If nothing is blocked, record the next concrete deliverable and evidence due at the next agreed check-in. Do not invent a stuck-hours threshold.

Acceptance requires a current branch/PR, deployed or approved preview build, required build/focused checks, affected-page verification, phone/web and permission evidence, cross-flow acceptance, and an owner/reviewer decision. A beautiful Stitch frame, Figma file, model-generated “done,” merged code or successful build alone is insufficient.

## Package evidence and provenance

This master merges the current chat decisions,50 retained meeting requirements/44 surfaces/20 original test cases,77 historical ticket rows,165-route census,56 capability rows, role-only proposals, deeper Inbound/My Work contracts, LMS/Academy contracts, KB/Service registers and prior accounts request/audits. Existing designs are reference inputs, not completion certificates. Portable source registers are in [evidence](evidence/Source-Index.md). Raw credentials, financial exports and personal rosters are excluded.

Application source and production were not modified to create this package. The earlier meeting PRD remains an archived source; use this neutral master as the current phased delivery index. Update task and evidence versions as actual implementation progresses.

## Workflow diagrams

See [the inbound, transfer, audit, finance and delivery dependency diagrams](Workflow-Diagrams.md).

## Phase outcomes at a glance

### Phase 01 — Baseline reconciliation and delivery register

Establish what is actually deployed, already under development, still a design, or a verified gap before changing the app.

**Completion gate:** Owner and developer agree a source/build map, one deduplicated backlog and an evidence-backed disposition for each work item.

**Decisions/blockers to resolve:** Actual Anti Gravity branch/PR and deployed commit; current work ownership; test environment; authoritative entities and source systems.

[Open phase work items and acceptance checks](phases/01-baseline-reconciliation-and-delivery-register.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P01-T01 — Match production, Git and design sources | Identify the deployed commit/branch for Bicycle Ops, Training/Academy, KB and Service; compare Pandey’s current work. Preserve local uncommitted work and unrelated branches. | Record source commit, deployed build and relevant PR for each app. Explain every live-only or source-only route, including /work. No historical source finding is called a current live failure. | READ/PLAN; Source census; deployment mismatch discussed in chat |
| P01-T02 — Reconcile every task with current development | For each task, record reuse/verify, in progress with evidence, confirmed missing, owner decision, accepted, or deferred. Link existing tickets/PRs instead of creating duplicate development. | Every work item has a current disposition and owner or explicit Unassigned. Existing fixes are credited only after current-build evidence; no invented completion percentage. | READ/PLAN; INV-095 |
| P01-T03 — Finish the screen and nested-state census | Use all 165 registered routes and the separate neighbouring app supplements. Inventory page, tab, drawer, modal, form, print, public, role-denied and error states; compare each field/action to source. | Every route has one primary phase; dynamic variants and desktop aliases are retained. Any newly discovered route gets an ID and owner phase before closeout. | READ/PLAN; Route-Phase-Coverage; screen-purpose register; cross-app register |
| P01-T04 — Agree source authority and reproduce integrity cases safely | Map entity/site, product/unit, supplier/customer, PO/bill, receipt/movement, payment and source IDs. Reproduce historical stock, LMS and finance findings on the matched branch with safe fixtures. | Document current versus proposed behavior and safe evidence. Escalate reproduced integrity failures before enabling dependent automation; no production mutation during the audit. | READ/PLAN; Historical accounts/PO harnesses; LMS flow findings; owner accounts attachment |

### Phase 02 — Shared responsive UI, login and navigation

Create one recognizable Bicycle Ops experience with simple language, meaningful color, direct actions and complete phone/web behavior.

**Completion gate:** Shared components and login are accepted on phone/web; module teams receive the same tokens, copy rules and screen contract.

**Decisions/blockers to resolve:** Final bicycle image/license; selected design direction; any route-consolidation impact; preserve current access-code authentication.

[Open phase work items and acceptance checks](phases/02-shared-responsive-ui-login-and-navigation.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P02-T01 — Semantic colors, icons and scan hierarchy | Use blue for primary action/selection, amber for waiting/differences, green for confirmed success, red for blocked/error/destructive action, grey for history. Pair color with words, icons and quantities. Use large headings and a clear next action. | Statuses remain understandable in grayscale and with color-vision differences. Red is not the default navigation color. Contrast and focus are checked; no arbitrary color per module. | UI; UX02 |
| P02-T02 — Responsive shell and native-feeling interactions | One shell with persistent selected location, clear Back, compact phone navigation, useful desktop tables and keyboard/scanner support. Gestures can accelerate visible actions; bottom sheets and swipe must have tap equivalents. | 320/390/768/1024/1440 widths work without page-wide overflow or hidden actions. Sticky actions do not cover fields. Focus, keyboard, touch, zoom and reduced motion remain usable. | UI; UX03 |
| P02-T03 — Bicycle Ops login | Use a cool bicycle background, readable access-code field with the code visible as requested, and one Sign in action. Provide clear incorrect-code, loading, connection and retry states. | Background never harms field contrast. Existing access-code login behavior is preserved; no migration to password/PIN/SSO is hidden in this visual change. | UI; Login answer; 01-login prototype |
| P02-T04 — Screen meaning and copy contracts | For every screen record the job, what/how/where/when, decision authority, necessary information, placement and rationale for each section, sentence and button. Mark required fields plainly. Upload always includes the word Upload. | Each phase includes a field/action parity and rationale review, not just a screenshot. Loading, empty, error, denied, saved, stale and conflict states are designed. Unavailable data never becomes a fake zero. | UI; Owner screen-by-screen questions; full screen census |
| P02-T05 — Stitch/Figma comparison and developer handoff | Refine the accepted board concepts from this master PRD; provide paired phone/web frames and state links. Complete the Figma alternative when tools/quota permit, then compare real tasks with the same content and success criteria. | Each selected design maps to route/task IDs and preserved fields. Record design URL/version, chosen direction and reason. Existing Stitch frames or a created Figma file are not counted as shipped app UI. | UI; Design delivery status; requested Stitch/Figma comparison |

### Phase 03 — Roles, responsibilities and data scopes

Define who can see, prepare, act, review, approve and correct each process without assigning named people.

**Completion gate:** Role/action/site/entity matrix and operator/reviewer boundaries are accepted; server permission checks are verified on the selected implementation.

**Decisions/blockers to resolve:** Which roles may initiate transfers, approve receipts/audits, correct stock, view cost, post finance and administer access; self-approval policy.

[Open phase work items and acceptance checks](phases/03-roles-responsibilities-and-data-scopes.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P03-T01 — Organizational responsibility templates | Review the 16 existing role templates and assign responsibilities rather than names: receiving, sending, receiving transfers, auditing, assembly, sales/dispatch, service, purchasing, finance, management and access administration. | Every operational step has a responsible role and escalation destination. No user is promoted or labelled by this PRD. | PLAN; Role-only proposal; user instruction not to label people |
| P03-T02 — Role-to-app/action entitlement matrix | Separate view/create/edit/submit/approve/dispatch/receive/correct/export/configure and cost access. Navigation preferences are not grants; access administration is not payment authority. | Allowed and denied examples are documented for Ops, KB, Service and Learning; implement only separately approved grant changes. | MIXED; INV-060; central-user proposal; RBAC census |
| P03-T03 — Entity, site and cost visibility scopes | Keep BCH/BCC legal entities distinct from the four physical locations. Scope queries, counts, exports and costs with the same server rules. | A user cannot discover another entity/site through search, counts, public URLs or exports. Canonical site mapping is approved before data merging. | MIXED; INV-026/076; role and financial source contracts |
| P03-T04 — People and profile management within current auth | Refresh team, permissions, store/warehouse assignment and profile screens with clear active/suspended state and current access summary. Preserve the existing account model during the UI refresh. | Current user edits and errors are understandable; role/site changes are explicitly reviewed. Cross-app creation/revocation remains P19, not implied by this UI. | MIXED; Team/profile route census; user-management request |
| P03-T05 — Enforce operator/reviewer/corrector separation | Show decision power at the action point and verify corresponding API checks. Support configured responsibility rather than hardcoded named approvers. | Operator cannot bypass required receipt/audit approval. Exact transfer receipt uses its agreed rule; no universal second transfer approval is silently added. | MIXED; INV-060 |

### Phase 04 — My Work, approvals and notifications

Make My Work the single personalized dashboard and open each person’s exact next permitted step.

**Completion gate:** Real employee task feeds, approval queues and notifications reconcile to the same scoped records and are accepted by representative roles.

**Decisions/blockers to resolve:** Priority and stuck rules; review hierarchy; responsibility fallback; notification channels and delivery expectations.

[Open phase work items and acceptance checks](phases/04-my-work-approvals-and-notifications.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P04-T01 — One personalized My Work home | Replace the duplicate conceptual Dashboard/My Work split with one home: work needing my action, urgent first, then due today and waiting on others. Only show role-relevant information. | Login/home and navigation resolve consistently. Cards open exact records and next steps, not generic module lists. Routing/redirect changes are explained before implementation. | MIXED; UX04, INV-058 |
| P04-T02 — Task contracts and truthful counts | Every task shows action, item/quantity, location, due time, why it needs me, help and decision authority. Separate employee-task completion from business-case closure. | Task, badge, search and drill-down counts agree under the same filters. Unknown/error states do not show zero. The reconciliation-open delivery exception remains visible to its owner. | MIXED; UX04; OB08; six role-dashboard specifications |
| P04-T03 — One understandable approval inbox | Present PO, inbound, audit and applicable transfer/outward reviews with evidence, version, difference and consequence before Approve/Send back. Preserve each process’s configured rules. | A reviewer sees what stock or financial effect an action has. Stale submissions, denied approval and self-approval restrictions are handled; retry cannot post twice. | MIXED; INV-060; receiving/audit approval choices |
| P04-T04 — Actionable notifications and return paths | Notify the correct permitted role/site, with source/destination, exact item, next step and clear read/waiting state. Preserve recoverable notification failures. | Opening receipt/transfer/audit/delivery alerts lands on the exact next step. No arbitrary person or automatic external WhatsApp sending is configured by this PRD. | MIXED; TR07; AU01; INV-044; notification routes |
| P04-T05 — Link KB daily plans, SOPs and operational work | Connect Today/My Role/tasks/SOP/help and review to the exact Ops record without making a second disconnected task copy. Choose which system owns assignment/status. | One task retains identity across apps; permitted learning/SOP opens and returns to work. KB owner-only capture/decisions remain appropriately scoped. | MIXED; INT02 |
| P04-T06 — Role dashboard information and escalation | Provide receivers pending counts/shortages, senders ready dispatch, receivers in-transit arrivals, auditors assigned bins/due counts, mechanics builds/issues, finance money to verify, managers exceptions and reviewers decisions. Show only useful metrics. | Every displayed number has a source population and drill-down. Define stuck thresholds before calculating stuck; no invented SLA or hidden authority. | MIXED; INV-058/092; role dashboard research |

### Phase 05 — Catalog, stock, locations, bins and barcodes

Make physical stock easy to find and understand while retaining exact product/unit/location identities.

**Completion gate:** All owned catalog/stock/bin/barcode routes and nested states are accepted; totals reconcile across units, conditions, locations and exports.

**Decisions/blockers to resolve:** Canonical four-site names/photos; tracked item classes; bin directions; barcode/serial convention; approved price/cost/tax fields.

[Open phase work items and acceptance checks](phases/05-catalog-stock-locations-bins-and-barcodes.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P05-T01 — Four recognizable location cards | Start stock browsing with BCH Store, BCC Store, BCH Warehouse and BCC Warehouse using labelled photos or clear fallbacks. Permit direct global product search without forcing unnecessary navigation. | Selected IDs scope products/bins correctly. Warehouse-to-warehouse and store-to-store remain possible; same source and destination cannot form a transfer. | MIXED; UX01, ST01, INV-026 |
| P05-T02 — Stock browsing and product detail | After location show brand/category paths; search name, SKU, approved aliases and unit code. Product detail explains stock by site/bin/condition, availability and recent linked movements. Add optional product thumbnails gradually with exact name/SKU/variant fallbacks; missing photography must not block rollout. | Available, reserved, in-transit, damaged/held, assembled/unassembled and total are distinguishable without double counting. Price/cost visibility follows permissions. | MIXED; ST02, ST03 |
| P05-T03 — Product/category/brand lifecycle and lead time | Refresh catalog editors and categories; keep active/inactive brands separate and show brand details/lead time together. Retain historical references when deactivating. Preserve approved HSN/tax metadata. | Existing products remain linked to inactive brands. Lead time persists and is used consistently; invalid category mappings and unsupported tax changes are not silently introduced. | MIXED; INV-024, INV-025, INV-085 |
| P05-T04 — Bins, directions and mixed contents | Show location photo, bin code, floor/rack/line/side/landmark, quantities and mixed products distinctly. Provide create/edit/inspect/move and useful quantity sorting. | Two brands/models/sizes/colors in one bin retain exact identities and quantities after a move/reload. Reported largest-first order matches known counts. | MIXED; INV-029, INV-030 |
| P05-T05 — Home Bin Rules UI and matching explanation | Refresh warehouse → brand → multiple category → bin setup. Explain matched rule versus editable default suggestion, active scope and unmatched fallback. Preserve server-locked rule bins during inbound. | Save/reopen retains selected categories. Revalidate current leaf/subtree semantics; do not broaden matching or move existing stock merely by editing a rule. | MIXED; INV-034 |
| P05-T06 — One stock identity and balance model | Map tracked bicycle units, legacy quantity stock, quantity-tracked spares/accessories/tubes and non-stock services. Display compatible totals and explain condition transitions. | A known unit is counted once across all reports and movement stages. No stock is invented for services; migration/quantity-to-unit corrections need a reviewed plan. | MIXED; INV-027, INV-089 |
| P05-T07 — Barcode, serial, scanner and label workflows | Refresh scanner entry, product/unit serials, barcode queue, label designer, preview and print. Keep desktop/barcode’s actual label purpose. Offer manual code fallback. | Scan and print preserve exact product/unit identity; denied camera/scanner/print and duplicate serial errors are clear. No duplicate unit labels on retry. | MIXED; Source routes for barcode/labels/serials/scanner |
| P05-T08 — Price correction and protected stock corrections | Make change history, current value, proposed value, reason and permission clear. Keep cost visibility separate from selling price and correction authority. | No UI refresh grants cost access or overwrites historical transaction prices. Approved corrections are attributable; unapproved bulk adjustment is blocked. | MIXED; Price-correction and stock correction capability census |

### Phase 06 — Purchasing, replenishment and vendors

Connect demand to one reviewable purchase order, supplier documents and expected inbound without duplicate financial records.

**Completion gate:** PO lifecycle, vendor data, replenishment and email flow are accepted with duplicate/vendor/total controls on the matched branch.

**Decisions/blockers to resolve:** Zoho PO creation event; PO approver; vendor email approach/sender; store targets; prebooking demand definition; remote draft versus commitment.

[Open phase work items and acceptance checks](phases/06-purchasing-replenishment-and-vendors.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P06-T01 — PO list, detail and supplier-invoice search | Show PO number, supplier invoice reference(s), vendor, date, approval and sync state. Keep one PO/multiple supplier invoices visible and searchable. | Known invoice reference finds the correct PO/inbound record; missing invoice says Not yet linked, not a substituted internal number. This is Bicycle Ops UI, not Zoho SaaS customization. | MIXED; PO03 |
| P06-T02 — Create one linked Zoho PO | Enter the order once in Ops; sync exact vendor/entity/lines using retained source IDs. Confirm when a draft is created versus approved/issued. | Retries/unknown results reconcile before creation. One local order links one intended Zoho PO; failure is visible and does not fabricate success. | FUNCTIONAL; PO01 |
| P06-T03 — PO approval and expected inbound handoff | Separate purchasing approval, supplier invoice review and physical receipt approval. Approved procurement produces one linked expected inbound requirement at the agreed event. | PO approval creates zero physical stock and no duplicate supplier payable. A later bill links to the same expectation without duplicating demand. | FUNCTIONAL; PO02 |
| P06-T04 — Vendor/brand directory and terms | Refresh vendor list/detail, contacts, brand relationships, lead time, order evidence and linked ledger/issues. Distinguish supplier from brand. | Ordering uses the correct vendor/entity and current terms. Missing vendor linkage is surfaced rather than guessed from brand. | MIXED; INV-025; vendor routes; supplier ownership request |
| P06-T05 — Store replenishment targets and prebooking demand | Persist approved per-store/product min/target/max and lead-time inputs. Separate transfer-from-warehouse opportunities from supplier purchase demand. Include outstanding customer prebooks once. | Known sale/shortage yields one demand; existing warehouse stock and open orders/reservations are considered under approved rules. Global targets are not falsely labelled per-store. | FUNCTIONAL; OB05, INV-093, INV-094 |
| P06-T06 — PO and supplier-bill integrity | Revalidate returned total mismatch, cross-vendor duplicate-bill lookup and repeat-created POs. Fix only reproduced current failures through approved logic changes. | Known vendor A cannot link vendor B bill; mismatched total is reviewed/rejected; retry does not create two orders or silently relink an existing bill. | FUNCTIONAL; Historical PO audit results |
| P06-T07 — PO email and document handoff | Reuse designated-sender PO PDF attachment flow; show recipient/CC/note and real sending readiness. Resolve Gmail compose versus in-app SMTP approach. | Compose opened is not Sent. A confirmed send retains actual result and PO file; sender/vendor and errors are visible. No email is sent by this document. | MIXED; INV-035, INV-036 |

### Phase 07 — Inbound and physical receipt

Make supplier receipt count-first, reviewable, fast and accurate without silently treating bill quantities as physical stock.

**Completion gate:** All import/list/count/batch/review/exception/Home Bin Rule interactions pass the agreed receipt examples and preserve existing evidence.

**Decisions/blockers to resolve:** Damage/extra disposition, final shortage closure, partial approval/versioning, supported file types and retention; operational count-first direction is already settled.

[Open phase work items and acceptance checks](phases/07-inbound-and-physical-receipt.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P07-T01 — Fetch/upload supplier invoices with review | Use Fetch Zoho or Upload vendor invoice with AI extraction review, supplier/entity/PO links, exact line/quantity/total checks and retained PDF. Move upload into inbound while preserving existing attachments. | Fetch and upload of the same source cannot create two bills/shipments. AI fields are verified before posting; unknown response and failed extraction are recoverable. | FUNCTIONAL; PO04, IN01, INV-037 |
| P07-T02 — Persistent Ignore and authorized Restore | Ignore test/unwanted source invoices durably by organization/source identity. Keep an Ignored list and authorized Restore, separate from Send back, Reject and physical supplier return. | Ignored invoice stays out of future fetch/import until Restore. Restore returns it to review, never auto-imports, deletes a Zoho bill or reverses existing stock. | FUNCTIONAL; IN05 |
| P07-T03 — Selected-store queue starts Not approved | Default to Not approved; remove All from the main inbound view. Within planned receipt approval show Needs counting and Waiting for supervisor; keep shortage/partial/completed/history meaningful. Identify supplier, product names and total physical units. | Selected-store list/count/search use authoritative store attribution. Bill line count is labelled as lines, not units. Returned-for-correction is not an ignored test or physical return. | MIXED; IN03; confirmed store/list/default choices |
| P07-T04 — Count first, supervisor approves actual receipt | Count per exact model/line with expected and actual distinct; submit a reviewable count snapshot with zero stock effect. Supervisor approves actual eligible quantities; apply once. | Bill 10/count 8: submission adds0, approval adds8 once, shortage 2 stays visible. Repeated approval cannot duplicate units. Supplier payable does not automatically shrink to8. | FUNCTIONAL; IN03 |
| P07-T05 — Receive all checked items and shared unmatched bin | Provide one batch action for physically checked outstanding lines. Preserve each Home Bin Rule destination; shared chosen bin affects unmatched eligible lines only. Use one explicit batch physical-check attestation with per-model quantity exceptions, including zero; do not require redundant per-model confirmation clicks when the complete batch has been checked. | No automatic expected-equals-counted claim without physical confirmation. Rule-locked bins do not change. Batch shows eligible/ineligible lines and atomic or partial-failure policy before implementation. | FUNCTIONAL; IN04 |
| P07-T06 — Arrival photo and count exceptions | Take photo opens camera directly where supported; Upload photo fallback, preview/retake/save. Record shortages, damaged/extra goods and issue evidence without forcing false full receipt. | Extra actual counts are flagged for supervisor and do not post automatically. Evidence links to receipt/actor/time. Mandatory-photo rules and treatment of older records require explicit logic review. | MIXED; IN02 |
| P07-T07 — Versioned approval and repeat-safe stock posting | Protect submitted counts/bin selection from silent mutation; show changed rules, stale version, failed upload, lost connection and unknown submission. Preserve existing once-only protections during migration. | A changed count requires a new reviewed version or a blocked stale approval. Concurrent approvals/imports do not double post; recoverable draft is not labelled Submitted. | FUNCTIONAL; IN03/IN04; Inbound acceptance criteria |
| P07-T08 — Invoice and tracking evidence in the right context | Keep supplier invoice number/PDF and vendor tracking with PO/inbound references. Show the same tracking from both contexts without re-entry. | Historical attachments remain retrievable; expected shipment does not mean received. Carrier fields and mandatory requirements use agreed operational data. | MIXED; INV-038 |

### Phase 08 — Stock transfers and movement documents

Make a transfer feel like sending goods from a clear place to a clear place, with verified sender/receiver handoffs.

**Completion gate:** Multi-item transfer, document, scan/photo, dispatch, exact/partial receipt and stock totals pass end-to-end without double counting.

**Decisions/blockers to resolve:** Transfer creation/approval policy from actual roles; document applicability; partial/damage/extra closure; in-transit ownership and reservations.

[Open phase work items and acceptance checks](phases/08-stock-transfers-and-movement-documents.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P08-T01 — Photo From → To flow | Use four named site cards and a visible arrow; show route inside creation, dispatch and receipt. Select from source stock rather than typing an unknown SKU. | All permitted warehouse/store combinations work. Destination selection is blue, not false success green; receipt always shows where goods came from. | MIXED; TR01 |
| P08-T02 — Transfer eligible quantities and exact units | Support multiple products; show source/bin/condition/available quantity and reserve under approved policy. Scan/identify exact tracked units. | If2 eligible,3 is rejected including simultaneous transfers. Same unit cannot be reserved/dispatched twice. Source/transit/destination sum reconciles. | FUNCTIONAL; TR02, INV-028 |
| P08-T03 — Create missing bin without losing transfer draft | Explain why no active bin is available, offer permitted create-bin/setup path and return to the preserved draft. | Source/destination/product selections survive setup. No active bin is not disguised as no stock; unauthorized staff get a help path. | MIXED; TR03 |
| P08-T04 — Correct movement document, download and print | Generate/retrieve the approved movement document from the transfer with retained Zoho/document identity. Support Download/Print for vehicle handoff; show readiness and unknown fields. | Do not treat a challan as correct for every movement. Accountant-approved entity/document rules decide invoice/challan/e-way requirements. Missing applicable document blocks dispatch under approved policy; retries do not duplicate documents. | FUNCTIONAL; TR04, TR05, INV-071 |
| P08-T05 — Dispatch with scans and vehicle photo | Sender checks items/unit codes, captures the vehicle photo and dispatches when required evidence/documents are ready. Reduce typing where photo is useful. | Photo does not replace legally/operationally required structured fields. Dispatch timestamp/actor/unit identities persist; retry has one stock effect. | FUNCTIONAL; TR06 |
| P08-T06 — Receive with route, scans, photo and differences | Receiver sees sent versus actual quantities/unit codes and captures the arriving vehicle. Exact receipt is staff-confirmed without another supervisor approval; discrepancies go to supervisor. | Wrong/short/damaged units remain open; partial receipt does not label the full transfer complete. Receipt retry adds nothing twice. No silent replacement of sent serials. | FUNCTIONAL; TR08 |
| P08-T07 — Movement trail, notification and manual sharing | Show sender/source → in transit → receiver/destination with evidence and responsibility. Notify destination; offer a concise copy/share summary or screenshot action. | All-location stock stays consistent; route/evidence are accessible from product history. Share preparation is not automatic external sending or proof of delivery. | MIXED; TR07, TR09 |

### Phase 09 — Stock audit and reconciliation

Give counters an understandable count task and supervisors an evidence-backed decision before any adjustment.

**Completion gate:** Assignment, expected-visible count, unknown-product report, variance review and approved adjustment work with concurrent movements and all approved item classes.

**Decisions/blockers to resolve:** Freeze/reconcile/recount strategy; adjustment versus difference-only authority; baseline scope and realistic schedule; recurring audit frequency.

[Open phase work items and acceptance checks](phases/09-stock-audit-and-reconciliation.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P09-T01 — Assign clear multi-bin audit work | Choose location photos, bins/directions/count quantities, counter role and due date. Sort largest stock first where useful; link notification to exact audit. | Known bin quantities/sort order match records. Assignee sees what/where/when/how and cannot count a different scope unnoticed. | MIXED; AU01, INV-032 |
| P09-T02 — Expected-visible SKU and condition counting | Show expected quantity separately from actual; search brand/name/SKU/category. Count assembled/unassembled and quantity-only classes appropriately, including actual zero. | Saved product/bin/condition breakdown reconciles; zero remains a valid count. Bulk expected-as-actual cannot silently replace physical checking. | MIXED; AU02, INV-033 |
| P09-T03 — Unknown product photo observation | If a physical item cannot be identified, capture/upload photo with location, description and observed quantity and route it to an authorized resolver. | Observation is retained and linked after product mapping; it does not silently create an SKU, valuation or saleable stock. | FUNCTIONAL; AU03 |
| P09-T04 — Supervisor variance approval and posting mode | Separate submitted evidence, approved difference and actual stock adjustment. Make record-differences-only versus adjust-system-stock explicit to permitted reviewers. | No stock changes on count submission. Authorized approved adjustment applies once with reason; denied/stale/recount outcomes preserve evidence. | FUNCTIONAL; AU04 |
| P09-T05 — Movements during a count | Record count time/snapshot and explain receipts/transfers/sales during the audit. Implement an agreed freeze, movement reconciliation or recount strategy. | A transfer/sale during counting cannot be overwritten by a later stale total. Reviewer sees relevant movement context before adjustment. | FUNCTIONAL; AU05 |
| P09-T06 — Full baseline and recurring physical coverage | Plan all approved physical classes, including tubes/spares/accessories, not only visible bicycle SKUs. Agree SKU conventions, coverage checkpoints and recurring audits. | Every in-scope location/bin/class has an accountable completed or unresolved count. Meeting relative deadlines/jokes are not a new fixed delivery or payroll rule. | PLAN; AU06 |

### Phase 10 — Assembly and vendor issues

Make mechanic work, bicycle condition, quality evidence and vendor follow-up attributable and easy to complete.

**Completion gate:** Assignment through completion/rework and vendor escalation preserve the exact unit, mechanic, evidence and unique output counts.

**Decisions/blockers to resolve:** Completion definition/date range, required photos, quality hold/issue ownership; preserve service assembly versus inventory build-line distinctions.

[Open phase work items and acceptance checks](phases/10-assembly-and-vendor-issues.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P10-T01 — Assembly queues and saved condition | Refresh awaiting/assigned/mine/start/hold/reassign states; keep the recorded product/unit assembly condition and current owner visible. | A saved condition is reused without being copied to another unit. Assignment and return paths are understandable on phone/web. | MIXED; INV-041 |
| P10-T02 — Completion photo and once-only output | Require a completion photo for eligible assembly completions, with direct capture/upload and clear save status, as already requested in INV-042. Baseline determines current implementation, eligible scope and historical-record handling; it does not reopen the photo requirement. Preserve checks, timestamps and mechanic attribution. | Eligible completion without a photo is rejected server-side; uploaded evidence remains retrievable afterward. Explain and approve any required functional repair before coding. Completed output counts actual unique completed jobs once across retry/rework. | MIXED; INV-042 |
| P10-T03 — Mechanic → responsible staff → vendor issue | Raise quality issue from the exact assembly/unit, retain mechanic, photos, product/vendor and route responsibility without re-entry. | One issue on retry; responsible staff owns follow-up and vendor response. Missing product/vendor link is a visible exception. | FUNCTIONAL; INV-039, INV-043 |
| P10-T04 — Mechanic output and permitted performance views | Show completed jobs by approved date/completion basis, current work, holds and quality issues. Preserve existing earnings views where authorized. | Counts trace to unique jobs; incentives are not invented payroll formulas. Rework/cancelled tasks do not inflate completed output. | MIXED; INV-040 |
| P10-T05 — Condition and stock transition history | Explain how a unit moves from unassembled to assembled, held, quality issue or rework without increasing company stock. | Unit/location/condition totals reconcile before and after assembly. Inventory build-line and workshop service records retain their business identities. | MIXED; INV-027/033; product unit journey; source assembly distinctions |

### Phase 11 — Outbound, prebooking and deliveries

Fulfil the actual invoice from the correct stock source with simple route-specific steps, clear readiness and honest exceptions.

**Completion gate:** Sales import, prebook, walkout, Bangalore, outstation, self-fill, warehouse shortage and delivery exceptions pass the stock-once and customer-handoff scenarios.

**Decisions/blockers to resolve:** 20 versus30-minute sync; final route-state mapping/counters; prebook/payment scope; contact destination; direct warehouse fulfilment; packing gate; delivery capacities.

[Open phase work items and acceptance checks](phases/11-outbound-prebooking-and-deliveries.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P11-T01 — Repeat-safe sales-invoice sync and age | Automate approved Zoho sales-invoice imports on a chosen cadence; retain immutable IDs, versions and source timestamps. Show invoice age and sync health with manual recovery. | Refetch/amend/cancel does not duplicate outward effects. Fulfilled lines preserve history; consequential amendments create reviewed reconciliation. Choose cadence before scheduling. | FUNCTIONAL; OB01 |
| P11-T02 — Walkout/Bangalore/Outstation queues and clear states | Separate fulfilment modes. Use the later meeting main-stage vocabulary Pending, Scheduled, Out, Delivered, Shipped and In transit where relevant by route. Remove Flagged/Packed from the main funnel while retaining exception records, packing checks, Batched checkpoints and history. Reconcile summary cards with lists. | Each counter opens the same filtered population. Out means left but not delivered. Confirm route-specific Out/Shipped/In transit mapping and one-time outward event; do not delete operational states just because a main chip is removed. | MIXED; OB02, OB03, INV-053 |
| P11-T03 — Prebook from unavailable customer demand | Convert only intended unavailable line(s) with customer/requested date/payment context; link to one outstanding replenishment requirement and later fulfilment. | Retry makes one prebook/demand. Unrelated invoice lines remain unchanged; fulfilled/cancelled demand closes appropriately and does not reorder forever. | FUNCTIONAL; OB04, INV-046 |
| P11-T04 — Customer details, approved contact destination and self-fill | Provide Generate link, Copy link and manual WhatsApp action plus an equivalent staff-assisted form. Capture Bangalore/Outstation choice, full address, area/PIN, map link, alternate contact, instructions and relevant slot. Save contacts only to the approved authorized device/account. | Correct customer gets the same working link; invalid/expired links expose no unrelated records. Staff-assisted/self-fill update the same delivery without re-entry. Contact failure is not silently successful or an invented handover blocker. | MIXED; OB06, OB09, INV-047, INV-048 |
| P11-T05 — Capacity and stock readiness are distinct | Keep details complete, scheduled slot, stock reserved, assembly ready and packed separate. Enforce configured capacity/cutoff on server including simultaneous requests. | A full slot cannot be overbooked. Completing a form does not fabricate stock readiness or reservation. Relevant missing prerequisite is visible. | FUNCTIONAL; OB10, INV-049 |
| P11-T06 — Simple checked walkout and outward once | For a known paid/authorized stocked walkout, verify exact invoice items/accessories, supplying location/unit and handover checklist including salesperson confirmation, then record one outward event without a delivery schedule. Preserve applicable existing checks; no additional dispatch approval is inferred. Reuse once-only outward rules in other modes. | Supplying location/unit reduces exactly once under retry/concurrency. Paid/authorized does not mean bank card settlement already received. No missing SKU is silently skipped. | MIXED; OB07, INV-045 |
| P11-T07 — Finish employee task while stock reconciliation stays open | When physical handover happened but system stock mismatches, offer Request supervisor help; retain source evidence and linked reconciliation owner/case. | Employee task can finish, but stock reconciliation remains open and visible. No invented stock, false delivered/stock-resolved state or silent write-off. | FUNCTIONAL; OB08 |
| P11-T08 — Find warehouse stock and request linked transfer | Show exact available source/bin/condition; reserve or request a transfer from delivery context with responsible notification. Confirm whether direct warehouse-to-customer fulfilment is allowed. | Retry creates one reservation/transfer; final outward deducts the actual supplying stock once. Warehouse and store are not both deducted for the same unit. | FUNCTIONAL; OB11, INV-044 |
| P11-T09 — Batch dispatch, route planning and carrier details | Reuse Bangalore batch workflow, Maps stops, driver/Porter information and outstation courier/LR tracking with clear current action. Distinguish multi-stop link from route optimization. | Scheduled eligible deliveries appear in correct batch; missing address handled; saved driver/courier details belong to intended dispatch. No claimed optimized route without an implemented optimizer. | MIXED; INV-050, INV-051, INV-052 |
| P11-T10 — Packing covers the full invoice | Show every invoice item, quantity and packing confirmation, including cycle, e-cycle charger, accessories and approved nontracked classes. | Check states persist by exact invoice line. Owner decides whether incomplete packing blocks dispatch or warns; no invisible untracked item is omitted. | MIXED; INV-056 |
| P11-T11 — Honest customer WhatsApp and tracking actions | Prepare correct on-the-way/dispatched/tracking updates from saved delivery data. Keep copy/open-compose/confirmed-send states distinct. | Wrong customer or stale tracking cannot be silently used. An opened WhatsApp window is not proof of message delivery; no automatic external send is enabled by this PRD. | MIXED; OB12, INV-055 |

### Phase 12 — Returns, secondhand stock and complaints

Link reverse movement, physical inspection and financial disposition without confusing requested pickup with returned saleable stock.

**Completion gate:** Customer return, exchange, reverse pickup, used-cycle intake/sale and complaint journeys have approved policies and repeat-safe stock/financial effects.

**Decisions/blockers to resolve:** Return/refund authority; pickup states; used-cycle valuation; condition/quarantine; invoice-unit match; complaint owner.

[Open phase work items and acceptance checks](phases/12-returns-secondhand-stock-and-complaints.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P12-T01 — Reverse pickup and exchange workflow | Define trigger, responsible role, states and original customer/delivery/invoice links. Separate request, scheduled collection, collected, physically received and resolved. | One approved example runs end-to-end; request/collection alone does not create saleable stock. Return and exchange retain distinct financial context. | FUNCTIONAL; OB13, INV-057 |
| P12-T02 — Secondhand intake and sale | Record exact used unit, condition, evidence, source exchange/purchase and invoice-linked sale. Refresh secondhand list/detail/actions. | Correct unit leaves available stock once; unknown invoice-unit mapping stays unresolved rather than guessing. Preserve sale audit history. | MIXED; INV-088 |
| P12-T03 — Delivery problem to linked complaint | Carry customer, original sale/delivery/items, problem/evidence and responsible queue into Customer Complaints and service follow-up. | No re-entered disconnected complaint or duplicate on retry. Customer-service handoff and permissions are visible. | MIXED; INV-054 |
| P12-T04 — Approved refund/credit and stock disposition | Review return quantity/reason, original financial source, approved refund/credit and stock adjustment separately. | No double refund/credit or duplicate stock addition. A supplier credit note, customer refund and physical return remain different events. | FUNCTIONAL; INV-087 |
| P12-T05 — Inspect and place returned stock | After physical receipt, record condition, quarantine/repair/resale decision, bin/location and product/unit identity. | Damaged/unidentified goods are not immediately available for sale. Rework links to service/assembly without duplicate units. | FUNCTIONAL; OB13; returns/condition contracts |

### Phase 13 — Expenses

Let staff record real store spending in a few understandable actions while keeping payer and evidence traceable.

**Completion gate:** Existing expense entry/presets/categories are revalidated and refined, with evidence retrieval, attribution and financial review intact.

**Decisions/blockers to resolve:** Approved categories/payment methods; source statements/chats; department versus payer meaning; receipt requirements and review/post policy.

[Open phase work items and acceptance checks](phases/13-expenses.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P13-T01 — Simple expense entry | Refine amount → category → payer/payment method → photo → submit, retaining necessary date/store without a redundant final review screen. | Phone/web staff can record150 and retrieve the same details/photo. Failed upload/save is clear and preserves entry. Existing working preset/wizard is reused. | MIXED; INV-003 |
| P13-T02 — Real categories and trustworthy presets | Derive categories from authorized bank data and the two regular spenders’ chats; keep tea/beverages, porter/delivery, transport and stationery as reviewed starting points. | Record source coverage and owner approval; zero bank lines/one chat is not proven two-spender/bank analysis. AI suggestions or fixed preset amounts are not treated as facts. | MIXED; INV-004, INV-005 |
| P13-T03 — Payer, store and department attribution | Distinguish who entered, who paid, reimbursement owed, store and department/cost purpose. Keep nonstaff payer handling and permissions understandable. | Reports/filtering retain correct attribution after reload. Store assignment alone is not a department model. | MIXED; INV-070 |
| P13-T04 — Expense evidence and finance integration | Keep receipt/photo, amount/date/payment reference, review and source posting distinct. Trace cash expenses into cash-close and authorized finance records once. | Retry/import cannot duplicate expense or reduce cash twice; rejected/missing evidence remains visible. No automatic bank transfer or new finance authority. | MIXED; INV-003/070; owner inventory/accounts integration |

### Phase 14 — Vendor finance, ledgers, discounts, credits and payments

Make inventory and accounts traceable together while preserving Zoho as official financial source and BCH Ops as operational/reconciliation overlay.

**Completion gate:** Entity-specific ledgers, source links, credits/discounts, payments and outstanding balances pass accountant-approved cases and reproduced integrity repairs.

**Decisions/blockers to resolve:** Legal entity/Zoho mapping; opening balances; recognition/valuation policy; discount terms/order; note types; payment accounts/post authority; TDS scope/rules.

[Open phase work items and acceptance checks](phases/14-vendor-finance-ledgers-discounts-credits-and-payments.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P14-T01 — Accounts home with useful actions | Refresh Accounts and desktop equivalent around payables, receivables, money to verify, missing evidence, supplier issues and unresolved cases. Explain each number and prepare/review/approve/post stage. | Every amount opens its same entity/period/population. Verify existing POS placement under Accounts instead of moving it again. Finance data is visible only with permitted scope. | MIXED; INV-059 |
| P14-T02 — Native vendor/brand ledgers and historical migration | Retain vendor-specific invoices/payments/credits/opening balances, claims/gaps, statement PDFs and issue updates separately for BCH/BCC. Reconcile old ledger-app data and links. | Signed sample migration balances match source and evidence stays retrievable. A new menu link does not count as migrated history. | MIXED; INV-061, INV-076 |
| P14-T03 — PO commitment → bill → receipt/unit → inventory value | Show PO commitments separately from recognized bill payables; trace supplier bill through expected/approved receipts and unit movement/assembly/outward. Explain asset quantity/value bridge to official books. | PO creation/internal transfer does not create duplicate purchase liability. Short receipt does not silently change supplier bill. Accountant approves recognition, cost allocation and cross-entity treatment. | FUNCTIONAL; Owner accounts attachment; PO01/PO02; ST03 |
| P14-T04 — Credit notes, expected brand credits and cash discounts | Separate expected claim, issued credit, unused balance and applied credit. Import credit and debit notes by immutable Zoho source ID, retaining correct note type, party and entity; apply approved CD terms/credits once, show net payable/captured/missed margin. | Import one eligible credit note and one eligible debit note, then repeat: correct type/party/entity and no duplicates. Known invoice calculation traces all terms and remaining balance; expected credit is neither cash nor received credit. Prevent double application and wrong-vendor/entity note use. | FUNCTIONAL; INV-011, INV-062, INV-064, INV-067 |
| P14-T05 — Evidence-backed vendor payments and Zoho posting | Record bank account/date/vendor/UTR or transaction reference/amount and exact bill allocations with related PO context. Post authorized payment to Zoho once and retain returned ID/state. | Allocation ownership and remaining payable validated. Any allowed unallocated amount is explicit. Unknown remote outcome is reconciled before retry; bank evidence is not authority to execute a bank transfer. | FUNCTIONAL; INV-063 |
| P14-T06 — Reproduce and repair historical finance integrity cases | Revalidate cross-vendor allocation, cash+discount over-settlement and payment amount/allocation disagreement on actual branch. Preserve diagnostic evidence and fix root causes after explicit logic approval. | VendorA payment cannot allocate vendor B bill. Bill 100 with cash 100+discount 20 cannot settle120 without a legitimate separate treatment. Submitted200/allocations 50 must expose/explain150, not lose it. | FUNCTIONAL; Historical accounts audit |
| P14-T07 — Ageing, overdue history and discount opportunity | Use approved invoice/due-date basis and actual paid-date history; show outstanding residuals,30/45-day groups, priority and CD opportunity/capture/loss. | Partial payment and late settlement do not reset true ageing or claim an unearned discount. Existing CD report is checked rather than duplicated. | MIXED; INV-077 |
| P14-T08 — Conditional TDS register and evidence | Inventory the reported TDS capability, then specify accountant-approved register, payee/period/deduction/challan/payment evidence and unresolved review. This is separate from owner-deferred GST pages. | Only proceed to detailed implementation with confirmed scope, approved rules and current source. No invented tax rates/dates or automatic tax payment/filing. | PLAN; INV-086 |

### Phase 15 — Bank, POS, cash and customer receivables

Show what money is truly received, pending, matched or unexplained without closing unresolved differences.

**Completion gate:** Cash, card, loan, bank and customer balances reconcile to approved source samples; unresolved money stays assigned and visible.

**Decisions/blockers to resolve:** Shift/register boundaries; bank account mappings/formats; MDR/fees/tolerances; loan source inputs; receivable ownership and sign-off policy.

[Open phase work items and acceptance checks](phases/15-bank-pos-cash-and-customer-receivables.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P15-T01 — Counter cash and daily/shift close | Compare counted cash with opening cash + cash receipts + evidenced cash-in − refunds/expenses/deposits/cash-out for the proper store/register/shift. | Expected/count/variance/actor/time and sign-off retained. Omitted cash movements cannot create a false match. No automatic loss-of-pay or write-off. | FUNCTIONAL; INV-065 |
| P15-T02 — Card/EDC batch settlement and charges | Link ICICI EDC/POS batch/email evidence to bank credit; show gross, documented MDR/charges/adjustments, expected net, received net and remaining difference. | Expected10000/received 9500 retains500 unresolved unless separately evidenced charges explain it. A95% threshold alone cannot mean Fully matched. | FUNCTIONAL; INV-066 |
| P15-T03 — Loan approval/disbursement/settlement cases | Link each Bajaj/finance sale to approval, expected payout, actual disbursement/fees and bank settlement. Separate customer down-payment from finance clearing. | Approval is not cash received; partial payouts and missing reference stay pending. Authorized export/API/portal inputs are established, not assumed. | FUNCTIONAL; INV-068 |
| P15-T04 — Customer/corporate receivables and imported payments | Show authoritative invoice balance, historical payments/credits and pending amount. Separate customer due from card/loan settlement transit to avoid counting the same money twice. | Source part-paid balance4000 does not import as10000 outstanding. Customer payments retain invoice/source identity, permitted allocations and date/reference. | FUNCTIONAL; INV-069 |
| P15-T05 — Four-bank statement reconciliation | Map ICICI, HDFC Hub, Centre HDFC and Dhanlaxmi inputs; deduplicate overlapping statement imports and propose traceable matches with source timestamps. Provide selected-week review with a configured sign-off owner and retained sign-off evidence. | For a selected week, opening/closing/matched/unmatched totals reconcile by account and the authorized weekly sign-off retains actor/time/evidence. Empty un-fetched lists are not proof of integration failure; ambiguous AI matches require review. | FUNCTIONAL; INV-074 |
| P15-T06 — Unexplained transaction clarification queue | Assign unmatched credits/debits to configured clarification owner; retain accountant/owner notes, evidence and approved final mapping. | Suspense entry remains visible until approved resolution; no silent deletion or arbitrary revenue/expense categorization. | MIXED; INV-075 |
| P15-T07 — Financial matching integrity and reporting acceptance | Revalidate settlement equality, receivable balances, duplicate transactions, partial allocations and source-import timing across customer/card/loan/bank paths. | All matched statuses reconcile gross-to-net with explainable residuals; one transaction cannot satisfy two incompatible allocations. No false success on failed source loads. | FUNCTIONAL; Historical accounts audit; INV-065/066/068/069/074 |

### Phase 16 — Unified learning and LMS

Make Product School, Sales and Content Training feel like one learning experience while preserving content depth and real assessment records.

**Completion gate:** All 34 Inventory LMS routes plus reconciled neighbouring Academy states preserve fields, permissions, saves, assessments and author workflows on phone/web.

**Decisions/blockers to resolve:** Deployed training source/auth mapping; eligible lessons/common topics; current revision/retry policy; practice backend/demo treatment; author/reviewer roles.

[Open phase work items and acceptance checks](phases/16-unified-learning-and-lms.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P16-T01 — Reconcile Inventory LMS and neighbouring training | Match training.bicyclecare.in deployment to actual source, routes/content/account IDs and Academy. Verify safely: opening legacy learning screens may write progress/XP. | Observed live name+PIN login is not silently replaced by source account+password or Ops access code. Record which app owns each lesson/progress/content object. | READ/PLAN; LMS live follow-up; neighbouring source map |
| P16-T02 — One Learn shell with relevant training first | Use relevant training first and permitted Browse. Harmonize Product School, Sales, Content, guides, learning record and return paths; preserve intended showroom/customer mode. Track the meeting recording as approved linked training material with an owner and restricted destination; this PRD does not upload it. | Resume opens an eligible next step. Route aliases/deep links and cross-app Back remain valid. Role filtering is not falsely called access enforcement. The approved training recording link is accessible only to the intended audience. | MIXED; INT04 |
| P16-T03 — Reliable lesson/quiz saves and grading | Reproduce client/API path, payload and response mismatches; save drafts/answers on error. Enforce authoritative grading and avoid sending answer keys to learners. | A success/completion state requires confirmed persistence; tests cover denied/stale/retry cases. New progress tracking is lessons/quizzes only—no new practical-supervisor stage. | FUNCTIONAL; L01–L04/L13; API parity matrix |
| P16-T04 — Consistent eligible content and truthful progress | Use the same lesson universe for lists, resume and denominator. Distinguish historical completion, latest attempt and current content revision; clarify common/Everyone topics. | All assigned active courses appear appropriately, not only first result. Failed retake and old completed revision are displayed truthfully. Changes to rewards/retries require approval. | FUNCTIONAL; L06/L07/L11/L12/L14; NL03–NL06 |
| P16-T05 — Product School depth and editing | Preserve product/variant identity, quick reference/full study, seven study groups, chapters/anatomy/limitations/offers/sources/assessment and all 76 field contracts with publication/revision/conflict states. | Field parity reviewed; add/remove/reorder and validation work beyond bounded prototype. Learning reference specs do not masquerade as live stock or billing price. | MIXED; Neighbour Product School depth; Academy supplement; L09/NL08 |
| P16-T06 — Content training and script workbook | Preserve lessons, notes/bookmarks/questions and all 14 workbook fields; distinguish Save/Submit, feedback, changes requested, approval and archive/history. | Existing owner/script review survives. The rejected new competency stage does not authorize removing existing script review/written-answer rules; multiple simultaneous projects need separate feature approval. | MIXED; Academy workbook contracts; NL07/NL09 |
| P16-T07 — Honest guides, practice, compare, results and rank | Refresh product comparison, videos, guides, flashcards, practice/scenarios, results/rank and announcements/research. Separate demo from real scores and error from empty. | Failed practice API cannot silently produce a real-looking fixed85 assessment. Unsupported winner heuristics/rank 1 do not mislead. Real AI practice/evaluation is a separate approved backend proposal. | MIXED; L08/L12/L14; earlier live LMS review |
| P16-T08 — Authoring/admin and media lifecycle | Refresh courses/lessons/questions/product/content editors, publication, source/media upload and settings, retaining authorized roles and revision history. | Required fields, draft/publish validation, uploads, stale edits and conflicts are accepted; no silent content loss when consolidating apps. | MIXED; All LMS author/admin routes; Academy nested-state contracts |
| P16-T09 — Learning assignments, reports and permission checks | Show assigned/relevant content and lesson/quiz history accurately by permitted role. Reconcile results, rank and reports to source records and entity scope. | Page and API rights agree; browsing allowed topics does not expose hidden material. No practical-skill approval stage or invented incentive is added. | MIXED; Lessons/quizzes-only answer; LMS permissions findings |

### Phase 17 — Workshop/service operations

Apply the same meaningful phone/web design to service workspaces while preserving the separate service workflow and existing records.

**Completion gate:** All owned13 Inventory service/review routes and 22 neighbouring Service routes have mapped contracts and accepted role workflows or explicit consolidation decisions.

**Decisions/blockers to resolve:** Which service app/source is active; job/parts/billing authority; customer promise and handover stages; review and incentive rules.

[Open phase work items and acceptance checks](phases/17-workshop-service-operations.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P17-T01 — Reconcile service workspaces and sources | Map Inventory services, neighbouring service app, roles, sessions and jobs before consolidating navigation. Refresh each role landing workspace with relevant next action. | Do not rebuild all source-present service features as missing. Preserve current server-backed session security and job IDs; explain overlap/aliases. | READ/PLAN; Cross-app Service22-route register; Inventory services census |
| P17-T02 — Counter intake and queue | Make job/customer/bicycle intake and waiting queue easy, with issue, promise/date, location, evidence and next responsibility. | One customer/job entered once; staff can find/resume exact queue item. Required versus optional information and failure states are clear. | MIXED; Counter/intake/queue service capabilities |
| P17-T03 — Supervisor assignment and mechanic work | Show assign/start/hold/reassign/complete actions, owner and priority with job evidence and next step. | Mechanic sees own actionable jobs; supervisor sees exceptions and workload. Existing decisions/permissions are preserved unless separately approved. | MIXED; Manager/mechanic/service assembly source capabilities |
| P17-T04 — Parts, customer promise and updates | Keep parts need/availability, authorized approval, customer commitment and updates with the job. Show blocked reason and help route. | No promise or parts availability is invented; stock-linked part movements are explicit and repeat-safe under approved item-class scope. | MIXED; Service job and updates sections; cross-app feature register |
| P17-T05 — Billing, pickup and collections | Refresh service pricing/billing/pickup and collection review with source evidence, amounts and paid/pending/handover meanings. | Collection confirmation, bank settlement and physical handover remain distinct; no duplicate finance/stock effect when moving between apps. | MIXED; Service billing/collections/counter source routes |
| P17-T06 — Handover, customer care, history and reviews | Provide job completion evidence, handover checklist, history, care follow-up and correctly scoped public customer review. | Review link identifies permitted job/customer context; customer history remains private. Complaint links retain original job/sale. | MIXED; History/customer review/handover service capabilities |
| P17-T07 — Manager reports, prices and permitted incentives | Refresh reports, price maintenance, service revenue, performance and existing incentive views with attributable source records. | Reports drill down; old source earnings do not imply full payroll. Any changed incentive formula needs explicit approval. | MIXED; Service prices/reporting/growth/incentive capabilities |
| P17-T08 — Service media, learning and operational links | Keep uploads/photos, updates, relevant training/workshops and SOP/help in the common design language with safe return to the job. | All relevant feature panels in the60-entry cross-app register are dispositioned; external pages are not left as unexplained context switches. | MIXED; Cross-app service feature register; shared app experience request |

### Phase 18 — Reports, forecasting and Sheets review

Turn stock and finance records into trustworthy decisions, filtered exports, daily plans and clearly labelled forecasts.

**Completion gate:** Reports reconcile to their source grain; exports match filters; forecast and Sheet mirror behavior have approved inputs and repeat-safe acceptance.

**Decisions/blockers to resolve:** Metric definitions; forecast horizon/signals; min/max targets; monitoring recipients; Sheet layout, direction, refresh and sharing policy.

[Open phase work items and acceptance checks](phases/18-reports-forecasting-and-sheets-review.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P18-T01 — Reports by site/floor/bin/brand/category | Refresh stock, movement, purchase, condition, bin, floor and operational report entry/detail with useful filters and clear source date/period. | Known unit/quantity reconciles across all five dimensions; unknown data is distinct from0. Counts and drill-downs use identical filters. | MIXED; INV-031, INV-091 |
| P18-T02 — Exact filtered exports | Offer clearly labelled Excel/PDF/available formats and practical print/share views for the same filtered source population. | Export rows/totals/site/period match screen, not unfiltered data. Cost and private fields obey permissions; empty/error export states are clear. | MIXED; ST05 |
| P18-T03 — Demand forecast and replenishment explanation | Show observed sales separately from forecast; declare seasonality, live/trending demand and planned marketing inputs, source window, confidence/limitations and lead-time restock window. Include approved accessories/free gifts scope. | Known sample is reproducible; missing history is visible. Forecast is not guaranteed demand or an automatic unapproved PO. Targets respect cash-flow policy. | FUNCTIONAL; ST04, INV-012 |
| P18-T04 — Fast-mover stock-out alerts | Use approved high-velocity products/accessories, location thresholds, observation window and recipients; show why the alert exists and next permitted action. | Qualifying shortage visible at correct site with source data; repeated checks do not duplicate demand/transfers or spam alerts. | FUNCTIONAL; INV-078 |
| P18-T05 — Turn today’s stock into tomorrow’s work | Link current stock/condition shortages to assigned build, count, transfer or procurement work with owner/due time and KB plan reference. | One stock need produces accountable work rather than duplicate disconnected tasks. Job types and priority rules are approved. | FUNCTIONAL; INV-092 |
| P18-T06 — Google Sheets as review mirror | Mirror approved counts/stock/movements by agreed file/tab/brand with source IDs, sync time and stale/error status. Application remains operational source unless an explicit alternative is approved. | Retry appends no duplicate movement rows. Sheet failure never rolls back or rewrites approved stock; arbitrary Sheet edits do not automatically change app stock. | FUNCTIONAL; INT01 |
| P18-T07 — Inventory value and financial reconciliation reports | Expose quantity-to-value and purchase/payment/credit/expense/CD bridges to official sources with separate entity and period. | Accountant-approved sample reconciles; internal transfers do not create revenue or extra asset. Valuation rules are approved in P14 before reporting. | MIXED; Owner accounts attachment; ST03; finance report census |
| P18-T08 — Operational analytics versus camera analytics | Define floor decisions, source freshness, assignment backlog and manager exceptions. Keep workflow analytics separate from camera footfall and CCTV viewing. | Every metric answers an agreed decision and traces to a record; no synthetic productivity score or privacy-expanding access is introduced. | MIXED; INV-090 |

### Phase 19 — Integrations, central users, settings and utilities

Provide reliable connected apps and one accountable user lifecycle, with explicit authority and recoverable integration states.

**Completion gate:** Approved integrations/configuration and user lifecycle contracts pass app-by-app tests; unrelated UI rollout does not depend on unapproved organization-wide SSO.

**Decisions/blockers to resolve:** Stable person ID/SSO strategy; per-app entitlements; migration/revocation; Zoho/Tally ownership; notification/contacts/storage/API inputs; CCTV authorized viewer setup.

[Open phase work items and acceptance checks](phases/19-integrations-central-users-settings-and-utilities.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P19-T01 — Central person and verified account links | Design one People & Access home with stable person identity and verified links to existing Ops, KB, Service and Learning accounts; choose SSO/linking strategy after source comparison. | No merge by approximate name or automatic all-app access. Existing access-code/PIN/password methods stay unless separately approved migration defines compatibility and rollback. | FUNCTIONAL; Central-user proposal; owner create-once request |
| P19-T02 — Provisioning, change and revocation lifecycle | Create approved app entitlements with per-app pending/success/failure; repeat-safe account creation, role/site changes, suspension, revocation/session invalidation and audit history. | One failed app provisioning does not show universal access success. Revoked access is tested in each app. Access administrator gets no implied finance approval authority. | FUNCTIONAL; Central-user proposal |
| P19-T03 — Zoho–Ops–Tally reconciliation contract | Define supported source interfaces, organization/company mappings, object IDs, import/export direction and conflict ownership. Start with reconciled read/export samples before any write-back. | Zoho official finance, Ops physical operations and Tally check roles are explicit. No last-write-wins cross-system overwrites, duplicate posting or unapproved live credentials in artifacts. | FUNCTIONAL; Earlier owner accounts attachment |
| P19-T04 — Connected services and honest sync health | Refresh approved Google Contacts, PO SMTP/Gmail, WhatsApp preparation, Maps, Zoho and relevant app links. Show configured/disconnected/stale/permission/failure states and safe recovery. | Connected label reflects real authorization; correct account/entity and source references visible. No actual email/message, payment or contact sync is executed by this planning deliverable. | MIXED; INV-035/036/047/051/063/064; settings integrations |
| P19-T05 — Storage, AI, templates and operational settings | Refresh storage/provider health/upload limits, AI settings, WhatsApp templates, shortcuts, generic more/settings and other utilities without exposing secrets. | Each source setting/action has purpose/permission/validation; uploads retain evidence; AI output is reviewed where consequential. No credentials embedded in PRD/design/exports. | MIXED; Settings/storage/AI/templates/shortcuts source census |
| P19-T06 — Activity trail and authorized CCTV request | Make activity history/filtering readable and show actor/time/source/outcome. Record CCTV viewer setup as an owner-authorized operational request, not permission granted by a design screen. | Sensitive activity is scoped; viewer access is separately configured/confirmed by an authorized person. No password sharing or automatic CCTV grants. | MIXED; INT03 |
| P19-T07 — KB and cross-app boundaries | Disposition all 32 neighbouring route records and 60 feature sections. Link operational Today/My Role/tasks/SOPs/review to P04, reporting to P18, access here; review unrelated owner capture/ideas/retailers as conditional connector contracts. | No visible app/feature entry is silently omitted or treated as automatically merged. Each preserved external screen has a clear identity/return path; unrelated new KB product scope needs owner agreement. | PLAN; Cross-app register; owner overall ecosystem request |

### Phase 20 — End-to-end acceptance and controlled release

Close the complete delivery with traceable phone/web behavior, approved logic, current deployment and operator acceptance.

**Completion gate:** All in-scope task/route/ticket dispositions are accepted or explicitly deferred; release evidence and rollback/handoff are complete. No unresolved critical integrity control is hidden.

**Decisions/blockers to resolve:** Release owner, accepted conditional scope, rollout sequence, rollback/migration plan and authorized production deployment.

[Open phase work items and acceptance checks](phases/20-end-to-end-acceptance-and-controlled-release.md).

| Work item | Required outcome | Acceptance evidence | Change type / traceability |
| --- | --- | --- | --- |
| P20-T01 — Close every screen and nested state | Use route ownership ledger plus neighbouring supplements to verify purpose, fields/actions, phone/web, all applicable nested states and permissions on actual release build. | Every owned row has current evidence and decision. Alias/placeholder consolidation is explicit; newly found surfaces are added. No claim that165 routes equals165 distinct finished designs. | VERIFY; Full route/state census |
| P20-T02 — Run cross-module integrity scenarios | Execute receipt→bin/unit→assembly→transfer→outward→return/audit plus PO/bill/payment/bank/value and learner/service/access scenarios with safe fixtures. | All 20 retained meeting cases and additional master controls pass, including concurrency/retry/unknown-result/denied access and authoritative source balances. | VERIFY; Meeting AT01–AT20; master task acceptance |
| P20-T03 — Observe real operator usability | Test representative receiver/sender/counter/mechanic/finance/reviewer tasks on phone and desktop. Observe task success, wrong actions, hesitation and unnecessary clicks; revise with the owner. | Staff can explain next action and consequence without training prompts; no arbitrary30-second physical-task target. Camera/keyboard/scanner and low-bandwidth recovery are usable. | VERIFY; Owner audience and simplicity instructions |
| P20-T04 — Approved code, checks, migration and controlled rollout | Use reviewable branches/PRs and required npm run build plus relevant focused workflow/permission checks. Verify affected pages, data migration and rollback before authorized production release. | Build/page evidence and deployed commit recorded per phase; no direct main commit/push. Each logic change has prior explicit owner approval and a concrete file/impact plan. | VERIFY; AGENTS.md workflow; UI-only implementation boundary |
| P20-T05 — Developer handoff and phase closeout | Deliver final PRD/design versions, phase/task/ticket/route dispositions, known limitations and support/rollback notes. Require Anti Gravity/Pandey status updates with evidence and next action. | Owner can identify current active phase, exact blocked task, dependency, accountable next action and proof of acceptance. No phase closes from a model assertion alone. | VERIFY; Current phased-delivery request |
