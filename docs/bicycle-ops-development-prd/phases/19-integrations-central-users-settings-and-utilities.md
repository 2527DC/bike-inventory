# Phase 19 — Integrations, central users, settings and utilities

[Master PRD](../Bicycle-Ops-Phased-Development-PRD.md) · P19 of 20 · Planning status: NEEDS_BASELINE

Provide reliable connected apps and one accountable user lifecycle, with explicit authority and recoverable integration states.

## Inputs and dependency gate

Dependencies: P01, P02, P03.

**Decisions/input risks:** Stable person ID/SSO strategy; per-app entitlements; migration/revocation; Zoho/Tally ownership; notification/contacts/storage/API inputs; CCTV authorized viewer setup.

Dependencies may be satisfied by a signed contract/design/source baseline for independent presentation work; a stock/finance/auth mutation requires its real implementation and approval dependencies. Do not use the numbering as an excuse to postpone a reproduced critical integrity defect.

## Work items

### P19-T01 — Central person and verified account links

- **Outcome:** Design one People & Access home with stable person identity and verified links to existing Ops, KB, Service and Learning accounts; choose SSO/linking strategy after source comparison.
- **Acceptance:** No merge by approximate name or automatic all-app access. Existing access-code/PIN/password methods stay unless separately approved migration defines compatibility and rollback.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Local user creation exists; cross-app provisioning/SSO not established. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Central-user proposal; owner create-once request; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P19-T02 — Provisioning, change and revocation lifecycle

- **Outcome:** Create approved app entitlements with per-app pending/success/failure; repeat-safe account creation, role/site changes, suspension, revocation/session invalidation and audit history.
- **Acceptance:** One failed app provisioning does not show universal access success. Revoked access is tested in each app. Access administrator gets no implied finance approval authority.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** New cross-app functional/security proposal. This is not current production acceptance.
- **Priority:** P0 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Central-user proposal; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P19-T03 — Zoho–Ops–Tally reconciliation contract

- **Outcome:** Define supported source interfaces, organization/company mappings, object IDs, import/export direction and conflict ownership. Start with reconciled read/export samples before any write-back.
- **Acceptance:** Zoho official finance, Ops physical operations and Tally check roles are explicit. No last-write-wins cross-system overwrites, duplicate posting or unapproved live credentials in artifacts.
- **Change type:** FUNCTIONAL. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Tally connector requested; working integration not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Earlier owner accounts attachment; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P19-T04 — Connected services and honest sync health

- **Outcome:** Refresh approved Google Contacts, PO SMTP/Gmail, WhatsApp preparation, Maps, Zoho and relevant app links. Show configured/disconnected/stale/permission/failure states and safe recovery.
- **Acceptance:** Connected label reflects real authorization; correct account/entity and source references visible. No actual email/message, payment or contact sync is executed by this planning deliverable.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INV-035/036/047/051/063/064; settings integrations; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P19-T05 — Storage, AI, templates and operational settings

- **Outcome:** Refresh storage/provider health/upload limits, AI settings, WhatsApp templates, shortcuts, generic more/settings and other utilities without exposing secrets.
- **Acceptance:** Each source setting/action has purpose/permission/validation; uploads retain evidence; AI output is reviewed where consequential. No credentials embedded in PRD/design/exports.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Settings/storage/AI/templates/shortcuts source census; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P19-T06 — Activity trail and authorized CCTV request

- **Outcome:** Make activity history/filtering readable and show actor/time/source/outcome. Record CCTV viewer setup as an owner-authorized operational request, not permission granted by a design screen.
- **Acceptance:** Sensitive activity is scoped; viewer access is separately configured/confirmed by an authorized person. No password sharing or automatic CCTV grants.
- **Change type:** MIXED. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** INT03; activity routes; retained meeting IDs: INT03; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

### P19-T07 — KB and cross-app boundaries

- **Outcome:** Disposition all 32 neighbouring route records and 60 feature sections. Link operational Today/My Role/tasks/SOPs/review to P04, reporting to P18, access here; review unrelated owner capture/ideas/retailers as conditional connector contracts.
- **Acceptance:** No visible app/feature entry is silently omitted or treated as automatically merged. Each preserved external screen has a clear identity/return path; unrelated new KB product scope needs owner agreement.
- **Change type:** PLAN. Separate explicit owner approval is required before implementing any changed business, data, permission, authentication or integration logic.
- **Current evidence:** Reuse and verify; current deployed acceptance not established. This is not current production acceptance.
- **Priority:** P1 within this scope; source-control revalidation is not permission to mutate production.
- **Traceability:** Cross-app register; owner overall ecosystem request; retained meeting IDs: none; historical tickets: none.
- **Execution status:** NEEDS_BASELINE until the actual developer supplies current evidence. Owner/reviewer: Unassigned.

## Primary route ownership

| Coverage ID | Route | Source/design boundary |
| --- | --- | --- |
| S007 | /activity | src/app/(dashboard)/activity/page.tsx |
| S038 | /more | src/app/(dashboard)/more/page.tsx |
| S081 | /settings | src/app/(dashboard)/settings/page.tsx |
| S039 | /more/whatsapp-templates | src/app/(dashboard)/more/whatsapp-templates/page.tsx |
| S077 | /settings/ai | src/app/(dashboard)/settings/ai/page.tsx |
| S079 | /settings/integrations | src/app/(dashboard)/settings/integrations/page.tsx |
| S082 | /settings/storage | src/app/(dashboard)/settings/storage/page.tsx |
| S148 | /desktop/activity | src/app/desktop/activity/page.tsx |
| S154 | /desktop/more | src/app/desktop/more/page.tsx |

Every applicable tab, modal, drawer, form, public/print variant, denied, loading, empty, error, saved and conflict state of these routes is included. A route is not the same as a unique screen. See the complete ownership ledger for aliases/desktop placeholders and ambiguity notes.

## Completion gate

Approved integrations/configuration and user lifecycle contracts pass app-by-app tests; unrelated UI rollout does not depend on unapproved organization-wide SSO.

All tasks receive a confirmed current disposition. Apply the master common screen contract; preserve fields/outcomes; record phone/web and relevant denied/retry/concurrency checks. For actual application changes follow ASK → PLAN → BUILD → VERIFY, including a concrete affected-file plan and required npm run build. Build success alone does not establish workflow acceptance.

## Anti Gravity handoff

Implement only this accepted phase scope on the actual matched branch. First identify what already works and the residual gap; link existing PRs. Propose phone/web screens and every nested state using the shared design. Explain each logic difference and wait for explicit approval before implementing that difference. Preserve existing data, source IDs, permissions and unrelated workflows. Make bounded PRs; never commit/push directly to main. Return the exact active task, current blocker, changed files, validation output, preview/deployed build, acceptance evidence and remaining work. Do not self-certify the phase from screenshots alone.

## Progress update

```text
Phase: P19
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
