# Route-to-phase ownership

All 165 known route entries have exactly one primary phase. Original evidence and ambiguity notes remain in [JSON](Route-Phase-Coverage.json) and [CSV](Route-Phase-Coverage.csv). Ownership is not missing-feature or completion status. P01 and P20 are cross-route gates; P02/P03 apply their shared contracts across every owning phase.

| ID | Route | Primary phase | Purpose |
| --- | --- | --- | --- |
| S163 | /login | P02 | Bicycle Ops sign in |
| S165 | /work | P04 | My Work |
| S041 | / | P04 | Operations overview |
| S155 | /desktop | P04 | Operations overview |
| S032 | /inbound | P07 | Receive supplier goods |
| S031 | /inbound/[id] | P07 | Receive supplier goods |
| S153 | /desktop/inbound | P07 | Receive supplier goods |
| S152 | /desktop/inbound/[id] | P07 | Receive supplier goods |
| S026 | /deliveries | P11 | Customer handover and dispatch |
| S043 | /prebookings | P11 | Pre-booked demand |
| S019 | /deliveries/[id] | P11 | Customer handover and dispatch |
| S022 | /deliveries/blr | P11 | Bangalore delivery queue |
| S023 | /deliveries/dispatch | P11 | Batch dispatch |
| S025 | /deliveries/outstation | P11 | Outstation shipment queue |
| S027 | /deliveries/prebook | P11 | Pre-booking handoff |
| S028 | /deliveries/walkout | P11 | Walkout handover queue |
| S020 | /deliveries/[id]/walkout | P11 | Confirm walkout |
| S021 | /deliveries/blr/[id] | P11 | Customer handover and dispatch |
| S024 | /deliveries/outstation/[id] | P11 | Customer handover and dispatch |
| S151 | /desktop/deliveries | P11 | Customer handover and dispatch |
| S150 | /desktop/deliveries/[id] | P11 | Customer handover and dispatch |
| S139 | /transfers | P08 | Move stock between locations |
| S137 | /transfers/[id] | P08 | Move stock between locations |
| S138 | /transfers/new | P08 | Move stock between locations |
| S010 | /approvals | P04 | Approval queue |
| S129 | /stock-audit | P09 | Count physical stock |
| S125 | /stock-audit/[id] | P09 | Count this stock |
| S127 | /stock-audit/brand-count | P09 | Brand stock count |
| S128 | /stock-audit/new | P09 | Set up a stock count |
| S126 | /stock-audit/[id]/review | P09 | Review stock differences |
| S014 | /bins | P05 | Physical storage bins |
| S015 | /categories | P05 | Product categories |
| S044 | /price-correction | P05 | Price discrepancy review |
| S060 | /scanner | P05 | Scan a product or unit |
| S063 | /second-hand | P12 | Secondhand bicycle lifecycle |
| S124 | /stock | P05 | Stock availability and identity |
| S130 | /stock-management | P05 | Stock work navigation |
| S131 | /stores | P05 | Stores and warehouses |
| S035 | /more/bins | P05 | Legacy bin link |
| S037 | /more/label-designer | P05 | Label format designer |
| S061 | /second-hand/[id] | P12 | Secondhand bicycle lifecycle |
| S062 | /second-hand/new | P12 | Secondhand bicycle lifecycle |
| S064 | /second-hand/verify | P12 | Secondhand bicycle lifecycle |
| S118 | /stock/[id] | P05 | Stock availability and identity |
| S120 | /stock/by-bin | P05 | Stock by bin |
| S122 | /stock/by-store | P05 | Stock by store |
| S123 | /stock/condition | P05 | Assembled and unassembled stock |
| S140 | /units/labels | P05 | Physical unit labels |
| S117 | /stock/[id]/barcode | P05 | Product barcode |
| S119 | /stock/[id]/serials | P05 | Bicycle unit records |
| S121 | /stock/by-location/[location] | P05 | Stock at one location |
| S149 | /desktop/barcode | P05 | Product barcode and label print queue |
| S158 | /desktop/stock | P05 | Stock availability and identity |
| S157 | /desktop/stock/[id] | P05 | Stock availability and identity |
| S048 | /purchase-orders | P06 | Purchasing and replenishment |
| S052 | /reorder | P06 | Legacy replenishment link |
| S146 | /vendors | P06 | Supplier directory |
| S036 | /more/brands | P05 | Brands and lead times |
| S046 | /purchase-orders/[id] | P06 | Purchasing and replenishment |
| S047 | /purchase-orders/new | P06 | Purchasing and replenishment |
| S144 | /vendors/[id] | P06 | Supplier directory |
| S145 | /vendors/new | P06 | Supplier directory |
| S161 | /desktop/vendors | P06 | Supplier directory |
| S160 | /desktop/vendors/[id] | P06 | Supplier directory |
| S011 | /assembly | P10 | Bicycle build queue |
| S143 | /vendor-issues | P10 | Supplier issues |
| S141 | /vendor-issues/[id] | P10 | Supplier issues |
| S142 | /vendor-issues/new | P10 | Supplier issues |
| S002 | /accounts | P14 | Accounts work overview |
| S013 | /bills | P14 | Supplier bills |
| S030 | /expenses | P13 | Store expenses |
| S065 | /service-revenue | P17 | Service revenue review |
| S001 | /accounts/bank-upload | P15 | Bank statement upload |
| S005 | /accounts/settlement | P15 | Daily settlement |
| S006 | /accounts/vendor-ledger | P14 | Vendor ledger overview |
| S012 | /bills/[id] | P14 | Supplier bills |
| S029 | /expenses/new | P13 | Store expenses |
| S033 | /ledger/[id] | P14 | Supplier statement comparison |
| S042 | /payments/new | P14 | Record supplier payment |
| S003 | /accounts/reconcile/[id] | P15 | Bank reconciliation |
| S004 | /accounts/settlement/[id] | P15 | Daily settlement |
| S147 | /desktop/accounts | P14 | Accounts work overview |
| S018 | /customers | P15 | Customers and customer dues |
| S051 | /receivables | P15 | Customer receivables |
| S049 | /receivables/[id] | P15 | Customer receivables |
| S050 | /receivables/new | P15 | Customer receivables |
| S017 | /customers/[id]/receivables | P15 | Customers and customer dues |
| S066 | /services/assembly | P17 | Service assembly record |
| S067 | /services/billing | P17 | Service billing |
| S068 | /services/counter | P17 | Receive a service bicycle |
| S070 | /services/history | P17 | Service history |
| S071 | /services/manager | P17 | Service performance and exceptions |
| S072 | /services/mechanic | P17 | My repair jobs |
| S073 | /services/prices | P17 | Service price list |
| S075 | /services/supervisor | P17 | Workshop supervisor queue |
| S076 | /services/updates | P17 | Customer update queue |
| S069 | /services/counter/queue | P17 | Service counter queue |
| S074 | /services/supervisor/assign | P17 | Assign mechanic |
| S134 | /team | P03 | People and local access |
| S132 | /team/[id] | P03 | Local team member detail |
| S133 | /team/new | P03 | Add a local team member |
| S136 | /team/permissions | P03 | Roles and permissions |
| S135 | /team/permissions/gaps | P03 | Permission gap review |
| S159 | /desktop/team | P03 | People and local access |
| S009 | /analytics | P18 | Operations analytics |
| S057 | /reports | P18 | Operational and financial reports |
| S008 | /analytics/devices | P18 | Application/device analytics |
| S053 | /reports/cd-summary | P18 | Cash discount report |
| S054 | /reports/daily | P18 | Daily operations report |
| S055 | /reports/expense-summary | P18 | Expense report |
| S056 | /reports/movement | P18 | Stock movement report |
| S058 | /reports/purchase | P18 | Purchase report |
| S059 | /reports/stock-value | P18 | Stock value report |
| S156 | /desktop/reports | P18 | Operational and financial reports |
| S007 | /activity | P19 | Activity trail |
| S016 | /complaints | P12 | Customer complaints |
| S038 | /more | P19 | Application shortcuts |
| S040 | /notifications | P04 | My notifications |
| S045 | /profile | P03 | My identity and notification settings |
| S081 | /settings | P19 | Application settings |
| S034 | /more/alerts | P04 | Operational alerts |
| S039 | /more/whatsapp-templates | P19 | Message templates |
| S077 | /settings/ai | P19 | AI settings |
| S078 | /settings/approvals | P04 | Approval settings |
| S079 | /settings/integrations | P19 | Integration settings |
| S080 | /settings/notifications | P04 | Notification settings |
| S082 | /settings/storage | P19 | Storage settings |
| S148 | /desktop/activity | P19 | Activity trail |
| S154 | /desktop/more | P19 | Desktop settings fallback |
| S103 | /staff-lms | P16 | Staff learning |
| S086 | /staff-lms/admin | P16 | Staff learning |
| S094 | /staff-lms/compare | P16 | Compare products |
| S095 | /staff-lms/flashcards | P16 | Product flashcards |
| S096 | /staff-lms/leaderboard | P16 | Learning leaderboard |
| S098 | /staff-lms/learn | P16 | Staff learning |
| S101 | /staff-lms/learning | P16 | Staff learning |
| S105 | /staff-lms/playbooks | P16 | Work playbooks |
| S106 | /staff-lms/practice | P16 | Practice customer situations |
| S108 | /staff-lms/product-learning | P16 | Staff learning |
| S110 | /staff-lms/products | P16 | Staff learning |
| S111 | /staff-lms/profile | P16 | My learning progress |
| S113 | /staff-lms/quizzes | P16 | Learning quizzes |
| S114 | /staff-lms/rank | P16 | My learning rank |
| S116 | /staff-lms/videos | P16 | Training videos |
| S083 | /staff-lms/admin/announcements | P16 | Learning announcements |
| S084 | /staff-lms/admin/courses | P16 | Manage courses |
| S085 | /staff-lms/admin/dashboard | P16 | Learning administration overview |
| S087 | /staff-lms/admin/products | P16 | Manage product learning |
| S088 | /staff-lms/admin/research | P16 | Learning research |
| S089 | /staff-lms/admin/scenarios | P16 | Manage practice scenarios |
| S090 | /staff-lms/admin/settings | P16 | Learning settings |
| S091 | /staff-lms/admin/team | P16 | Learning team overview |
| S092 | /staff-lms/admin/tips | P16 | Manage short tips |
| S093 | /staff-lms/admin/videos | P16 | Manage training videos |
| S097 | /staff-lms/learn/[moduleId] | P16 | Staff learning |
| S099 | /staff-lms/learn/weekly-test | P16 | Staff learning |
| S100 | /staff-lms/learning/[moduleId] | P16 | Staff learning |
| S102 | /staff-lms/learning/weekly-test | P16 | Staff learning |
| S104 | /staff-lms/playbooks/[id] | P16 | Work instruction |
| S107 | /staff-lms/product-learning/[id] | P16 | Staff learning |
| S109 | /staff-lms/products/[id] | P16 | Staff learning |
| S112 | /staff-lms/quizzes/[id] | P16 | Take a quiz |
| S115 | /staff-lms/showroom/[id] | P16 | Product showroom learning |
| S162 | /fill/[token] | P11 | Customer delivery details |
| S164 | /review/[token] | P17 | Customer service review |
