# Phase 16 — Unified learning and LMS

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P16 of 20 · Planning status: NEEDS_BASELINE

Make Product School, Sales and Content Training feel like one learning experience while preserving content depth and real assessment records.

## Inputs and dependency gate

Dependencies: P01, P02, P03.

**Decisions/input risks:** Deployed training source/auth mapping; eligible lessons/common topics; current revision/retry policy; practice backend/demo treatment; author/reviewer roles.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P16-T01 — Reconcile Inventory LMS and neighbouring training

- **Outcome:** Match training.bicyclecare.in deployment to actual source, routes/content/account IDs and Academy. Verify safely: opening legacy learning screens may write progress/XP.
- **Acceptance:** Observed live name+PIN login is not silently replaced by source account+password or Ops access code. Record which app owns each lesson/progress/content object.
- **Change type:** READ/PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Authenticated training screens not previously verified; source/deployment mismatch. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** LMS live follow-up; neighbouring source map; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T02 — One Learn shell with relevant training first

- **Outcome:** Use relevant training first and permitted Browse. Harmonize Product School, Sales, Content, guides, learning record and return paths; preserve intended showroom/customer mode. Track the meeting recording as approved linked training material with an owner and restricted destination; this PRD does not upload it.
- **Acceptance:** Resume opens an eligible next step. Route aliases/deep links and cross-app Back remain valid. Role filtering is not falsely called access enforcement. The approved training recording link is accessible only to the intended audience.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Confirmed LMS answers; INT04; L05/L06; NL01/NL02; retained meeting IDs: INT04; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T03 — Reliable lesson/quiz saves and grading

- **Outcome:** Reproduce client/API path, payload and response mismatches; save drafts/answers on error. Enforce authoritative grading and avoid sending answer keys to learners.
- **Acceptance:** A success/completion state requires confirmed persistence; tests cover denied/stale/retry cases. New progress tracking is lessons/quizzes only—no new practical-supervisor stage.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Historical source contract gaps; reproduce on matched build. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** L01–L04/L13; API parity matrix; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T04 — Consistent eligible content and truthful progress

- **Outcome:** Use the same lesson universe for lists, resume and denominator. Distinguish historical completion, latest attempt and current content revision; clarify common/Everyone topics.
- **Acceptance:** All assigned active courses appear appropriately, not only first result. Failed retake and old completed revision are displayed truthfully. Changes to rewards/retries require approval.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** L06/L07/L11/L12/L14; NL03–NL06; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T05 — Product School depth and editing

- **Outcome:** Preserve product/variant identity, quick reference/full study, seven study groups, chapters/anatomy/limitations/offers/sources/assessment and all 76 field contracts with publication/revision/conflict states.
- **Acceptance:** Field parity reviewed; add/remove/reorder and validation work beyond bounded prototype. Learning reference specs do not masquerade as live stock or billing price.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Neighbour Product School depth; Academy supplement; L09/NL08; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T06 — Content training and script workbook

- **Outcome:** Preserve lessons, notes/bookmarks/questions and all 14 workbook fields; distinguish Save/Submit, feedback, changes requested, approval and archive/history.
- **Acceptance:** Existing owner/script review survives. The rejected new competency stage does not authorize removing existing script review/written-answer rules; multiple simultaneous projects need separate feature approval.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Academy workbook contracts; NL07/NL09; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T07 — Honest guides, practice, compare, results and rank

- **Outcome:** Refresh product comparison, videos, guides, flashcards, practice/scenarios, results/rank and announcements/research. Separate demo from real scores and error from empty.
- **Acceptance:** Failed practice API cannot silently produce a real-looking fixed85 assessment. Unsupported winner heuristics/rank 1 do not mislead. Real AI practice/evaluation is a separate approved backend proposal.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** L08/L12/L14; earlier live LMS review; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T08 — Authoring/admin and media lifecycle

- **Outcome:** Refresh courses/lessons/questions/product/content editors, publication, source/media upload and settings, retaining authorized roles and revision history.
- **Acceptance:** Required fields, draft/publish validation, uploads, stale edits and conflicts are accepted; no silent content loss when consolidating apps.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** All LMS author/admin routes; Academy nested-state contracts; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P16-T09 — Learning assignments, reports and permission checks

- **Outcome:** Show assigned/relevant content and lesson/quiz history accurately by permitted role. Reconcile results, rank and reports to source records and entity scope.
- **Acceptance:** Page and API rights agree; browsing allowed topics does not expose hidden material. No practical-skill approval stage or invented incentive is added.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Lessons/quizzes-only answer; LMS permissions findings; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S103 | /staff-lms | src/app/(dashboard)/staff-lms/page.tsx |
| S086 | /staff-lms/admin | src/app/(dashboard)/staff-lms/admin/page.tsx |
| S094 | /staff-lms/compare | src/app/(dashboard)/staff-lms/compare/page.tsx |
| S095 | /staff-lms/flashcards | src/app/(dashboard)/staff-lms/flashcards/page.tsx |
| S096 | /staff-lms/leaderboard | src/app/(dashboard)/staff-lms/leaderboard/page.tsx |
| S098 | /staff-lms/learn | src/app/(dashboard)/staff-lms/learn/page.tsx |
| S101 | /staff-lms/learning | src/app/(dashboard)/staff-lms/learning/page.tsx |
| S105 | /staff-lms/playbooks | src/app/(dashboard)/staff-lms/playbooks/page.tsx |
| S106 | /staff-lms/practice | src/app/(dashboard)/staff-lms/practice/page.tsx |
| S108 | /staff-lms/product-learning | src/app/(dashboard)/staff-lms/product-learning/page.tsx |
| S110 | /staff-lms/products | src/app/(dashboard)/staff-lms/products/page.tsx |
| S111 | /staff-lms/profile | src/app/(dashboard)/staff-lms/profile/page.tsx |
| S113 | /staff-lms/quizzes | src/app/(dashboard)/staff-lms/quizzes/page.tsx |
| S114 | /staff-lms/rank | src/app/(dashboard)/staff-lms/rank/page.tsx |
| S116 | /staff-lms/videos | src/app/(dashboard)/staff-lms/videos/page.tsx |
| S083 | /staff-lms/admin/announcements | src/app/(dashboard)/staff-lms/admin/announcements/page.tsx |
| S084 | /staff-lms/admin/courses | src/app/(dashboard)/staff-lms/admin/courses/page.tsx |
| S085 | /staff-lms/admin/dashboard | src/app/(dashboard)/staff-lms/admin/dashboard/page.tsx |
| S087 | /staff-lms/admin/products | src/app/(dashboard)/staff-lms/admin/products/page.tsx |
| S088 | /staff-lms/admin/research | src/app/(dashboard)/staff-lms/admin/research/page.tsx |
| S089 | /staff-lms/admin/scenarios | src/app/(dashboard)/staff-lms/admin/scenarios/page.tsx |
| S090 | /staff-lms/admin/settings | src/app/(dashboard)/staff-lms/admin/settings/page.tsx |
| S091 | /staff-lms/admin/team | src/app/(dashboard)/staff-lms/admin/team/page.tsx |
| S092 | /staff-lms/admin/tips | src/app/(dashboard)/staff-lms/admin/tips/page.tsx |
| S093 | /staff-lms/admin/videos | src/app/(dashboard)/staff-lms/admin/videos/page.tsx |
| S097 | /staff-lms/learn/[moduleId] | src/app/(dashboard)/staff-lms/learn/[moduleId]/page.tsx |
| S099 | /staff-lms/learn/weekly-test | src/app/(dashboard)/staff-lms/learn/weekly-test/page.tsx |
| S100 | /staff-lms/learning/[moduleId] | src/app/(dashboard)/staff-lms/learning/[moduleId]/page.tsx |
| S102 | /staff-lms/learning/weekly-test | src/app/(dashboard)/staff-lms/learning/weekly-test/page.tsx |
| S104 | /staff-lms/playbooks/[id] | src/app/(dashboard)/staff-lms/playbooks/[id]/page.tsx |
| S107 | /staff-lms/product-learning/[id] | src/app/(dashboard)/staff-lms/product-learning/[id]/page.tsx |
| S109 | /staff-lms/products/[id] | src/app/(dashboard)/staff-lms/products/[id]/page.tsx |
| S112 | /staff-lms/quizzes/[id] | src/app/(dashboard)/staff-lms/quizzes/[id]/page.tsx |
| S115 | /staff-lms/showroom/[id] | src/app/(dashboard)/staff-lms/showroom/[id]/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

Also review the neighbouring Training/Academy supplement:33 source pages with 28 overlapping concepts,16 Academy entrypoints,37 URL states,43 nested contracts and 76 product fields. These are not additive Inventory route counts.

## Completion gate

All 34 Inventory LMS routes plus reconciled neighbouring Academy states preserve fields, permissions, saves, assessments and author workflows on phone/web.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P16
Status: NEEDS_BASELINE | READY | IN_PROGRESS | BLOCKED | IN_REVIEW | ACCEPTED
Active work-item ID:
Owner / reviewer:
Verified current behavior and residual gap:
UI/design evidence:
Functional difference / explicit approval link:
Branch / PR / commit:
Preview or deployed build:
Checks and affected-page evidence:
Exact blocker / blocker owner:
Next action:
Last updated:
Acceptance decision / evidence:
```
