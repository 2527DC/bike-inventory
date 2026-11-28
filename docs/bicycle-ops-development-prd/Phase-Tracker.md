# Phase tracker

**Total:20 phases.** This is the initial planning snapshot. NEEDS_BASELINE means the actual developer status is not yet reconciled; it is not a claim that all development is unstarted. Actual owner/PR/build/acceptance remain blank until confirmed. Use [Phase-tracker.json](Phase-tracker.json) for structured updates.

| Phase | Scope | Execution status | Owner | Active task / blocker | Next action |
| --- | --- | --- | --- | --- | --- |
| P01 | Baseline reconciliation and delivery register | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P02 | Shared responsive UI, login and navigation | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P03 | Roles, responsibilities and data scopes | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P04 | My Work, approvals and notifications | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P05 | Catalog, stock, locations, bins and barcodes | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P06 | Purchasing, replenishment and vendors | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P07 | Inbound and physical receipt | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P08 | Stock transfers and movement documents | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P09 | Stock audit and reconciliation | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P10 | Assembly and vendor issues | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P11 | Outbound, prebooking and deliveries | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P12 | Returns, secondhand stock and complaints | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P13 | Expenses | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P14 | Vendor finance, ledgers, discounts, credits and payments | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P15 | Bank, POS, cash and customer receivables | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P16 | Unified learning and LMS | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P17 | Workshop/service operations | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P18 | Reports, forecasting and Sheets review | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P19 | Integrations, central users, settings and utilities | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |
| P20 | End-to-end acceptance and controlled release | NEEDS_BASELINE | Unassigned | Current execution unconfirmed | Reconcile actual build/PR/work in P01 |

## Status rules

| Status | Meaning |
| --- | --- |
| NEEDS_BASELINE | Current source/deployed/developer state not reconciled. |
| READY | Dependencies, owner and concrete scope/required approvals are satisfied. |
| IN_PROGRESS | Active work-item ID and branch/design evidence exist. |
| BLOCKED | Named task cannot proceed due to a stated input/dependency/approval; blocker owner and next action recorded. |
| IN_REVIEW | Evidence-backed result awaits reviewer/owner acceptance. |
| ACCEPTED | Current-build checks and phase criteria passed, and designated reviewer/owner accepted. |
| DEFERRED | Explicitly excluded or future conditional scope, with reason; never counted as accepted delivery. |

Keep separate columns for design acceptance, source implementation, deployed parity, functional approval and workflow acceptance. A code-present historical ticket is neither automatically accepted nor automatically missing. Calculate progress only after the current in-scope denominator and completed evidence are established. No invented percentages or duration estimates are supplied.

## Each developer update must contain

```text
Date/time:
Phase / active task ID:
Owner / reviewer:
Status and change since previous update:
Verified existing behavior / residual gap:
Design/source/PR/build links:
Explicit functional approval reference, if applicable:
Checks performed / acceptance evidence:
Exact blocker / blocker owner / dependency:
Next concrete action:
Acceptance decision or remaining work:
```

The owner can ask “Show all BLOCKED tasks grouped by blocker owner” or “Show P07 tasks without acceptance evidence.” A phase is not complete merely because its primary screen looks different. A blocker should not disappear when the employee task is finished but the reconciliation case remains open.
