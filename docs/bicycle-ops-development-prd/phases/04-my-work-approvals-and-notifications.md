# Phase 04 — My Work, approvals and notifications

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P04 of 20 · Planning status: NEEDS_BASELINE

Make My Work the single personalized dashboard and open each person’s exact next permitted step.

## Inputs and dependency gate

Dependencies: P01, P02, P03.

**Decisions/input risks:** Priority and stuck rules; review hierarchy; responsibility fallback; notification channels and delivery expectations.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P04-T01 — One personalized My Work home

- **Outcome:** Replace the duplicate conceptual Dashboard/My Work split with one home: work needing my action, urgent first, then due today and waiting on others. Only show role-relevant information.
- **Acceptance:** Login/home and navigation resolve consistently. Cards open exact records and next steps, not generic module lists. Routing/redirect changes are explained before implementation.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** My Work is live but source mismatch and only partial personalized feeds established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** UX04; INV-058; My Work functional-change register; retained meeting IDs: UX04; historical tickets: INV-058.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P04-T02 — Task contracts and truthful counts

- **Outcome:** Every task shows action, item/quantity, location, due time, why it needs me, help and decision authority. Separate employee-task completion from business-case closure.
- **Acceptance:** Task, badge, search and drill-down counts agree under the same filters. Unknown/error states do not show zero. The reconciliation-open delivery exception remains visible to its owner.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** UX04; OB08; six role-dashboard specifications; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P04-T03 — One understandable approval inbox

- **Outcome:** Present PO, inbound, audit and applicable transfer/outward reviews with evidence, version, difference and consequence before Approve/Send back. Preserve each process’s configured rules.
- **Acceptance:** A reviewer sees what stock or financial effect an action has. Stale submissions, denied approval and self-approval restrictions are handled; retry cannot post twice.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-060; receiving/audit approval choices; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P04-T04 — Actionable notifications and return paths

- **Outcome:** Notify the correct permitted role/site, with source/destination, exact item, next step and clear read/waiting state. Preserve recoverable notification failures.
- **Acceptance:** Opening receipt/transfer/audit/delivery alerts lands on the exact next step. No arbitrary person or automatic external WhatsApp sending is configured by this PRD.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** TR07; AU01; INV-044; notification routes; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P04-T05 — Link KB daily plans, SOPs and operational work

- **Outcome:** Connect Today/My Role/tasks/SOP/help and review to the exact Ops record without making a second disconnected task copy. Choose which system owns assignment/status.
- **Acceptance:** One task retains identity across apps; permitted learning/SOP opens and returns to work. KB owner-only capture/decisions remain appropriately scoped.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INT02; KB cross-app register; retained meeting IDs: INT02; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P04-T06 — Role dashboard information and escalation

- **Outcome:** Provide receivers pending counts/shortages, senders ready dispatch, receivers in-transit arrivals, auditors assigned bins/due counts, mechanics builds/issues, finance money to verify, managers exceptions and reviewers decisions. Show only useful metrics.
- **Acceptance:** Every displayed number has a source population and drill-down. Define stuck thresholds before calculating stuck; no invented SLA or hidden authority.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-058/092; role dashboard research; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S165 | /work | Live-only/unmatched source |
| S041 | / | src/app/(dashboard)/page.tsx |
| S155 | /desktop | src/app/desktop/page.tsx |
| S010 | /approvals | src/app/(dashboard)/approvals/page.tsx |
| S040 | /notifications | src/app/(dashboard)/notifications/page.tsx |
| S034 | /more/alerts | src/app/(dashboard)/more/alerts/page.tsx |
| S078 | /settings/approvals | src/app/(dashboard)/settings/approvals/page.tsx |
| S080 | /settings/notifications | src/app/(dashboard)/settings/notifications/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Real employee task feeds, approval queues and notifications reconcile to the same scoped records and are accepted by representative roles.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P04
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
