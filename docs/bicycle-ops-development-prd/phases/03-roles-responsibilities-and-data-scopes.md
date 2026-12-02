# Phase 03 — Roles, responsibilities and data scopes

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P03 of 20 · Planning status: NEEDS_BASELINE

Define who can see, prepare, act, review, approve and correct each process without assigning named people.

## Inputs and dependency gate

Dependencies: P01.

**Decisions/input risks:** Which roles may initiate transfers, approve receipts/audits, correct stock, view cost, post finance and administer access; self-approval policy.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P03-T01 — Organizational responsibility templates

- **Outcome:** Review the 16 existing role templates and assign responsibilities rather than names: receiving, sending, receiving transfers, auditing, assembly, sales/dispatch, service, purchasing, finance, management and access administration.
- **Acceptance:** Every operational step has a responsible role and escalation destination. No user is promoted or labelled by this PRD.
- **Change type:** PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Role-only proposal; user instruction not to label people; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P03-T02 — Role-to-app/action entitlement matrix

- **Outcome:** Separate view/create/edit/submit/approve/dispatch/receive/correct/export/configure and cost access. Navigation preferences are not grants; access administration is not payment authority.
- **Acceptance:** Allowed and denied examples are documented for Ops, KB, Service and Learning; implement only separately approved grant changes.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-060; central-user proposal; RBAC census; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P03-T03 — Entity, site and cost visibility scopes

- **Outcome:** Keep BCH/BCC legal entities distinct from the four physical locations. Scope queries, counts, exports and costs with the same server rules.
- **Acceptance:** A user cannot discover another entity/site through search, counts, public URLs or exports. Canonical site mapping is approved before data merging.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-026/076; role and financial source contracts; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P03-T04 — People and profile management within current auth

- **Outcome:** Refresh team, permissions, store/warehouse assignment and profile screens with clear active/suspended state and current access summary. Preserve the existing account model during the UI refresh.
- **Acceptance:** Current user edits and errors are understandable; role/site changes are explicitly reviewed. Cross-app creation/revocation remains P19, not implied by this UI.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Team/profile route census; user-management request; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P03-T05 — Enforce operator/reviewer/corrector separation

- **Outcome:** Show decision power at the action point and verify corresponding API checks. Support configured responsibility rather than hardcoded named approvers.
- **Acceptance:** Operator cannot bypass required receipt/audit approval. Exact transfer receipt uses its agreed rule; no universal second transfer approval is silently added.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-060; confirmed receiving/transfer/audit choices; retained meeting IDs: none; historical tickets: INV-060.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S134 | /team | src/app/(dashboard)/team/page.tsx |
| S132 | /team/[id] | src/app/(dashboard)/team/[id]/page.tsx |
| S133 | /team/new | src/app/(dashboard)/team/new/page.tsx |
| S136 | /team/permissions | src/app/(dashboard)/team/permissions/page.tsx |
| S135 | /team/permissions/gaps | src/app/(dashboard)/team/permissions/gaps/page.tsx |
| S159 | /desktop/team | src/app/desktop/team/page.tsx |
| S045 | /profile | src/app/(dashboard)/profile/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Role/action/site/entity matrix and operator/reviewer boundaries are accepted; server permission checks are verified on the selected implementation.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P03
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
