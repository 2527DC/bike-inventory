# Workflow and phase relationships

These diagrams describe target design contracts. They do not authorize functional implementation or assert that all transitions already exist.

## Physical stock journey

```mermaid
flowchart TD
  DEM[Customer demand or replenishment need] --> PO[PO prepared and approved]
  PO --> EXP[Linked expected inbound]
  BILL[Supplier bill fetched or uploaded and reviewed] --> EXP
  EXP --> COUNT[Physical arrival photo and count by model]
  COUNT --> SUB[Submit count: stock unchanged]
  SUB --> REV[Supervisor reviews actual count]
  REV --> STOCK[Approved actual stock added once]
  REV --> DIFF[Shortage damage or extras follow-up]
  STOCK --> ASM[Assembly changes condition]
  STOCK --> TR[Transfer reserved from source]
  ASM --> TR
  TR --> SEND[Document ready: scan and vehicle photo]
  SEND --> TRANSIT[Dispatched stock in transit]
  TRANSIT --> RECEIVE[Destination scan count and photo]
  RECEIVE --> EXACT{Matches sent stock?}
  EXACT -->|Yes| DEST[Staff confirms destination receipt once]
  EXACT -->|No| CASE[Supervisor resolves difference]
  DEST --> OUT[Authorized outward from actual supplying stock once]
  STOCK --> OUT
  OUT --> RET[Return request and physical intake]
  RET --> DISP[Approved condition and financial disposition]
  DISP --> STOCK
```

## Audit and exceptions

```mermaid
flowchart TD
  ASSIGN[Assign location bins counter and due date] --> ACT[Expected visible: record actual and condition]
  ACT --> UNKNOWN[Unknown item: photo observation for mapping]
  ACT --> SNAP[Submit count snapshot: stock unchanged]
  SNAP --> MOV[Review movements since count snapshot]
  MOV --> REVIEW[Supervisor reviews variance]
  REVIEW --> ONLY[Record differences only if permitted]
  REVIEW --> ADJ[Approved adjustment applied once]
  HAND[Physical customer handover but system mismatch] --> TASK[Employee task finished with evidence]
  TASK --> OPEN[Stock reconciliation remains open]
  OPEN --> RESOLVE[Authorized correction and closure evidence]
```

## Financial traceability

```mermaid
flowchart LR
  PO[PO commitment] --> BILL[Supplier bill and official payable]
  BILL --> REC[Approved physical receipt and units]
  REC --> MOVE[Assembly transfer and outward history]
  BILL --> LED[Entity-specific vendor ledger]
  NOTE[Issued credits and approved discounts] --> LED
  PAY[Evidence-backed allocated payment] --> LED
  PAY --> ZOHO[Authorized Zoho posting and source ID]
  BANK[Bank statement evidence] --> MATCH[Reconcile actual credits and debits]
  ZOHO --> MATCH
  SALE[Customer invoice and receipts] --> MATCH
  CARD[Card or finance clearing case] --> MATCH
  MATCH --> UNRES[Unexplained difference stays open]
  MOVE --> VALUE[Accountant-approved quantity and value bridge]
  LED --> VALUE
```

## Delivery dependency map

```mermaid
flowchart TD
  P01[01 Baseline] --> P02[02 Shared UI]
  P01 --> P03[03 Roles and scopes]
  P02 --> P04[04 My Work]
  P03 --> P04
  P02 --> P05[05 Catalog and stock]
  P03 --> P05
  P05 --> P06[06 Purchasing]
  P06 --> P07[07 Inbound]
  P05 --> P08[08 Transfers]
  P05 --> P09[09 Audits]
  P05 --> P10[10 Assembly]
  P08 --> P11[11 Outbound]
  P11 --> P12[12 Returns]
  P02 --> P13[13 Expenses]
  P07 --> P14[14 Vendor finance]
  P13 --> P15[15 Money reconciliation]
  P14 --> P15
  P02 --> P16[16 LMS]
  P02 --> P17[17 Service]
  P15 --> P18[18 Reports and Sheets]
  P03 --> P19[19 Integrations and users]
  P18 --> P20[20 Acceptance and release]
  P12 --> P20
  P09 --> P20
  P10 --> P20
  P16 --> P20
  P17 --> P20
  P19 --> P20
  P04 --> P20
```

The diagram is a readable summary, not every dependency edge. Exact phase prerequisites are in the master table and phase files. Shared design and independent work can proceed with agreed contracts; financial or stock mutation must wait for real prerequisite behavior and explicit approval.
