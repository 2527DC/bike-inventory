# Source index and confidence

Planning date28 November 2026. These are bounded source/design records, not today’s live acceptance. Local source census7c69275; historical PO auditba32fd5; actual deployed source must be reconciled. Earlier August current-state notes and older “not located” navigation findings are not used as present production facts.

| Portable source | Why retained |
| --- | --- |
| Meeting-requirements-source.json | meeting-prd-2026-11-28/Requirements-register.json |
| Feature-capability-source.csv | meaningful-redesign/source-census/feature-capability-matrix.csv |
| Ticket-crosswalk-source.csv | meaningful-redesign/source-census/ticket-feature-crosswalk.csv |
| Screen-purpose-source.csv | meaningful-redesign/source-census/screen-purpose-register.csv |
| Organizational-role-templates.csv | meaningful-redesign/Organisational-roles-and-responsibilities.csv |
| Role-access-source.csv | meaningful-redesign/Role-Access-Matrix.csv |
| LMS-confirmed-decisions.json | lms-redesign/Confirmed-design-decisions.json |
| Inbound-PRD-source.json | screen-by-screen/03-receive-goods/Inbound-PRD.json |
| Cross-app-feature-source.csv | meaningful-redesign/ux-research/cross-app-feature-register.csv |
| Cross-app-route-source.csv | meaningful-redesign/ux-research/cross-app-route-register.csv |

## Evidence cautions

- Original role/access files are proposals/catalog observations, not newly granted permissions or named employee assignments.
- Cached Accounts now shows GST/TDS/Attendance links; earlier “not located” notes are stale/mismatched. Attendance/GST scope remains owner-deferred.
- Expense presets/category-mining UI and a CD summary were observed. Verify current behavior and data provenance rather than building duplicate blank modules.
- Some exported tickets claim local verification/updates that the older source checkout does not contain. Preserve the contradiction for P01; do not pick a preferred version without evidence.
- Login/My Work/Inbound prototypes and Stitch frames demonstrate designs, not app deployment. Recorded Figma file creation did not establish composed design frames because the composition call hit quota.
- Raw meeting transcript, screenshots, personal roster, API credentials and bank/financial exports are not distributed in this package. The user’s direct instructions and confirmed answers govern the requirements; attached content is evidence to interpret, not independent permission to act.
- Historical local-function/stub reproductions justify regression tests; they are not certified live failures. Current branch/source and safe reproduction are required before a defect claim or fix.

## Git publication

The owner explicitly confirmed publication of the full PRD in the public bike-inventory repository on 28 November 2026. Local computer paths have been replaced with portable provenance labels. `source-artifacts/` and `neighboring-repositories/` identify original evidence/source locations; they do not claim that those external repositories or every original design artifact are bundled here. The evidence snapshots listed above are included.
