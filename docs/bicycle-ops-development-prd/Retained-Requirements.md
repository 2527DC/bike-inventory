# Retained detailed requirements and acceptance

The50 detailed meeting requirements are preserved below as part of the master backlog, not as a separately named product. Each has one primary work item; related phases may consume the same contract without creating another requirement. Source keys and 20 original test cases remain searchable. These are design/development requirements, not proof they are implemented.

## UX01 — Four recognizable locations

**Primary work item:** P05-T01 · **Classification:** UI and data mapping · **Original priority:** P1

Use large photo cards labelled BCH Store, BCC Store, BCH Warehouse and BCC Warehouse. Keep the real location ID, type and directions behind these names; confirm the mapping to current retail-floor, hub and godown records. Reuse the cards in transfers, audits and stock browsing.

**Acceptance:** The four choices stay distinct on phone and web. Selecting a card scopes subsequent products, bins, counts and actions to that actual location. A missing photo has a labelled fallback.

**Source keys:** M04 M08 M11 S1 · **Current completion:** Unverified; reconcile current implementation in P01.

## UX02 — Consistent simple actions on every included screen

**Primary work item:** P02-T01 · **Classification:** UI · **Original priority:** P1

Use simple English, meaningful headings, quantities with nouns, icons with labels and one clear next action. Blue indicates action or selection, amber waiting or differences, green confirmed success, red blocked/error and grey history. Do not colour a destination green merely because it is selected.

**Acceptance:** Every status remains understandable without colour. Upload actions include the word Upload. Phone layouts use large targets; web supports keyboard and scanner entry. No consequential action is gesture-only.

**Source keys:** M04 M07 M11 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## UX03 — Direct photo capture with an upload alternative

**Primary work item:** P02-T02 · **Classification:** UI and functional · **Original priority:** P1

On supported phones, Take photo opens the camera directly for a still image; avoid an unnecessary image-versus-video question. Provide Upload photo on web and as a permission/unavailable-camera fallback. Preview, retake and upload state are clear.

**Acceptance:** Evidence is retrievable from its exact receipt or transfer step, with actor/time and upload result. Failed upload is not shown as saved. Existing historical records are not silently blocked by a new photo requirement.

**Source keys:** M02 M07 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## UX04 — My Work opens the exact next step

**Primary work item:** P04-T01 · **Classification:** UI and functional · **Original priority:** P1

Retain one personalized My Work dashboard. Each task identifies what, how, where, when, responsible role and permitted decision. Prioritize work needing that employee action; distinguish operator, reviewer and sender/receiver responsibilities through permissions.

**Acceptance:** A receipt, transfer, delivery or audit notification opens the exact record and next permitted step. Counts reconcile to the scoped task list. No named employee or real access grant is inferred by this PRD.

**Source keys:** M10 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## PO01 — Create one linked Zoho purchase order

**Primary work item:** P06-T02 · **Classification:** Functional · **Original priority:** P0

Create the order in Bicycle Ops without re-entering it in Zoho. Retain organization, vendor, exact lines and the Zoho purchase-order ID/number. The precise sync event and draft versus issued status are a decision before implementation; do not assume creating a local draft authorizes sending a vendor commitment.

**Acceptance:** A retry creates no duplicate Zoho PO. Failure or unknown response remains visible and is reconciled before another creation attempt. Local and Zoho references open the same order.

**Source keys:** M01 E1 · **Current completion:** Unverified; reconcile current implementation in P01.

## PO02 — Separate purchasing approval from receiving approval

**Primary work item:** P06-T03 · **Classification:** Functional · **Original priority:** P0

Submit the PO to the configured purchasing approver. Approved purchasing work produces a linked expected inbound requirement, showing what is expected rather than stock already received. Specify whether that requirement is created at PO approval or on its linked bill to avoid duplicate expected shipments.

**Acceptance:** A PO approval does not add physical stock. Supplier invoice import and count approval have separate states and authority. Repeated approval/import links one expected requirement rather than duplicating it.

**Source keys:** M01 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## PO03 — Expose and search supplier invoice references

**Primary work item:** P06-T01 · **Classification:** UI and read contract · **Original priority:** P1

Show the supplier invoice number separately from PO number, vendor and date on the Bicycle Ops purchase-order and inbound lists. Keep invoice references visible from the order and inbound record, with PDF/document access. One PO can have several supplier invoices; no invoice exists before the vendor issues it. This is a Bicycle Ops change, not a requested customization of Zoho SaaS lists.

**Acceptance:** Search by a known supplier invoice reference finds the correct linked bill. Two invoices against one PO remain distinct. A missing invoice displays Not yet linked; internal IDs and customer sales invoice numbers are not substituted.

**Source keys:** M01 T03 E1 E2 · **Current completion:** Unverified; reconcile current implementation in P01.

## PO04 — Move vendor invoice upload to Inbound

**Primary work item:** P07-T01 · **Classification:** UI and functional migration · **Original priority:** P1

Make Inbound the primary home for Upload vendor invoice while preserving its PO relationship. Existing PO attachments remain accessible through links; do not delete or copy them into disconnected records. Separate vendor invoice evidence from the purchasing order itself.

**Acceptance:** Old attachments remain retrievable after the navigation move. Uploading from Inbound links the same PO and supplier document and cannot create a second financial bill merely by moving the control.

**Source keys:** M01 M02 · **Current completion:** Unverified; reconcile current implementation in P01.

## IN01 — Review fetched and AI extracted supplier bills

**Primary work item:** P07-T01 · **Classification:** Functional · **Original priority:** P0

Offer Fetch Zoho and Upload vendor invoice as two entry paths to the same review. AI-assisted extraction shows the original file, supplier, invoice reference, dates, exact items, quantities and uncertain matches for authorized correction. Review is not financial approval or stock receipt.

**Acceptance:** Fetching and uploading the same source bill produces one linked inbound document. Ambiguous or missing product matches are visible. Unknown quantities are not zero; line count is labelled separately from total units.

**Source keys:** M02 E2 · **Current completion:** Unverified; reconcile current implementation in P01.

## IN02 — Capture the arriving vehicle

**Primary work item:** P07-T06 · **Classification:** UI and functional · **Original priority:** P1

Add arrival vehicle photo capture/upload to the inbound record, accessible when goods arrive and before receipt completion. Keep this evidence separate from a vendor invoice and from any later transfer photos. Define an authorized exception path for a vehicle already gone or failed camera/upload.

**Acceptance:** The receipt reviewer can retrieve the arrival evidence from the exact receipt. Capture does not approve goods or add stock. A required missing-photo condition is explicit and never fabricated.

**Source keys:** M02 · **Current completion:** Unverified; reconcile current implementation in P01.

## IN03 — Count first then approve actual goods

**Primary work item:** P07-T04 · **Classification:** Functional · **Original priority:** P0

Keep the confirmed sequence: staff count exact model/variant lines, review and submit a fixed quantity/bin snapshot, supervisor reviews, then approved actual units are added once. Not approved is the parent queue, with Needs counting and Waiting for supervisor distinct. Expected, Counted, Approved and Stock added are separate.

**Acceptance:** For 10 billed and 8 counted, submission adds 0; supervisor approval adds 8 once and leaves 2 short. Extras are recorded and block automatic posting pending resolution. Changing a submitted model, quantity or bin requires fresh submission/review. Damage remains an open policy.

**Source keys:** M02 M03 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## IN04 — Count a whole checked shipment together

**Primary work item:** P07-T05 · **Classification:** UI and functional · **Original priority:** P0

Provide the requested bulk convenience without a second Receive action after approval. Staff can verify all eligible remaining quantities together, enter per-model exceptions and submit once. Home Bin Rules stay locked; one shared bin fills only unmatched lines. Show every destination and exclude units already posted.

**Acceptance:** A 27-line receipt does not require 27 separate receive clicks. One explicit physical-check attestation covers the disclosed quantities. Zero-count models remain visible; missing or conflicting bins cannot slip into the batch; retries do not repeat stock effects.

**Source keys:** M03 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## IN05 — Keep test invoices ignored until restored

**Primary work item:** P07-T02 · **Classification:** Functional · **Original priority:** P0

Maintain a separate Ignored list for unimported source invoices with reason, actor/time and authorized Restore. Persist the exclusion across fetches using provider, organization, document type, immutable source identity and the inventory-import target. Ignore is not Returned, a supplier rejection or an accounting deletion.

**Acceptance:** An ignored test invoice stays out of later fetch/import candidates. Restore returns it unselected. Already imported or stock-affecting test records go through reviewed correction; Ignore never silently reverses stock or suppresses Accounts.

**Source keys:** T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR01 — Choose From and To with location cards

**Primary work item:** P08-T01 · **Classification:** UI and validation · **Original priority:** P1

Replace cryptic direction choices with From where and To where using the shared four location cards. Support store-to-store, warehouse-to-warehouse and mixed directions. Keep both named locations and an arrow visible through creation, dispatch and receipt.

**Acceptance:** The same location cannot be both ends. Source changes invalidate incompatible items/bins explicitly. Raw legacy codes may be secondary identifiers but cannot be the only location labels.

**Source keys:** M04 S1 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR02 — Transfer only available source stock

**Primary work item:** P08-T02 · **Classification:** Functional · **Original priority:** P0

Search eligible source products by name/SKU, show exact variant, condition and available quantity, and allow multiple lines, brands and categories. Availability must account for existing reservations, in-transit commitments and concurrent work rather than merely showing a cached on-hand total.

**Acceptance:** If only 2 eligible units are available, 1 or 2 is allowed and 3 is rejected server-side, including concurrent attempts. Switching source does not carry an invalid selection into the new transfer.

**Source keys:** M04 M07 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR03 — Recover from missing bins without losing work

**Primary work item:** P08-T03 · **Classification:** UI and functional · **Original priority:** P1

Show source and required destination bins with code and physical directions. If no active bin exists, provide Create bin for authorized users or Request setup, explain the blocker, and retain the transfer draft when returning.

**Acceptance:** A new assembly-area bin belongs to the correct store/warehouse. Its creation does not invent stock or move units. Saved transfer lines survive the setup detour and are revalidated on return.

**Source keys:** M06 S1 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR04 — Generate the correct movement document

**Primary work item:** P08-T04 · **Classification:** Functional and accounting decision · **Original priority:** P0

Generate the applicable document from the transfer so staff can Download PDF and Print without retyping in Zoho. The meeting calls this a delivery challan; screenshot S1 instead requires a tax invoice for its route. Accountant-approved legal-entity/GST mappings must determine which document and integration are required.

**Acceptance:** Document number, date, organization, From/To and exact line quantities agree with the transfer. Creation is repeat-safe and download does not create a second document. Missing identifiers are not treated as a complete document.

**Source keys:** M05 S1 S2 E3 E4 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR05 — Make dispatch document readiness explicit

**Primary work item:** P08-T04 · **Classification:** UI and functional · **Original priority:** P0

Do not allow a normal dispatch when its required movement document is absent or invalid. Provide a visible generation failure/retry path and an authorized manual attachment fallback if that operating method is approved. Show Download and Print clearly so a required printed copy can accompany the goods.

**Acceptance:** An attachment icon alone cannot establish compliance while document number/date are unknown. Vehicle photos do not replace required invoice, challan, transporter or e-way information. Applicability rules are confirmed before fields are removed.

**Source keys:** M05 M06 S1 S2 E4 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR06 — Dispatch with unit verification and vehicle evidence

**Primary work item:** P08-T05 · **Classification:** UI and functional · **Original priority:** P0

Preserve scans at dispatch for individually tracked bicycles. Capture the dispatching vehicle photo, verify selected lines/quantities and applicable documents, then Dispatch. Simplify transport fields with conditional disclosure and prefill where possible; do not universally replace structured required fields with a photo.

**Acceptance:** Creating a transfer does not dispatch it. Dispatch records sender, time, units, origin, destination and retrievable photo once. The sender sees an In transit state rather than a completed destination receipt.

**Source keys:** M07 T01 E4 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR07 — Notify the destination receiver with route context

**Primary work item:** P08-T07 · **Classification:** UI and functional · **Original priority:** P1

Notify the configured receiving responsibility when a transfer is dispatched. The notification opens the exact transfer. In the receipt screen or modal itself, show From location, Receiving at location, dispatched items, quantity and pending work; do not rely on dimmed background context.

**Acceptance:** A receiver can identify the origin and destination without closing the receive dialog. Notifications are scoped and repeat-safe, with visible failure/recovery where delivery is not confirmed.

**Source keys:** M07 S2 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR08 — Confirm actual receipt and review differences

**Primary work item:** P08-T06 · **Classification:** Functional · **Original priority:** P0

Receiver scans tracked units again, captures the arrival vehicle photo and records actual quantities/condition. An exact approved transfer is completed by authorized receiving staff without another supervisor approval. Missing, extra, wrong or damaged units retain evidence and route to supervisor review.

**Acceptance:** Source, transit and destination totals reconcile. Partial receipt never marks the whole transfer complete or adds dispatched quantities blindly. A repeated receive cannot add units again. Photos and unit-code checks are separate evidence.

**Source keys:** M07 S2 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## TR09 — Explain movement and support manual sharing

**Primary work item:** P08-T07 · **Classification:** UI and functional · **Original priority:** P1

Transfer detail shows named photo-led route, items, sender/receiver responsibility, documents, dispatch/receipt evidence, actual state and timeline. Use semantic colours consistently. Retain the meeting instruction to share a screenshot/summary as an operating step; a manual Share summary action is proposed, not automatic group posting.

**Acceptance:** A user can tell Created from In transit from Received and open each source event. The displayed company/network total does not count a unit in both transit and destination. No message is sent by this PRD task.

**Source keys:** M06 M07 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB01 — Import sales invoices automatically and show age

**Primary work item:** P11-T01 · **Classification:** Functional · **Original priority:** P0

Periodically import/update relevant Zoho sales invoices into outbound work without requiring routine manual Fetch. Show source invoice number, actual source creation time, readable invoice age, last successful sync and error/recovery state. The 20-versus-30-minute cadence remains a decision.

**Acceptance:** Repeated imports create one delivery requirement and no stock movement. An old invoice fetched now retains its original age. A sync failure is not shown as no pending deliveries. Later source edits, voids or cancellations preserve fulfilled snapshots and become reviewed reconciliation; they never silently replace handed-over lines or repeat/reverse stock.

**Source keys:** A01 S3 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB02 — Separate local delivery outstation and walkout

**Primary work item:** P11-T02 · **Classification:** UI and state mapping · **Original priority:** P1

Provide clear Bangalore, Outstation and Walkout entry paths, with counters and drill-down lists using the same selected location/date/type scope. Keep one invoice/item identity across route choices. Preserve batch dispatch and existing controls until their route-specific mapping is reviewed.

**Acceptance:** A local delivery does not appear in the outstation shipped queue. Walkout does not create an unnecessary delivery schedule. The meaning of the proposed total plus two summary counts is defined before displaying invented metrics.

**Source keys:** A02 S3 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB03 — Use the final simplified status view

**Primary work item:** P11-T02 · **Classification:** UI and functional mapping · **Original priority:** P0

The later meeting direction keeps Pending, Scheduled, Out, Delivered, Shipped and In transit as relevant to each route. Remove Flagged and Packed from the main funnel for now, while retaining exception records, packing checks and history. Pending has not left; Out has left but is not delivered.

**Acceptance:** Do not implement the earlier eight-counter suggestion as the final design. Stage totals match their lists. Define Out/Shipped/In transit mapping by route and the actual one-time outward event before changing data transitions.

**Source keys:** A02 S3 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB04 — Convert customer demand to linked prebooking

**Primary work item:** P11-T03 · **Classification:** Functional · **Original priority:** P0

Allow eligible invoice items to become a prebooking while preserving customer, invoice, product and quantity. The meeting describes both advance orders generally and unavailable demand; the exact scope/payment/reservation rule needs confirmation. Do not silently convert unrelated lines of a mixed invoice.

**Acceptance:** Repeated conversion produces one linked demand record. The invoice/item can be traced back from prebooking, with requested date, availability and fulfilment state visible. Conversion itself does not receive or deduct stock.

**Source keys:** M09 A03 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB05 — Feed unfilled prebook demand into replenishment

**Primary work item:** P06-T05 · **Classification:** Functional · **Original priority:** P0

Unfilled prebook quantities appear in reorder requirements with product, required quantity/date and supplier context. Link an existing replenishment/PO where appropriate; customer demand is not itself an approved PO. Update the same outstanding demand when fulfilled or cancelled.

**Acceptance:** The meeting example currently missing from reorder becomes visible. Retrying cannot duplicate demand, transfers or POs. Open orders and reservations are considered by the chosen shortage calculation rather than counted twice.

**Source keys:** M09 A03 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB06 — Save the customer on the approved service device

**Primary work item:** P11-T04 · **Classification:** UI and integration · **Original priority:** P1

Add one Save customer contact action showing the intended service phone/account. Confirm device contacts versus an authorized Google Contacts account and supported permission flow. Handle duplicate contact, denied access and failure honestly; do not promise silent writes to any personal phone.

**Acceptance:** The correct customer name and number reach the approved destination once. Failed saving remains recoverable. Whether contact failure blocks handover is an explicit business decision, not an assumed inventory rule.

**Source keys:** A03 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB07 — Complete a checked walkout once

**Primary work item:** P11-T06 · **Classification:** UI and functional · **Original priority:** P0

Walkout shows the exact invoice items and accessories, supplying location/unit and handover checklist, including salesperson confirmation. Preserve current permission, stock and applicable payment checks. No separate dispatch approval is inferred merely from the meeting statement that walkout is simpler.

**Acceptance:** A valid handover posts outward from the correct stock once and retains actor/time/evidence. Retrying or later status changes cannot deduct again. No scheduled delivery is created for an immediate walkout.

**Source keys:** A03 A04 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB08 — Finish the operator task while reconciliation stays open

**Primary work item:** P11-T07 · **Classification:** Functional confirmed policy · **Original priority:** P0

When an item has physically left but digital stock does not match, Request supervisor help may finish the employee task while creating or linking a visible stock-reconciliation case. Retain invoice/item, physical-handover facts, location, reason and responsible supervisor. Task completion, physical handover, delivery state and stock posting remain separate facts.

**Acceptance:** Supervisor escalation does not invent stock, silently mark the discrepancy resolved, or falsely mark Delivered. The case stays open until authorized reconciliation is evidenced. Duplicate escalation links the same unresolved case. Final accounting/correction treatment is reviewed before implementation.

**Source keys:** A04 T02 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB09 — Collect delivery details through a customer link

**Primary work item:** P11-T04 · **Classification:** UI and functional · **Original priority:** P1

Provide Generate link, Copy link and a manual WhatsApp sharing action, plus an equivalent staff-assisted form. The form captures Bangalore/Outstation choice, full address, area/PIN, map link, alternate contact, delivery instructions and a relevant slot. Define which fields are required per route.

**Acceptance:** Customer submission updates the same invoice/delivery without re-entry. An invalid/expired link exposes no unrelated customer records. Staff can identify details received without assuming stock has been reserved.

**Source keys:** A06 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB10 — Keep scheduling separate from stock readiness

**Primary work item:** P11-T05 · **Classification:** Functional · **Original priority:** P0

Maintain slot capacity, cutoff and existing dispatch approval controls. Address submission and a selected time do not by themselves establish a valid stock reservation or dispatch-ready state. Show the actual stock/reservation reason and next action.

**Acceptance:** A full slot is rejected even for simultaneous bookings. Not reserved is not relabelled No stock when unallocated units exist. Scheduling creates no extra outward deduction; delivery details remain saved during stock recovery.

**Source keys:** A06 A07 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB11 — Find warehouse stock and request a transfer in context

**Primary work item:** P11-T08 · **Classification:** Functional · **Original priority:** P0

Find stock searches all four locations and shows exact model, condition, eligible available units and bin. From the delivery, reserve permitted stock or request a linked transfer to its supplying site. Warehouse-to-store-to-customer movements remain distinct; direct warehouse fulfilment requires an explicit policy.

**Acceptance:** One delivery line cannot reserve the same unit twice or create duplicate transfers. Transfer receipt and outward each affect the correct location once. A stock mismatch is not hidden by deducting two locations or inventing a store receipt.

**Source keys:** A07 M12 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB12 — Send accurate customer updates

**Primary work item:** P11-T11 · **Classification:** UI and functional · **Original priority:** P1

Retain a WhatsApp update action using the correct customer and current saved scheduling, dispatch or tracking details. Do not ask again for location already supplied unless verification is needed. Clearly distinguish opening a composer from a sent/acknowledged message.

**Acceptance:** A prepared update refers to the intended order and correct link/reference. Failed or unconfirmed sending is not shown as Sent. This handoff does not authorize automatic messages to any customer or group.

**Source keys:** A07 · **Current completion:** Unverified; reconcile current implementation in P01.

## OB13 — Link reverse pickup exchange and secondhand intake

**Primary work item:** P12-T01 · **Classification:** Functional policy required · **Original priority:** P2

Allow a reverse-pickup or old-cycle/exchange requirement against the original customer sale/delivery. Define owner, request, scheduling, pickup proof, receiving condition and authorized secondhand intake. Keep any valuation, refund or credit separately approved.

**Acceptance:** A pickup request creates no saleable secondhand stock. An actually collected cycle has one intake identity linked to the original sale; receipt, condition, credit/refund and future sale remain separately traceable.

**Source keys:** A05 · **Current completion:** Unverified; reconcile current implementation in P01.

## AU01 — Assign a clear multi-bin count

**Primary work item:** P09-T01 · **Classification:** UI and functional · **Original priority:** P1

Use photo-led location/bin choices with names, codes and directions. Define store/warehouse, one or more bins, counting scope, assignee and due date. Notify the counter and open the exact audit from My Work. Example dates in the meeting are not seeded production deadlines.

**Acceptance:** The assigned employee can Start or Continue the right audit. Scope, due date and responsibility persist. Empty or inaccessible bins are explained; multiple bins retain their distinct identities.

**Source keys:** M08 M10 · **Current completion:** Unverified; reconcile current implementation in P01.

## AU02 — Count exact products and assembly conditions

**Primary work item:** P09-T02 · **Classification:** UI and functional · **Original priority:** P0

Support brand, category, name, SKU and known alias searching within the selected scope, including the discussed EMBC alias for EMOTORAD Bharath Cycle. Confirm other alias mappings with the catalog owner. Show expected stock while counting, as previously confirmed. Record assembled/unassembled quantities separately; handle items needing no assembly appropriately. Do not invent alias meanings or classify every accessory as a bicycle.

**Acceptance:** A known SKU can be found and counted in its actual bin. Explicit 0 differs from Not counted. Condition subtotals reconcile without counting a unit twice. Reopening a saved count preserves its exact product/variant identity.

**Source keys:** M08 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## AU03 — Report an unidentified physical product

**Primary work item:** P09-T03 · **Classification:** UI and functional · **Original priority:** P0

If staff cannot find a SKU/product, provide Product not found with Take photo or Upload photo, description, observed quantity and bin/location. Route to the responsible catalog/supervisor role for identification or mapping; preserve the unresolved observation.

**Acceptance:** A photo does not silently create a duplicate product, guessed SKU or stock. After mapping, the original observation is linked into the audit once and remains explainable to the counter.

**Source keys:** M08 · **Current completion:** Unverified; reconcile current implementation in P01.

## AU04 — Separate count evidence from stock adjustment

**Primary work item:** P09-T04 · **Classification:** Functional · **Original priority:** P0

Counter submits count evidence for supervisor review. Display Expected, Counted, Difference and condition/bin detail. Keep Record differences only distinct from Apply approved adjustment. The confirmed policy is that stock changes only after supervisor review and approval; exact adjustment-versus-record-only rules remain to be configured.

**Acceptance:** Submission changes no stock. Only an authorized approved adjustment changes the intended quantity once. A counter cannot choose a destructive Set system stock action merely to finish a count. Review and recount history remain linked.

**Source keys:** M08 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## AU05 — Reconcile movements during counting

**Primary work item:** P09-T05 · **Classification:** Functional · **Original priority:** P0

Retain the count snapshot time/version and reconcile receipts, dispatches, transfers and sales that occur before approval. Decide whether to hold a narrow scope, apply movement-aware reconciliation or require a recount; do not overwrite later events with a stale absolute count.

**Acceptance:** A movement after the counter starts is visible in review. Repeated approval cannot reapply an adjustment. Stale or conflicting work is returned for explicit resolution rather than announced as a clean audit.

**Source keys:** M08 M10 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## AU06 — Cover every physical item in the baseline count

**Primary work item:** P09-T06 · **Classification:** Scope and operations · **Original priority:** P1

The warehouse baseline includes bicycles, tubes and other physical products discussed, with no silent omission. Define tracked item classes, SKU/unit conventions and ownership before expanding bicycle-first inventory. Maintain an unresolved/untracked list until the count is reconciled; establish a repeat-audit plan.

**Acceptance:** Every physical area/bin and product class has counted or explicit unresolved coverage. The meeting target by the 30th needs an actual date and owner; it is not an automatically scheduled deadline.

**Source keys:** M10 · **Current completion:** Unverified; reconcile current implementation in P01.

## ST01 — Start with locations then brand or category

**Primary work item:** P05-T01 · **Classification:** UI · **Original priority:** P1

Replace the crowded stock landing page with the four location cards. Within a location, let staff choose Brand or Category, then inspect the appropriate stock list. Keep a direct global search available so a known product does not require unnecessary drill-down.

**Acceptance:** Users can reach a brand/location stock answer without understanding raw scope codes. Search and drill-down show the same authorized underlying quantities and actual selected location.

**Source keys:** M11 · **Current completion:** Unverified; reconcile current implementation in P01.

## ST02 — Show useful searchable stock details

**Primary work item:** P05-T02 · **Classification:** UI and read contract · **Original priority:** P0

Search by product name, SKU and supported aliases. Show an optional product thumbnail with name/SKU fallback, exact variant, physical location/bin, assembled/unassembled condition, on-hand and eligible available quantity. Collect product photos gradually; missing photography must not block rollout. Selling price and cost price retain their existing permission rules; the meeting does not authorize exposing cost to all staff.

**Acceptance:** A search result explains where the actual units are and why some are unavailable. Missing data is unknown rather than zero. Duplicate names/variants are distinguishable. Sensitive columns and exports follow the same access policy.

**Source keys:** M08 M11 · **Current completion:** Unverified; reconcile current implementation in P01.

## ST03 — Explain product stock through linked events

**Primary work item:** P05-T02 · **Classification:** UI and functional · **Original priority:** P0

Product detail includes the available product photo and shows quantities at each location, condition/bin, physical versus reserved/available units and recent inward, transfer, outward and approved audit events. Each event has source reference, time, actor and relevant quantity change, rather than an unexplained running total.

**Acceptance:** A warehouse-to-store transfer and subsequent sale can be traced from the product page to their original records. The displayed balances reconcile with those events; a retry never appears as a second physical movement.

**Source keys:** M12 · **Current completion:** Unverified; reconcile current implementation in P01.

## ST04 — Make replenishment inputs and forecasts explicit

**Primary work item:** P18-T03 · **Classification:** UI and functional · **Original priority:** P2

Show configured minimum reorder level, maximum holding target and supplier/brand lead time at the agreed product/location scope. Surface replenishment requirements and a reviewable demand forecast with declared history, horizon and missing-data state. Owner/accountant-approved values and forecasting inputs are still required.

**Acceptance:** Demand, actual sales, forecast and reorder recommendation are labelled separately. Open orders and prebook demand are not double-counted. No screen promises zero stock-outs or treats a forecast as guaranteed demand.

**Source keys:** M10 M12 · **Current completion:** Unverified; reconcile current implementation in P01.

## ST05 — Export the exact filtered stock view

**Primary work item:** P18-T02 · **Classification:** UI and functional · **Original priority:** P1

Allow brand/category/location exports from the view staff are using. Include scope, as-of time, item/condition identity and correctly labelled physical quantities. A product count or bill-line count is never substituted for units.

**Acceptance:** An EMOTORAD location filter exports that authorized result, with totals matching the list and proper cost restrictions. Unknown or stale inputs remain identified instead of being exported as confident zero.

**Source keys:** M10 M11 · **Current completion:** Unverified; reconcile current implementation in P01.

## INT01 — Mirror approved stock and movement data to Sheets

**Primary work item:** P18-T06 · **Classification:** Functional proposal · **Original priority:** P2

Link audits to a Google Sheets review view and provide brand/location stock plus movement history as requested. Recommended contract: Bicycle Ops remains authoritative; Sheets mirrors committed/approved events, with pending count evidence explicitly labelled. Decide separate files versus tabs, authorized recipients and cost visibility before rollout.

**Acceptance:** Each exported event has stable identity, source time and sync state. Retry produces no duplicate rows. Sheet failure leaves the application stock intact and visibly stale; manual Sheet edits cannot silently overwrite stock without a separately approved write-back design.

**Source keys:** M10 M11 · **Current completion:** Unverified; reconcile current implementation in P01.

## INT02 — Link daily plans from KB to operational work

**Primary work item:** P04-T05 · **Classification:** UI and functional · **Original priority:** P1

Daily KB plans and My Work should identify the task, method/SOP, location, due time and decision authority, then link to the exact Bicycle Ops action. Choose which system owns assignment/status; avoid two unconnected copies of the same task.

**Acceptance:** Completing or reviewing the operational item updates the agreed task source once. Staff can move from the daily plan to the required count/transfer without searching for it again. No central user provisioning is implemented by this document.

**Source keys:** M10 T01 · **Current completion:** Unverified; reconcile current implementation in P01.

## INT03 — Arrange authorized CCTV viewer access

**Primary work item:** P19-T06 · **Classification:** Operational follow-up · **Original priority:** P2

Record the owner commitment to arrange viewer access so authorized staff can inspect actual stock movements. Confirm system, roles and permitted viewing separately. Embedded camera feeds, footage export, administrative rights or broad automatic account grants were not specified as product features.

**Acceptance:** The operational owner records completion of the approved access arrangement. No camera credentials are placed in client code, this document or a design artifact. The meeting-relative Monday date is confirmed before scheduling.

**Source keys:** A01 · **Current completion:** Unverified; reconcile current implementation in P01.

## INT04 — Use the recording as linked training material

**Primary work item:** P16-T02 · **Classification:** Operational follow-up · **Original priority:** P2

Prepare the meeting recording for the approved Drive/YouTube and learning/SOP route if the owner requests publication. Link training to these four operational processes. Confirm audience, recording permissions, publication owner and actual dates before upload.

**Acceptance:** The eventual learning link opens the approved recording for its intended audience. This PRD extraction does not upload a video, publish footage or send a group message. Fees, payroll banter and salary deductions create no development requirements.

**Source keys:** M10 A07 · **Current completion:** Unverified; reconcile current implementation in P01.

## Original44 screen/surface contracts

| ID | Module | Surface | Information | Actions | Rationale |
| --- | --- | --- | --- | --- | --- |
| S01 | Shared | My Work and notifications | Urgent own tasks; location; due time; next step and authority | Start Continue Review | One dashboard and direct record entry reduce searching. |
| S02 | Purchasing | PO list and search | PO and supplier invoice references; vendor; date; approval and sync | Create PO Open PO | Staff can find the correct document without opening every order. |
| S03 | Purchasing | PO editor and approval | Supplier/entity; exact items; quantities; destination; linked Zoho record | Submit Approve Return | Purchasing commitment is explicit and separate from receipt. |
| S04 | Inbound | Not approved worklist | Supplier; invoice; models; units; Needs counting versus Waiting for supervisor | Count goods Review count | A queue points to the actual next responsibility. |
| S05 | Inbound | Fetch upload and extraction review | Original vendor document; extracted fields; exact lines; matches and duplicates | Fetch Upload Import selected Ignore | Documents are reviewed before creating operational records. |
| S06 | Inbound | Ignored invoices | Source identity; reason; actor/time; exclusion state | Authorized Restore | Test imports stay out of real work with an audit trail. |
| S07 | Inbound | Vehicle arrival evidence | Receipt and arrival context; camera/upload result | Take photo Upload photo | Evidence belongs to this arrival, not a generic gallery. |
| S08 | Inbound | Model counting and bins | Expected; actual; variant; locked rule bins; unmatched shared bin | Review count | All eligible lines can be checked together with exceptions. |
| S09 | Inbound | Submission and waiting | Fixed quantities/bins; shortage/extra; stock added zero | Submit count Revise count | Saving a count must not look like stock posting. |
| S10 | Inbound | Supervisor receipt review | Expected Counted Difference Bin and evidence | Approve actual count Request recount | Reviewer knows exactly what quantity approval will add. |
| S11 | Inbound | Receipt result and shortage | Counted Approved Stock added; outstanding units | Count remaining goods | Later receipt cannot add the first receipt again. |
| S12 | Inbound | Home Bin Rules list and editor | Warehouse; brand; leaf categories; bin; readable rule sentence | Add Change Remove mapping | Rules are understandable without implying physical stock moved. |
| S13 | Transfer | From and To selection | Four labelled location photos; actual source and destination | Choose From and To | Recognizable places replace confusing raw directions. |
| S14 | Transfer | Items and quantities | Eligible source units; SKU/variant; condition; availability | Add items | Only stock at the chosen source can be transferred. |
| S15 | Transfer | Bin choice and setup recovery | Source/destination bin; directions; missing-bin explanation | Choose bin Create permitted bin | A setup detour must retain the transfer draft. |
| S16 | Transfer | Document review and overview | Required document type; number/date; PDF; route; exact lines | Generate Download Print Prepare dispatch | Creation, document readiness and actual departure differ. |
| S17 | Transfer | Dispatch | Tracked unit scans; actual quantities; vehicle photo; required documents | Scan Take photo Dispatch | Physical departure has attributable evidence. |
| S18 | Transfer | In transit | From/To; sent and outstanding units; document; timeline | Open receipt Report problem | Dispatched units are not yet destination availability. |
| S19 | Transfer | Receipt | Prominent origin/destination; sent versus received; scans; vehicle photo; bin | Confirm actual receipt | Receiver can cross-check the right vehicle and stock. |
| S20 | Transfer | Differences and completion | Short extra wrong damaged units; sender/receiver evidence | Submit difference Review resolution | Exact receipt completes normally; differences stay visible. |
| S21 | Outbound | Route home and invoice queue | Bangalore Outstation Walkout; scoped counters; invoice age; sync status | Open route Find invoice | Delivery type and progress are not mixed together. |
| S22 | Outbound | Invoice detail | Customer; exact items; supplying location; availability; next action | Walkout Schedule Convert eligible item | One invoice context is carried across handoffs. |
| S23 | Outbound | Prebooking and reorder | Customer demand; invoice line; required quantity/date; linked replenishment | Convert Open reorder | Demand becomes visible purchasing work without duplicate orders. |
| S24 | Outbound | Walkout contact and checklist | Service contact destination; bicycle/accessories; salesperson confirmation | Save contact Confirm handover | An immediate handover can be simple and attributable. |
| S25 | Outbound | Supervisor help and reconciliation | Physical handover claim; mismatch; invoice; location; case owner | Request supervisor help | Employee task can finish while reconciliation stays open. |
| S26 | Outbound | Customer link and details form | Route; address; area/PIN; map; alternate number; instructions; slot | Copy link Share link Submit details | Customer supplies information once with a staff-assisted alternative. |
| S27 | Outbound | Find reserve and transfer stock | Floor and warehouse availability; bin; holds; source/destination | Reserve Request transfer | The delivery can resolve stock readiness without a separate search. |
| S28 | Outbound | Bangalore planning and dispatch | Scheduled jobs; capacity; stock readiness; batch and route | Plan batch Dispatch Record outcome | Local delivery work has a coherent queue. |
| S29 | Outbound | Outstation fulfilment | Preparation evidence; carrier/tracking; shipped/transit states | Record shipment Update tracking | Outstation progress differs from local out-for-delivery. |
| S30 | Outbound | Customer updates | Correct customer/order; saved address or tracking; send result | Prepare WhatsApp update | Existing information is reused without false Sent claims. |
| S31 | Outbound | Reverse pickup and exchange | Original sale; old cycle; pickup owner; condition; secondhand link | Request pickup Record collection | Pickup requests and saleable secondhand stock are different events. |
| S32 | Audit | Plan and assign | Location/bin photos; multi-bin scope; counter; due date | Create count | Counter knows what and where to count. |
| S33 | Audit | Assignment queue | Pending/in-progress/submitted audit; location; due time | Start Continue | My Work and notifications open the right count. |
| S34 | Audit | Counting | Expected visible; exact SKU/bin; brand/category search; condition split | Record count Submit | Zeros, uncounted lines and assembly condition remain distinct. |
| S35 | Audit | Unidentified item | Photo; observed quantity; bin; description; unresolved identity | Report product not found | An unknown physical item is retained without guessing a SKU. |
| S36 | Audit | Supervisor difference review | Expected actual variance; evidence; movements since count | Record differences Approve adjustment Recount | Recording evidence does not itself overwrite stock. |
| S37 | Audit | Result and coverage | Approved changes; unresolved lines/classes; actor/time; export state | View result Export | A baseline cannot silently omit tubes or unresolved products. |
| S38 | Stock | Four location home | Recognizable place photos and names; direct search | Open location Search | A clean start replaces a crowded scope panel. |
| S39 | Stock | Brand and category browse | Location; brand/category; bin; condition; labelled unit quantities | Filter Inspect product Export | Staff can answer a stock question in a few clear steps. |
| S40 | Stock | Global product search | Name/SKU/known alias; variant; location; condition; permitted prices | Find stock | Known-product searches should not require a long drill-down. |
| S41 | Stock | Product detail and movements | Per-location physical/reserved/available stock; bins; inward/transfer/sale/audit events | Open source event Export | Every balance can be explained through linked movements. |
| S42 | Stock | Replenishment and forecast | Min/max; lead time; unfilled demand; open orders; forecast basis | Review requirement | Recommendations remain distinguishable from observed facts. |
| S43 | Connected | Exports Sheets and KB links | Exact scope; as-of/sync state; task/SOP link; authorized recipients | Export Open Sheet Open task | Mirror/report failure must not alter the inventory master. |
| S44 | Configuration | Responsibilities and integrations | Operator/reviewer/sender/receiver roles; Restore capability; org/site mappings | Authorized configure | Permissions and data mappings are explicit deployment dependencies. |

## Original20 cross-flow acceptance cases

| ID | Scenario | Expected outcome |
| --- | --- | --- |
| AT01 | Import a supplier bill through fetch and upload, then retry. | One linked bill/inbound source, no duplicate stock; ignored identity remains excluded. |
| AT02 | Use one PO with two supplier invoices. | Both references are visible/searchable without overwriting or merging bills. |
| AT03 | Bill 10; count 8; submit; approve twice. | Submit adds 0. Approval adds 8 once; 2 stay pending. Original payable is unchanged. |
| AT04 | Apply shared bin beside a Home Bin Rule; enter a zero-count line. | Only unmatched destinations change. Zero-count line remains visible with its full shortage. |
| AT05 | Edit a submitted count or change its bin rule before approval. | Snapshot cannot mutate silently; stale approval is blocked or requires a new reviewed version. |
| AT06 | Attempt transfers of 3 units when only 2 are eligible, including parallel requests. | Overcommit is rejected; the same unit/reservation is not promised twice. |
| AT07 | Dispatch and receive a transfer with scans, photos and a document. | Named route and evidence are linked; source/transit/destination reconcile and retry does not add twice. |
| AT08 | Receive fewer or wrong units, or lack a required document. | Difference or document blocker remains explicit; the whole transfer is not falsely complete. |
| AT09 | Refetch invoices, then amend or cancel one after handover. | One outward effect remains. Fulfilled lines and source versions are preserved; consequential amendments create reviewed reconciliation, not silent stock reversal/re-deduction. |
| AT10 | Choose Bangalore versus Outstation and inspect each status count. | Each counter opens the same scoped population and only relevant route stages appear. |
| AT11 | Convert one unavailable line to prebook twice and later fulfil it. | One demand/reorder link; unrelated invoice lines remain unaffected; outstanding demand closes correctly. |
| AT12 | Record physical handover while digital floor stock mismatches. | Employee task may finish; linked reconciliation case stays open; no invented stock or false delivery success. |
| AT13 | Fill customer details with no valid reservation or a full slot. | Details persist; readiness is not fabricated; capacity is enforced server-side. |
| AT14 | Find warehouse stock from an outbound delivery and request a transfer twice. | Exact source/condition/bin is visible; one reservation/transfer; later outward does not deduct both sites. |
| AT15 | Request an exchange pickup and then receive the old bicycle. | Request, collection, intake and financial disposition are separate linked events. |
| AT16 | Count stock while another receipt/transfer/sale occurs; report an unknown SKU. | Movement context is reconciled before adjustment; photo observation is preserved until product mapping. |
| AT17 | Fail or retry a Google Sheet update after an approved event. | Application stock remains authoritative; Sheet is stale visibly; no duplicate movement rows on retry. |
| AT18 | Use receiver, supervisor, denied-cost and denied-Restore capabilities. | Both platforms enforce server rights; hiding a button is not the sole authorization check. |
| AT19 | Test mobile camera denial, failed upload, lost network and an unknown POST result. | Work remains recoverable. No false Saved/Sent/Approved. Unknown mutation outcomes reconcile before retry. |
| AT20 | Use phone widths 320/390 and web 768/1024/1440 with keyboard/scanner. | All required fields/actions remain usable; readable contrast, labels and tap/keyboard equivalents; no page-wide overflow. |

## Retained open decisions

These are implementation questions, not permission to override confirmed choices. They are routed to their owning phase.

| ID | Decision | What needs resolving | Responsibility template |
| --- | --- | --- | --- |
| D01 | Zoho PO creation stage | Create remote draft before local approval or create only on approval; define expected inbound trigger and duplicate linking. | Owner and integration developer |
| D03 | Automatic sales invoice cadence | Choose every 20 or every 30 minutes; define authoritative timestamp, permitted invoice filters and recovery. | Owner |
| D04 | Transfer entity and document mapping | Map all four physical sites to entity/GST registration and approved invoice/challan/e-way applicability. Confirm Zoho organization/customer mapping and document workflow. | Accountant and owner |
| D05 | Receiving differences | Approve the damage, extra-unit disposition and final shortage closure rules. Preserve the settled 8-of-10 partial-count behaviour. | Owner and supervisor |
| D06 | Outbound stages and summary metrics | Map the six final visible stage names to each route and define the proposed total plus two summary values, including walkouts. Retain existing batch/packing/exception history. | Owner and operations |
| D07 | Prebooking definition | Any advance customer order or only unavailable demand; item versus invoice conversion; payment, reservation, requested-date and cancellation treatment. | Owner |
| D08 | Contact and customer form policy | Approved contact destination; duplicate/permission handling; whether contact failure blocks handover; required fields by delivery route. | Owner and developer |
| D09 | Direct fulfilment and reconciliation | Employee task completion with reconciliation open is confirmed. Define authorized stock correction, closure evidence, supplying source and whether warehouse-direct-to-customer is allowed. | Owner and accountant |
| D10 | Reverse pickup and secondhand | Define trigger, owner, states, condition, intake, valuation and approved credit/refund treatment. | Owner and service operations |
| D11 | Audit concurrency and coverage | Choose freeze/reconcile/recount strategy, difference-only versus adjustment authority, recurring audit plan, and all item classes/SKU conventions. | Owner and inventory developer |
| D12 | Sheets and forecasting | Confirm master/mirror direction, files versus tabs, recipients, refresh policy, min/max/lead-time values and forecast horizon/source history. | Owner and reporting developer |
| D13 | Roles evidence and integration controls | Configure actual roles, snapshot/version rules, transaction/retry boundaries, supported uploads, retention and secure service permissions. | Owner and developer |

## Source-key index

| Key | Source context |
| --- | --- |
| M01 | Main meeting section on PO, Zoho Bills, invoice number and vendor-invoice placement. |
| M02 | Main meeting section on fetched/uploaded invoices, arrival photo and physical inward. |
| M03 | Main meeting section on individual counts, shared bin and the requested receive-all action. |
| M04 | Main meeting section on four transfer locations, source stock and quantity limits. |
| M05 | Main meeting section on automatic delivery challan download/print and dispatch documents. |
| M06 | Main meeting section on missing-bin setup and transfer screenshot sharing. |
| M07 | Main meeting section on dispatch/receipt photos, notifications and sender/receiver responsibilities. |
| M08 | Main meeting section on audit assignment, brand/SKU counting, assembly condition and unknown product photos. |
| M09 | Main meeting section on unavailable prebook demand not appearing in reorder. |
| M10 | Main meeting section on baseline warehouse count, KB daily work, regular audits and Sheet review. |
| M11 | Main meeting section on four stock-location cards, brand/category navigation, search and exports. |
| M12 | Main meeting section on Sunny product details, movement history, min/max, lead time and forecast. |
| A01 | Attached continuation opening: automatic 20/30-minute invoice imports, invoice age and CCTV viewer access. |
| A02 | Attached continuation status discussion: initial eight counters, then simplified route-specific stages. |
| A03 | Attached continuation prebooking, service-device contacts and walkout handover checklist. |
| A04 | Attached continuation floor-stock mismatch, supervisor escalation and 30-second aspiration. |
| A05 | Attached continuation reverse pickup, exchange and secondhand inventory discussion. |
| A06 | Attached continuation customer self-fill link, address/map/alternate number/instructions/slot. |
| A07 | Attached continuation stock reservation, warehouse search, transfer request and WhatsApp update. |
| S1 | Provided screenshot of transfers/new: cryptic locations/directions and Tax invoice required warning. |
| S2 | Provided screenshot of transfer receipt: route outside the modal; prefilled dispatched quantity; no vehicle photo control; attached document has unknown number/date. |
| S3 | Provided screenshot of deliveries: four summary cards, eight status chips, mixed fulfilment modes and manual Fetch. |
| T01 | Prior explicit owner design decisions retained: simple English; one My Work; role permissions; count-first inward; persistent Ignore; locked Home Bin Rules; transfer scans at dispatch/receipt; exact transfer receipt without extra approval, differences reviewed; audit expected visible and adjustment after approval. |
| T02 | Owner answer during this PRD preparation: finish the employee task while keeping stock reconciliation open. |
| T03 | Owner answer during this PRD preparation: show supplier invoice numbers on Bicycle Ops purchase-order and inbound lists. |
| E1 | Zoho Books Purchase Order API https://www.zoho.com/books/api/v3/purchase-order/ |
| E2 | Zoho Books Bills API https://www.zoho.com/books/api/v3/bills/ |
| E3 | Zoho Books Delivery Challans API https://www.zoho.com/books/api/v3/delivery-challans/ |
| E4 | Official E Way Bill System FAQ https://docs.ewaybillgst.gov.in/html/faq.html |
