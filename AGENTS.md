# Architecture rules
- Operation forms share SubAccountFields and pure sub-account selection helpers; analytic entities are linked by parent account number and type, preventing cross-account suggestions.
- Preserve existing transaction property names when replacing account selectors so stored operations remain readable.
- Inventory module lives in src/components/inventory with pure logic in src/utils/inventory.ts and a separate localStorage key; stock quantities are stored in the smallest unit so unit conversion stays consistent.
- Currency form metadata is optional on existing currency records and does not alter transaction conversion logic, preserving legacy data and accounting behavior.
- Operation icon toolbars opt into ActionToolbar's icon layout and shared Button variants so other screens retain their existing controls.
- Reports hub tabs live in src/components/reports and derive balances from src/utils/ledger.ts, which matches operations to chart accounts by sub-account then account name, so stored operations need no migration.
