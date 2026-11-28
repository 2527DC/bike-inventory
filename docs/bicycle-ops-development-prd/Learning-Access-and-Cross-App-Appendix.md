# Learning access and cross application development appendix

This appendix defines the pending learning, people and access, KB, and workshop-service packages for the master 20-phase Bicycle Ops development plan. It separates requested behavior, existing source capability, design artifacts and unresolved implementation contracts. It assigns planning ownership; it does not declare that every listed capability is missing or complete.

The inventory route assignment is in [Route Phase Coverage](Route-Phase-Coverage.csv). The original evidence registers named below have not been copied into this appendix. Their plain paths are relative to the original `ui-audit` evidence folder, or to the named application repository for source files. A portable recipient can use the requirements and mappings here without those files; reproducing a finding requires the exact deployed checkout and its cited evidence.

## Decisions that govern all phases

- Relevant training appears first. Other permitted subjects remain browsable.
- Track lessons and quizzes for the new learning flow. Do not add a new supervisor competency or practical-skill approval stage.
- Preserve the neighboring Academy's existing content-script submission and owner-feedback workflow. It is not the rejected new competency stage and must not be deleted merely to simplify navigation.
- Use organizational role and responsibility templates. Do not assign named people, infer a current employee roster or create new role grants from this document.
- Keep one My Work dashboard with urgent own-action work first. Opening a task navigates to the exact record and next permitted step; it does not approve, post, dispatch or pay.
- One central People and Access management point is requested. Its cross-app identity, SSO, provisioning, session revocation and permission enforcement are proposed functional work requiring a separate approved implementation plan.
- Give each person the relevant approved applications, capabilities and site/entity scope. Creating a person must not automatically grant every app or administrator rights.
- Preserve existing sign-in and access behavior during a presentation-only change. Inventory access codes, live training PIN entry and neighboring account/password source must not be merged by copying credentials or session stores.
- Attendance pages/imports and dedicated GST pages remain deferred. Preserve them in the coverage inventory with a deferred status; do not activate or redesign them under another phase label.
- No application source, users, credentials, learning records, production data, app grants or permission policies were changed by this appendix or the design artifacts it cites.

## Evidence and confidence

The evidence was assembled on 28 November 2026. The appendix is a read-only reconciliation of those artifacts, not a fresh authenticated production audit.

| Evidence class | What is established | What is not established |
| --- | --- | --- |
| Source presence | Pages, schemas, API paths, component branches and guards exist in the inspected checkout | That the same branch is deployed, the branch is enabled, or an end-to-end workflow succeeds |
| Bounded live observation | Earlier inventory LMS lists/admin forms and the public training sign-in were observed without intentional learning submissions | Full lesson, quiz, authoring, private Academy, service or all-role acceptance |
| Standalone design | Fictional phone/web examples, field/state registers and bounded local interactions exist | Backend persistence, real role enforcement, source import, actual uploads or production completion |
| Source logical finding | A reproducible mismatch is visible in source and has a cited location | A confirmed current production defect until reproduced on the deployed version |
| Proposed architecture | Central identity, entitlements, lifecycle and shared work ownership have a reviewable design | A running create-once cross-app provisioning system or SSO rollout |

The public `training.bicyclecare.in/login` observation uses a name selector and numeric PIN. The neighboring training source uses Account ID and Password. No authenticated training screens were verified on that host. The correct live KB custom domain was reached in a later parent audit; an older paused configured Vercel origin is not proof that the current KB is offline. Service live/deployment parity remains unverified in the cross-app source register.

Some learning navigation can write progress or login/activity rewards in the neighboring source. KB directory reads can reconcile and persist legacy records. A strict read-only audit must not execute these paths casually. Use source inspection, an approved read-only preview, already-loaded data, or a controlled test environment. See evidence E04 and E10.

## Phase boundaries and package ownership

These are packages inside the master phases, not additional phases or separate builds for duplicate routes. Evidence and release gates P01 and P20 apply to every package.

### LA01 Establish the deployed learning source

**Primary planning ownership:** P01 with P16 and P19.

**Pending work:** Identify the exact deployed checkout/branch and the boundaries between Inventory LMS, neighboring Sales Training and hash-routed Academy. Preserve the live sign-in method until an explicit migration is approved. Verify authenticated flows without altering real progress.

**Evidence and limit:** Public training login is name/PIN; neighboring source/prototype is account/password. Authenticated training acceptance remains zero. Inventory LMS and Academy have overlapping legacy concepts but different data/progress engines.

**Acceptance boundary:** One deployment/source crosswalk identifies the active routes, users, APIs and progress model. Findings are tagged source-only, observed live or verified in test. No authentication migration is hidden in the UI PR.

**Evidence:** E01 E02 E04.

### LA02 Unify the learning shell and navigation

**Primary planning ownership:** P16 with P02.

**Pending work:** Use one BCH Ops Learn identity for Product School, Sales Training and Content Training. Provide relevant-first home, permitted Browse, product guides and My record, with coherent Back/Next and return-to-My-Work paths. Preserve intentional customer/showroom mode.

**Evidence and limit:** Inventory source has learn/learning and products/product-learning duplication and stale root links. Neighbor Academy has several competing homes and legacy Sales Training routes. Current examples are designs, not a completed consolidation.

**Acceptance boundary:** Every existing eligible subject, course and guide remains reachable on phone and web. Deep links, aliases, back history and source rights are checked before canonical routes change. No navigation card is mistaken for an access grant.

**Evidence:** E03 E05 E06.

### LA03 Repair verified lesson assessment and authoring contracts

**Primary planning ownership:** P16 with P03 and P19.

**Pending work:** Reproduce and then repair the deployed client/API path, method, strict request-body, field-name and response-envelope mismatches. Confirm saves before showing Watched, Learned, Complete or Earned. Preserve draft answers and edits on failure. Review authoritative grading and page/API permission parity.

**Evidence and limit:** Source findings cover lesson progress, weekly tests, standalone quiz attempts, watched videos, product learned, playbook completion, authoring and product adapters. Learner-page answer keys and inconsistent page/API guards need functional review. They are not all verified live bugs.

**Acceptance boundary:** Authorized source-backed reads and writes agree for each role. Failed or unknown saves are not displayed as complete. Learner question delivery/grading does not expose assessment keys unintentionally. Denied actions are enforced by the server, not only hidden controls.

**Evidence:** E03 E07.

### LA04 Make relevance and progress use the same scope

**Primary planning ownership:** P16 with P03.

**Pending work:** Apply the owner-confirmed relevant-first hierarchy while allowing other permitted browsing. Define whether area/path assignment recommends content or restricts access. Use one eligible-content rule for next lesson, lists, common Everyone lessons and progress denominators. Separate historical completion, latest result and current-revision status.

**Evidence and limit:** Inventory returns all active courses but the client selects the first. Prerequisites differ across reads/writes. Neighbor assignment, resume and counters use differing scopes. Area-card filtering is not consistent resource authorization. A failed retake can coexist with historical completion.

**Acceptance boundary:** All accessible courses remain reachable. Next action and progress totals come from the same declared scope. Locks explain the actual prerequisite. Actual dates and latest/best results are labelled correctly. No new due dates, curriculum assignment or reward policy is invented.

**Evidence:** E03 E05 E06.

### LA05 Preserve product school depth and source identity

**Primary planning ownership:** P16 with P05.

**Pending work:** Redesign the product library, basic reference lesson, full study and editor without dropping exact product/variant identity, chapters, anatomy, offers, limitations, sources, assessments, publication states, revisions or conflict handling. Keep learning/reference facts separate from inventory availability and billing prices.

**Evidence and limit:** The Academy supplement has 76 product-field contracts and seven study groups. Variant and revision guarantees already exist in the neighboring source. The inventory learning card has an optional stock link; that link does not establish automatic price/stock synchronization. Full repeated-row editor boundaries remain unaccepted.

**Acceptance boundary:** Every retained field has a purpose and source. Add/remove/reorder, incomplete facts, revision conflict, historical reference and publish/archive states are checked. Customer view excludes internal strategy and editing. Missing facts are not fabricated or zero.

**Evidence:** E03 E06 E08.

### LA06 Preserve content learning workbook and existing review

**Primary planning ownership:** P16.

**Pending work:** Review content lessons, notes, bookmarks, questions and all 14 workbook fields. Keep Draft, Save, Submit, Changes requested and Approved distinct, with existing reviewer scope and feedback. Preserve owner media and account administration controls without adding a new job-skill approval stage.

**Evidence and limit:** Existing script review and archived learner-record history are source capabilities. Multiple simultaneous workbook projects and a new history browser are new decisions. Existing written-answer/question rules are source semantics, not permission to change completion silently.

**Acceptance boundary:** Drafts survive view changes and save/conflict errors. Submitted scripts and feedback retain their correct learner/product/version. The learner cannot see an unconfirmed local save as durable success. No new practical competency stage appears.

**Evidence:** E01 E05 E06 E08.

### LA07 Make references practice and results honest

**Primary planning ownership:** P16 with P18.

**Pending work:** Refresh guides, compare, videos, flashcards, practice, rank/results, announcements, research, settings and admin forms. Distinguish unavailable service from no records and a demo conversation from a real assessment. Define repeated-attempt/reward behavior before changing it.

**Evidence and limit:** Source practice has fixed fallback replies and score 85 when an absent/error API fails. Some comparison heuristics make unsupported winner judgments. Earlier live UI showed rank 1 alongside an empty rank list. Source rewards/attempt counts are not unique competency evidence.

**Acceptance boundary:** No fabricated score, rank, saved credit or winner is presented as fact. A retry does not silently create an additional award. A real AI conversation/evaluation service, changed reward model or aggregation policy is separately scoped and approved.

**Evidence:** E02 E03 E07.

### PA01 Define role responsibilities and decision boundaries

**Primary planning ownership:** P03 with P04.

**Pending work:** Finalize role-to-app/action/site/entity/reviewer maps. Separate task owner, operator, approver, stock corrector, finance approver, payment executor and access administrator. Permit several organizational responsibilities conceptually without silently replacing the existing one-role user model.

**Evidence and limit:** Sixteen organizational templates and six dashboard specifications are proposals. Inventory source has one roleId, database module/action permissions, separate site assignment and navigation preferences. KB review levels and Service roles are different systems.

**Acceptance boundary:** Each responsibility states what, how, where, when, evidence, escalation and decision authority. No named assignment, blanket administrator role or new permission grant is derived from a template or visible navigation tab.

**Evidence:** E09 E10 E11.

### PA02 Design verified person and app-account links

**Primary planning ownership:** P19 with P03.

**Pending work:** Use one stable central person identity and explicit links to existing Ops, KB, Service and Training users. Define the account-linking/SSO strategy after comparing deployed authentication models. Verify duplicates and aliases using authoritative IDs; never merge on similar names alone.

**Evidence and limit:** Ops creation writes a local User. KB has stable employee IDs and signed identity verification, not central provisioning/SSO. Independent Service has its own users and server-backed sessions. Neighbor training unifies its own surfaces only.

**Acceptance boundary:** A reviewable identity crosswalk preserves existing work attribution and access. The plan explains migration, rollback, session behavior and any shared data. No password, PIN or access-code store is copied between apps as a shortcut.

**Evidence:** E09 E10.

### PA03 Provision relevant access and manage its lifecycle

**Primary planning ownership:** P19 with P03.

**Pending work:** Provide an approved People and Access entry point, per-app entitlements/capabilities/scopes and reviewable changes. Support invited/pending/accepted/failed states, repeat-safe provisioning, job/site changes, suspension, revocation/session invalidation and retained audit history.

**Evidence and limit:** No create-once provision/revoke flow across these apps was established. Local user management and identity verification already exist in individual systems and should not be relabelled as global SSO.

**Acceptance boundary:** Each app reports its actual accepted state. Failed provisioning/revocation remains visible. A central disable is not shown as complete until linked app access is reconciled. Access administrators do not inherit stock, payment or business approval powers.

**Evidence:** E09 E10.

### WK01 Implement a source-backed personalized My Work feed

**Primary planning ownership:** P04 with P03 P18 P19.

**Pending work:** Aggregate actual assigned, responsibility-owned and awaiting-review records. Use permitted site/entity scope, stable urgency rules, exact-step links and clear waiting-on-others reasons. Link task-specific KB/SOP help and completion to the agreed task authority without duplicate copies.

**Evidence and limit:** Six fictional role examples are designed. The inspected overview has organizational aggregates; only audit and assembly widgets establish actual mine-assignment feeds. Live-only /work is absent from that checkout. Feed, routing, priority and scoped-count contracts remain functional proposals.

**Acceptance boundary:** Counts match the full scoped query and drill-down; capped rows are not called a total. A failed source is unknown, not zero/all clear. Tapping a card does not mutate the task. Current financial/oversight authority is preserved.

**Evidence:** E11 E12.

### SV01 Verify and refresh existing workshop service

**Primary planning ownership:** P17 with P03 P10 P16 P18 P19.

**Pending work:** Review intake/counter queue, supervisor assignment, mechanic work, parts/customer promise, billing/pickup, collection review, handover/care, history, price list, assembly, updates, reports, public feedback and permitted learning/incentive sections. Refresh role workspaces while preserving their current workflow and authority.

**Evidence and limit:** The cross-app census records 22 Service page routes and 33 feature/section entries. Source presence is established, runtime acceptance is not. Current source uses server-backed sessions; historic unsigned-cookie documentation is superseded and must not be presented as a current defect.

**Acceptance boundary:** Use the 22-route ledger and exact job/unit/invoice identity for end-to-end role tests. Investigate actual failures before filing missing-feature work. Attendance/roster imports remain deferred; incentive acceptance is not payment or payroll. Shared assembly concepts require identity/authority reconciliation, not duplicate stock posting.

**Evidence:** E10 E13.

### KB01 Connect KB operational work and reporting

**Primary planning ownership:** P04 and P18 with P03 P19.

**Pending work:** Reuse Today, My Role, tasks, SOPs, review, notifications and daily reporting as operational guidance. Choose the authority for assignment/status and link to the exact Ops/Service item. Review owner-only capture/ideas/retailers utilities as conditional external contracts, not automatic features to rebuild inside Ops.

**Evidence and limit:** KB source contains tasks, review, SOPs, reporting and access capabilities. Some branches are pilot/flagged/legacy. A later custom-domain My Role observation supersedes the older paused-origin assumption, but does not verify every KB workflow.

**Acceptance boundary:** Operators receive relevant procedures and next steps. Leadership reports and private concerns retain distinct scope. Completing an operational task updates its agreed authority once; unrelated owner utilities stay conditional unless explicitly brought into scope.

**Evidence:** E09 E10 E13.

### CV01 Complete purpose field state and device acceptance

**Primary planning ownership:** P01 P02 and P20 across all phases.

**Pending work:** For every included surface, confirm purpose, required information, placement, primary action and actual device use. Cover forms, tabs, dialogs, drawers, empty/loading/error/denied/save/conflict states, keyboard/scanner/tap alternatives and meaningful field/button copy.

**Evidence and limit:** Prior first-pass, LMS and core examples are bounded designs, not finished app-wide acceptance. Static UI-element candidates and route counts do not prove every nested field/state is reviewed.

**Acceptance boundary:** A per-surface ledger records source contract, owner decisions, phone/web review, logic changes, permission tests and real operator acceptance. Shared components reduce duplication without dropping any route or exceptional state.

**Evidence:** E11 E12 E13.

### DS01 Finish comparison and portable developer handoff

**Primary planning ownership:** P02 and P20.

**Pending work:** When the connected design tools allow it, compose selected designs in Figma and compare task clarity with Stitch using actual operator tasks. Keep the accepted PRD, source/logic boundaries, screen/field evidence and developer review package together.

**Evidence and limit:** Figma draft file creation succeeded, but its first design composition/import hit the Starter MCP limit; no composed Figma designs were written. Stitch resources and local exports exist, with generation limits restricting additional frames. Older canvas counts are historical snapshots, not the master acceptance denominator.

**Acceptance boundary:** Comparison and user acceptance are recorded before claiming the better design solves the workflow. A local HTML prototype or exported screenshot is not an implemented application or a completed Figma composition. Do not bypass a tool quota.

**Evidence:** E14.

## Sequence without blocking every UI change on SSO

1. P01 establishes the deployed source and classifies each finding. P03 defines responsibilities and capabilities without granting them.
2. P02, P04, P16 and P17 can review presentation against existing authentication/permissions. A new central identity system is not a prerequisite for a bounded UI refresh.
3. P16 and P04 functional contracts are separately planned, approved, implemented and verified on the correct branch. Do not hide save/grading/assignment changes inside a visual-only PR.
4. P17, P16 and P18 validate existing workflow depth, data ownership and reporting, preserving record identity and history.
5. P19 rolls out any approved central identity/provisioning integrations app by app, with migration, rollback and revocation evidence. Conditional owner utilities require explicit scope decisions first.
6. P20 closes each route/surface only after required source, permission, workflow, responsive and operator checks pass. Design presence, code presence and production acceptance remain separate statuses.

## Coverage accounting

| Inventory | Count and meaning | Master ownership |
| --- | --- | --- |
| Main Inventory source | 164 source page files plus the known live-only `/work` route gives 165 route entries | Main Route Phase Coverage; not 165 finished or missing screens |
| Inventory LMS | 34 page routes already inside the 164 source files | All 34 are assigned once to P16 below |
| Neighbor training | 33 source page files including 28 overlapping legacy concepts | P16 source reconciliation; not 33 entirely new Inventory concepts |
| Academy supplement | 16 presentation entrypoints and 37 URL-state examples | Separate P16 supplement, not additional source route totals |
| Academy nested contracts | 43 registered contracts, including 2 explicitly excluded legacy/unmounted candidates | Detailed state review; not 43 new pages |
| Product School | 76 product-field contracts and seven study groups | P16 field/editor acceptance; not 76 screens |
| Script workbook | 14 fields | Existing content-script workflow; not a new competency stage |
| KB and separate Service | 60 feature/section entries over 32 source page routes, comprising 10 KB and 22 Service routes | Tables below retain all entries and route ownership without claiming missing implementation |

An identical route string in two different applications is not automatically an alias. The original 34 Inventory LMS pages already include overlapping path variants; preserve their return/deep-link behavior until reviewed. Do not add the neighbor, Academy, field and state counts together as a completed-screen total.

## Inventory LMS routes already assigned in the master

Every row below has primary phase P16 in the main Route Phase Coverage. Their prior source-based designs require screen-specific review, deployed-source reconciliation and full nested-state/field acceptance. None has implementation approval merely because it has a prototype link.

| Coverage ID | Route | Primary phase | Purpose |
| --- | --- | --- | --- |
| S103 | `/staff-lms` | P16 | Staff learning |
| S086 | `/staff-lms/admin` | P16 | Staff learning |
| S094 | `/staff-lms/compare` | P16 | Compare products |
| S095 | `/staff-lms/flashcards` | P16 | Product flashcards |
| S096 | `/staff-lms/leaderboard` | P16 | Learning leaderboard |
| S098 | `/staff-lms/learn` | P16 | Staff learning |
| S101 | `/staff-lms/learning` | P16 | Staff learning |
| S105 | `/staff-lms/playbooks` | P16 | Work playbooks |
| S106 | `/staff-lms/practice` | P16 | Practice customer situations |
| S108 | `/staff-lms/product-learning` | P16 | Staff learning |
| S110 | `/staff-lms/products` | P16 | Staff learning |
| S111 | `/staff-lms/profile` | P16 | My learning progress |
| S113 | `/staff-lms/quizzes` | P16 | Learning quizzes |
| S114 | `/staff-lms/rank` | P16 | My learning rank |
| S116 | `/staff-lms/videos` | P16 | Training videos |
| S083 | `/staff-lms/admin/announcements` | P16 | Learning announcements |
| S084 | `/staff-lms/admin/courses` | P16 | Manage courses |
| S085 | `/staff-lms/admin/dashboard` | P16 | Learning administration overview |
| S087 | `/staff-lms/admin/products` | P16 | Manage product learning |
| S088 | `/staff-lms/admin/research` | P16 | Learning research |
| S089 | `/staff-lms/admin/scenarios` | P16 | Manage practice scenarios |
| S090 | `/staff-lms/admin/settings` | P16 | Learning settings |
| S091 | `/staff-lms/admin/team` | P16 | Learning team overview |
| S092 | `/staff-lms/admin/tips` | P16 | Manage short tips |
| S093 | `/staff-lms/admin/videos` | P16 | Manage training videos |
| S097 | `/staff-lms/learn/[moduleId]` | P16 | Staff learning |
| S099 | `/staff-lms/learn/weekly-test` | P16 | Staff learning |
| S100 | `/staff-lms/learning/[moduleId]` | P16 | Staff learning |
| S102 | `/staff-lms/learning/weekly-test` | P16 | Staff learning |
| S104 | `/staff-lms/playbooks/[id]` | P16 | Work instruction |
| S107 | `/staff-lms/product-learning/[id]` | P16 | Staff learning |
| S109 | `/staff-lms/products/[id]` | P16 | Staff learning |
| S112 | `/staff-lms/quizzes/[id]` | P16 | Take a quiz |
| S115 | `/staff-lms/showroom/[id]` | P16 | Product showroom learning |

## All cross application feature and section entries

All 60 original feature/section IDs are retained once. A phase owns verification and any approved refresh; it is not a finding that the feature must be built from scratch. “Conditional” limits unrelated owner utilities to source/contract review until their relevance and integration are explicitly agreed. Deferred workforce entries are recorded for completeness and are not active development scope.

These rows are source-register evidence. Existing source branches can be unmounted, pilot-only, paused or differently deployed. The original production-status field contains older paused-origin context; this appendix does not repeat it as a current live status. The verification column below is work still needed before acceptance, not a certified defect.

| ID | Feature or section | Source route or context | Primary phase | Boundary and verification before acceptance |
| --- | --- | --- | --- | --- |
| KB-001 | KB Sign-in and session context | / | P19 | P02 P03; preserve current sign-in until a migration is approved; Verify active identity, expiry/revocation, error recovery and permitted entry; no cross-app SSO established |
| KB-002 | KB Today / next action | / [Today] | P04 | Operational next action; Verify role filtering and pilot configuration; do not assume all source branches are enabled |
| KB-003 | KB My Role | / [My Role] | P03 | P04 P18; responsibility guide is not a grant; Verify designated role/department mapping; role text is not a permission grant |
| KB-004 | KB Tasks and task detail | / [Tasks] | P04 | Task and reviewer source of truth; Verify current permissions, recurring occurrence handling, required proof and status transitions |
| KB-005 | KB SOP library and structured procedures | / [SOPs] | P04 | Reuse approved SOPs and contextual help; Verify approved-vs-draft distinction, role scope and procedure availability |
| KB-006 | KB Stats and department/task analysis | / [Stats] | P18 | Leadership scope; do not widen ordinary staff access; Source UI excludes ordinary staff from Stats; verify current role enforcement and source freshness |
| KB-007 | KB Growth / contribution history | / [Growth] | P18 | P19; recognition delivery is not payroll; Source says routine work has zero stars; recognition policy and career thresholds awaiting approval. Verify EARN delivery; no automatic payroll conclusion |
| KB-008 | KB Dude / Decide archive and triage | / [Dude > Decide] | P19 conditional | Owner utility contract review only; UI_VISIBLE true; old paid capture controls paused via DUDE_ENABLED false. Check current capture pathways; do not label the retired recorder working |
| KB-009 | KB Track board | / [Dude > Track] | P19 conditional | Owner utility contract review only; Verify source identity, linked record states and external ticket/destination behavior |
| KB-010 | KB Convert rules and commitments | / [Dude > Convert] | P19 conditional | Owner utility contract review only; Verify availability across mobile/desktop navigation and save/review behavior |
| KB-011 | KB Knowledge chapters | / [Dude > Chapters] | P19 conditional | Link approved operational guidance only if required; Verify actual knowledge source, edit permissions, failed/empty states and document links |
| KB-012 | KB Ideas and decisions shelves | / [Dude > Ideas] | P19 conditional | Owner utility contract review only; Verify review lifecycle, permissions and destination integration; private items must not be exposed as staff tasks |
| KB-013 | KB Ask / contextual knowledge answer | / [Today > Ask] | P04 | Contextual help; preserve source scope and service truth; Check source citations and privacy; code displays Ask on non-staff Today, not every staff home |
| KB-014 | KB Owner intake and planning | / [Today > Owner workspace] | P19 conditional | Owner planning/capture contract review only; Verify AI extraction consent/provider behavior and source fidelity; AI suggestion is not an assignment; no automatic goal achievement |
| KB-015 | KB Operational daily reporting | /operations | P18 | P04; reporting remains separate from task truth; Verify reporting profiles, who can read private concerns, submitted/reviewed state, audio/file handling |
| KB-016 | KB Private operational feedback | /operations [private concern] \| / [My Role pilot] | P18 | P04; restricted private concern, not general performance data; Verify privacy enforcement; must not put private concern text on shared dashboards |
| KB-017 | KB Team & Access | /access | P19 | P03; existing local access versus proposed central grants; Verify account identity, roles, deactivate/revoke behavior. Not proof of access provisioning in service or inventory |
| KB-018 | KB People / reviewer / EARN mappings | /work/manage | P19 | P03 P18; identity/reviewer mapping is not automatic entitlement; Exact IDs must be confirmed; do not auto-merge names; mapping is not cross-app login |
| KB-019 | KB Review useful work | /work/review | P04 | Operational review; preserve current reviewer rules; Verify reviewer assignment and self-approval controls; accepted work is not incentive payment |
| KB-020 | KB Token team task view | /team/[token] | P04 | P19; token sharing keeps bounded source scope; Verify token scope/revocation and no cross-user record leak; do not include actual token in design examples |
| KB-021 | KB Decision rules | /decision-rules | P19 conditional | Owner rule contract review; approved SOP link may involve P04; Verify authorisation, source version and conflicts; do not treat guidance text as an enforced app permission |
| KB-022 | KB Retailers | /retailers | P19 conditional | Retailer utility contract review only; Verify current access and actual retailer fields; not ordinary floor staff default |
| KB-023 | KB Shared-to-BCH inbox | /share | P19 conditional | Shared intake contract review only; Verify share ingestion, record links and privacy |
| KB-024 | KB Notification activity and tone | /notifications | P04 | Notifications open exact permitted records; Verify actual native delivery evidence; not just eligibility configuration; staff privacy boundary |
| KB-025 | KB Native routine alarm and progress affordances | / [Android native only] | P04 | Android-specific; no automatic web parity assumption; Native source exists; do not equate stopping a routine alarm with verified HR attendance; APK/runtime verification needed |
| KB-026 | KB China sourcing component candidate | No standalone page route established | P19 conditional | Component candidate; no standalone route established; Not imported by current root page and no page route found; do not claim reachable shipped feature |
| KB-027 | KB Identity verification integration | No standalone page route established | P19 | P03; signed identity lookup is not provisioning or SSO; HMAC verification endpoint is not SSO, user creation or universal application access. Integration configuration not inspected |
| Service-001 | Service Entry redirect | / | P17 | Source present; verify actual workflow before redesign; No user dashboard at root; verify role redirect after login |
| Service-002 | Service Service sign-in | /login | P17 | P02 P19; preserve actual service authentication; Verify authentication/session handling; separate service session, not universal BCH SSO |
| Service-003 | Service Workshop overview | /manager | P17 | Source present; verify actual workflow before redesign; Manager-only page guard exists; verify metrics/drilldowns and missing data handling |
| Service-004 | Service My jobs | /mechanic | P17 | Source present; verify actual workflow before redesign; API limits mechanic job access; validate each status/action and current job identity |
| Service-005 | Service Supervisor job queue | /supervisor | P17 | Source present; verify actual workflow before redesign; Verify role availability and transitions; source nav is not enough to prove API permissions |
| Service-006 | Service Assign jobs | /supervisor/assign | P17 | Source present; verify actual workflow before redesign; Verify assignment constraints, capacity evidence and notifications |
| Service-007 | Service New service job / intake | /counter | P17 | Source present; verify actual workflow before redesign; Verify all branches, duplicate submission, customer-contact completion and pricing/assignment rules |
| Service-008 | Service Service queue | /counter/queue | P17 | Source present; verify actual workflow before redesign; Verify customer identity, permitted fields and truthful communication state |
| Service-009 | Service Ready for billing / pickup | /billing | P17 | P14 P15; keep bill/payment authority distinct; Verify bill/Zoho linkage, payment totals, handover state and role authority |
| Service-010 | Service Collection review | /collections | P17 | P15; collection evidence and one-time pickup; Explicit page guard and UI distinction exist; verify safe match and one-time pickup behavior |
| Service-011 | Service Job history | /history | P17 | Source present; verify actual workflow before redesign; Verify history search, privacy, date scope and record access |
| Service-012 | Service Price list | /prices | P17 | Source present; verify actual workflow before redesign; Verify edit permissions, source price version and service/spares distinctions |
| Service-013 | Service Assembly work | /assembly | P17 | P10; reconcile shared assembly identity before integrations; Verify assignment, completion evidence, quantities and incentive linkage separately |
| Service-014 | Service Service updates | /updates | P17 | Source present; verify actual workflow before redesign; Verify viewer access does not permit mutations or expose excess customer data |
| Service-015 | Service Team access | /team | P17 | P03 P19; local team access is not global provisioning; Manager-only page guard exists; not central cross-app account provisioning |
| Service-016 | Service Growth & incentives | /growth | P17 | P18; review non-attendance sections only; Verify data scope per role, approved policy and attendance mapping; not a payroll or absence decision |
| Service-017 | Service Daily report | /reporting | P17 | P18; report contract and source scope; Verify reporting question profiles, drafts/audio/evidence, own/team access and feedback response |
| Service-018 | Service Saved daily report | /reporting/[id] | P17 | P18; preserve saved report provenance; Validate valid/missing/unauthorised record examples; never infer attendance from a missing report |
| Service-019 | Service My reporting history | /reporting/history | P17 | P18; own versus team visibility; Verify own-user scope and accurate current status |
| Service-020 | Service Team report review | /reporting/review | P17 | P18 P04; reviewer responsibility; Reviewer page guard exists; missing report explicitly not attendance/performance judgment |
| Service-021 | Service Job workspace | /jobs/[id] | P17 | Source present; verify actual workflow before redesign; Verify task intent parameter, access per tab, all consequential actions and evidence |
| Service-022 | Service Customer feedback | /review/[token] | P17 | Source present; verify actual workflow before redesign; Validate token scope/expiry, saved feedback and no internal job-data exposure |
| Service-023 | Service Learning and workshops | /growth [Learning & workshops] | P17 | P16; participation is not verified job competency; Verify evidence and approval; attendance or lesson viewing alone must not imply skill mastery |
| Service-024 | Service Confirmed roster | /growth [Confirmed roster] | P17 deferred | Roster/attendance scope remains deferred; recorded for coverage only; Deferred by the owner; do not import, activate or redesign attendance/shift evidence under this phase. |
| Service-025 | Service Attendance evidence | /growth [Attendance evidence] | P17 deferred | Roster/attendance scope remains deferred; recorded for coverage only; Deferred by the owner; do not import, activate or redesign attendance/shift evidence under this phase. |
| Service-026 | Service Floorwise evidence import | /growth [Attendance evidence > Read attendance] | P17 deferred | Roster/attendance scope remains deferred; recorded for coverage only; Deferred by the owner; do not import, activate or redesign attendance/shift evidence under this phase. |
| Service-027 | Service Incentive policies and payouts | /growth [My incentives] | P17 | P18 P19; approved formula/version; acceptance is not payment; Approved formula/version and role needed; acceptance is not payment; no payment executed |
| Service-028 | Service Job work and repair reopening | /jobs/[id] [Work] | P17 | Source present; verify actual workflow before redesign; Validate allowed transition and authority; prevent duplicate/unsupported state changes |
| Service-029 | Service Parts and customer promise | /jobs/[id] [Parts] | P17 | Source present; verify actual workflow before redesign; Verify parts availability/data source and authorised promise edits |
| Service-030 | Service Job bill and recorded payments | /jobs/[id] [Bill] | P17 | Source present; verify actual workflow before redesign; Recorded payment is not automatic bank settlement; verify Zoho/source accounting links |
| Service-031 | Service Handover and customer care | /jobs/[id] [Handover] | P17 | Source present; verify actual workflow before redesign; Verify valid invoice/collection evidence and correct customer before communication; no WhatsApp sent |
| Service-032 | Service Job audit trail | /jobs/[id] [History] | P17 | Source present; verify actual workflow before redesign; Verify actor/time, original evidence visibility and role scope |
| Service-033 | Service Service session and access model | No standalone page route established | P17 | P19 P03; separate service sessions remain current baseline; Current source uses its own session store. No KB/Inventory single sign-on or central provisioning established |

## All cross application source page routes

All 32 original page routes are retained once per application. The separate Service app has 22 source routes assigned to P17 for verify-first workflow review; its reporting/access/learning links have related dependencies, and deferred attendance panels stay excluded. The Inventory app's merged service routes are separate entries in the main route register, not replacements for these neighboring-app routes.

The mapped feature IDs below preserve the original direct route crosswalk. They are not exhaustive for embedded tabs on a shared page; the 60-entry table above provides the section-level coverage. For example, KB `/` hosts several distinct source branches with different role and phase ownership.

| Application | Source route | Primary phase | Related boundary | Direct mapped feature IDs | Source path in original repository |
| --- | --- | --- | --- | --- | --- |
| KB | `/access` | P19 | P03 | KB-017 | bch-kb-app/app/access/page.tsx |
| KB | `/decision-rules` | P19 conditional | Owner utility contract review | KB-021 | bch-kb-app/app/decision-rules/page.tsx |
| KB | `/notifications` | P04 | P19 if a new integration is proposed | KB-024 | bch-kb-app/app/notifications/page.tsx |
| KB | `/operations` | P18 | P04 for task links | KB-015 | bch-kb-app/app/operations/page.tsx |
| KB | `/` | P04 | P03 P18 P19; shared shell contains multiple role-specific tabs | KB-001 | bch-kb-app/app/page.tsx |
| KB | `/retailers` | P19 conditional | Owner utility contract review | KB-022 | bch-kb-app/app/retailers/page.tsx |
| KB | `/share` | P19 conditional | Shared intake contract review | KB-023 | bch-kb-app/app/share/page.tsx |
| KB | `/team/[token]` | P04 | P19 token/access boundary | KB-020 | bch-kb-app/app/team/[token]/page.tsx |
| KB | `/work/manage` | P19 | P03 reviewer/identity mappings | KB-018 | bch-kb-app/app/work/manage/page.tsx |
| KB | `/work/review` | P04 | Preserve operational reviewer authority | KB-019 | bch-kb-app/app/work/review/page.tsx |
| Service | `/assembly` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-013 | bch-service/src/app/(app)/assembly/page.tsx |
| Service | `/billing` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-009 | bch-service/src/app/(app)/billing/page.tsx |
| Service | `/collections` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-010 | bch-service/src/app/(app)/collections/page.tsx |
| Service | `/counter` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-007 | bch-service/src/app/(app)/counter/page.tsx |
| Service | `/counter/queue` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-008 | bch-service/src/app/(app)/counter/queue/page.tsx |
| Service | `/growth` | P17 | Non-attendance scope only; roster/attendance/import panels deferred; related P16 P18 | Service-016 | bch-service/src/app/(app)/growth/page.tsx |
| Service | `/history` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-011 | bch-service/src/app/(app)/history/page.tsx |
| Service | `/jobs/[id]` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-021 | bch-service/src/app/(app)/jobs/[id]/page.tsx |
| Service | `/manager` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-003 | bch-service/src/app/(app)/manager/page.tsx |
| Service | `/mechanic` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-004 | bch-service/src/app/(app)/mechanic/page.tsx |
| Service | `/prices` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-012 | bch-service/src/app/(app)/prices/page.tsx |
| Service | `/reporting/[id]` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-018 | bch-service/src/app/(app)/reporting/[id]/page.tsx |
| Service | `/reporting/history` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-019 | bch-service/src/app/(app)/reporting/history/page.tsx |
| Service | `/reporting` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-017 | bch-service/src/app/(app)/reporting/page.tsx |
| Service | `/reporting/review` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-020 | bch-service/src/app/(app)/reporting/review/page.tsx |
| Service | `/supervisor/assign` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-006 | bch-service/src/app/(app)/supervisor/assign/page.tsx |
| Service | `/supervisor` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-005 | bch-service/src/app/(app)/supervisor/page.tsx |
| Service | `/team` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-015 | bch-service/src/app/(app)/team/page.tsx |
| Service | `/updates` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-014 | bch-service/src/app/(app)/updates/page.tsx |
| Service | `/login` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-002 | bch-service/src/app/login/page.tsx |
| Service | `/` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-001 | bch-service/src/app/page.tsx |
| Service | `/review/[token]` | P17 | Verify source-present workflow first; related P03/P10/P16/P18/P19 contracts apply where relevant | Service-022 | bch-service/src/app/review/[token]/page.tsx |

## Decisions and release gates that remain

| Decision or gate | Required outcome before implementation or release |
| --- | --- |
| Deployed source provenance | Exact active branch/commit and authentication generation for each app; source-only findings reproduced safely |
| Learning relevance versus restriction | Owner-confirmed subject/path scope, common-lesson eligibility and permitted browsing; card filtering is not assumed authorization |
| Completion and retries | Preserve current semantics while agreeing any video-free lesson handling, revision/retake interpretation, reward replay and historical evidence changes |
| Account mapping and SSO | Verified central-to-app IDs, entitlement defaults, session/revocation behavior, migration/rollback and app-by-app acceptance |
| Responsibility and task routing | Explicit process/site owner, reviewer and escalation mappings; no ownership inferred from view rights, creator identity or a role label alone |
| Product facts versus live stock | Approved stock/SKU/price links and freshness; education catalogue does not promise available stock or current billing price |
| Service and KB parity | Validate existing UI branches, APIs, guards, role visibility, source versions and job/task transitions before declaring missing functionality |
| Cross-app reporting | Exact source authority, scope, timestamps and privacy; report acceptance is not a payment or attendance judgment |
| Design acceptance | Each field/button has a rationale and data source; same required outcome on phone and web; all relevant error/denied/conflict states and exact next-step links |
| Release acceptance | Run each repository's required checks and approved role/workflow tests; preserve historical records, deep links, source attribution and current rights; no production completion claim from prototype QA alone |

## Evidence index

The following are plain paths within the original `ui-audit` evidence folder unless an application repository is named. They have not been copied by this appendix. No account roster or named-person mapping is reproduced.

| Evidence ID | Original plain evidence path | Use and confidence boundary |
| --- | --- | --- |
| E01 | lms-redesign/Confirmed-design-decisions.json | Latest relevant-first/browsing and lesson/quiz-only choices; preserves existing script review |
| E02 | lms-redesign/Live-LMS-Review.json; lms-redesign/training-live-audit/Live-training-follow-up.json | Bounded inventory live observations and public name/PIN login; no authenticated host coverage |
| E03 | lms-redesign/source-map/LMS-Logic-Findings-Requiring-Review.csv; lms-redesign/source-map/LMS-API-Parity-Matrix.csv | 14 source findings and per-family path/body/envelope contracts; not a production bug verdict |
| E04 | lms-redesign/training-live-audit/Source-navigation-side-effects.json | Source-only navigation/cache/progress write cautions; deployed mismatch retained |
| E05 | lms-redesign/flow-review/LMS-learning-flow-proposal.json; lms-redesign/flow-review/Neighbor-LMS-flow-findings.csv | Learning purpose/flow and neighbor structural/semantic findings; latest owner choice overrides old optional competency proposals |
| E06 | lms-redesign/academy-prototype/manifest.json; lms-redesign/flow-review/Neighbor-LMS-flow-proposal.json | 16 entrypoints, 37 URL-state examples, 43 nested contracts, current script review and source semantics |
| E07 | lms-redesign/source-map/LMS-Authoring-Field-and-API-Parity-Register.json | Field/API candidates and authoring contract gaps; mechanical candidates require semantic review |
| E08 | lms-redesign/source-map/Neighbor-Product-School-Depth.json; lms-redesign/source-map/Neighbor-Product-School-Fields.csv | Product identity, seven-group study, 76 field contracts and version-sensitive evidence |
| E09 | meaningful-redesign/Role-only-People-and-Access-Proposal.json; meaningful-redesign/source-census/central-user-proposal.json | Role-only lifecycle, layers of identity/grants/scope and explicit functional-approval boundary |
| E10 | meaningful-redesign/people-access-source/people-access-findings.json | KB and Service source authority, separate sessions/directories, read-side effects and no proven global provisioning; named-person source rows are not used |
| E11 | meaningful-redesign/Organisational-roles-and-responsibilities.csv; meaningful-redesign/ux-research/research-and-dashboard-spec.json | 16 organizational responsibility templates, six role-dashboard specifications and element rationale |
| E12 | screen-by-screen/02-my-work/Functional-changes-before-implementation.csv; screen-by-screen/02-my-work/Task-feed-source-contracts.json; screen-by-screen/Screen-coverage.json | My Work feed/routing/scope gaps and main 165-route evidence ledger |
| E13 | meaningful-redesign/ux-research/cross-app-feature-register.json; meaningful-redesign/ux-research/cross-app-route-register.csv; meaningful-redesign/Current-scope.json | All 60 source feature entries, 32 page routes, confidence limits and deferred scope |
| E14 | lms-redesign/Design-delivery-status.json; lms-redesign/combined-review-summary.json; meaningful-redesign/review-completion-status.json | Bounded design delivery and uncompleted acceptance; Figma composition blocked, no application changes; old canvas counts are historical |

The source references inside these registers identify the original `bike-inventory`, `bch-sales-training`, `bch-kb-app` and `bch-service` repositories. This appendix provides no credentials or account grants. Implement only after the phase's exact source files, functional changes, migration implications and verification plan are reviewed under the repository workflow.
