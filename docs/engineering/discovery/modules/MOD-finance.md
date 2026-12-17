# Finance

**MOD-finance** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/manager-finance · **list_finance** · API-4bbf312c9676 · [backend/app/modules/finance/routes.py:186](../../../../backend/app/modules/finance/routes.py#L186)
- GET /api/v1/manager-finance/adjustment-reasons · **list_adjustment_reasons** · API-9541803ec0a7 · [backend/app/modules/finance/routes.py:396](../../../../backend/app/modules/finance/routes.py#L396)
- POST /api/v1/manager-finance/adjustment-reasons · **create_adjustment_reason** · API-e30788c7904e · [backend/app/modules/finance/routes.py:404](../../../../backend/app/modules/finance/routes.py#L404)
- PATCH /api/v1/manager-finance/adjustment-reasons/{reason_id} · **update_adjustment_reason** · API-2c3dbd3bc54a · [backend/app/modules/finance/routes.py:418](../../../../backend/app/modules/finance/routes.py#L418)
- POST /api/v1/manager-finance/clients/{client_id}/activate · **activate_client_account** · API-158c1e47aaae · [backend/app/modules/finance/routes.py:829](../../../../backend/app/modules/finance/routes.py#L829)
- GET /api/v1/manager-finance/clients/{client_id}/statement · **client_statement** · API-04e3ebf67a2d · [backend/app/modules/finance/routes.py:789](../../../../backend/app/modules/finance/routes.py#L789)
- GET /api/v1/manager-finance/clients/{client_id}/statement.xlsx · **export_client_statement** · API-6154d1f4b846 · [backend/app/modules/finance/routes.py:808](../../../../backend/app/modules/finance/routes.py#L808)
- GET /api/v1/manager-finance/contracts/{contract_id}/collection-workspace · **collection_workspace** · API-61686ae62000 · [backend/app/modules/finance/routes.py:579](../../../../backend/app/modules/finance/routes.py#L579)
- GET /api/v1/manager-finance/contracts/{contract_id}/invoices · **list_contract_invoices** · API-39bc564d7054 · [backend/app/modules/finance/routes.py:573](../../../../backend/app/modules/finance/routes.py#L573)
- POST /api/v1/manager-finance/contracts/{contract_id}/invoices · **create_contract_invoice** · API-ddecbbd3be84 · [backend/app/modules/finance/routes.py:493](../../../../backend/app/modules/finance/routes.py#L493)
- PUT /api/v1/manager-finance/contracts/{contract_id}/invoices/{invoice_id} · **edit_contract_invoice** · API-b5a47704e0dc · [backend/app/modules/finance/routes.py:528](../../../../backend/app/modules/finance/routes.py#L528)
- POST /api/v1/manager-finance/contracts/{contract_id}/invoices/{invoice_id}/cancel · **cancel_contract_invoice** · API-75acbf83bbad · [backend/app/modules/finance/routes.py:561](../../../../backend/app/modules/finance/routes.py#L561)
- POST /api/v1/manager-finance/contracts/{contract_id}/invoices/{invoice_id}/collect · **collect_invoice** · API-31fab4a68ee3 · [backend/app/modules/finance/routes.py:586](../../../../backend/app/modules/finance/routes.py#L586)
- POST /api/v1/manager-finance/contracts/{contract_id}/invoices/{invoice_id}/confirm · **confirm_contract_invoice** · API-7601fecf5b36 · [backend/app/modules/finance/routes.py:549](../../../../backend/app/modules/finance/routes.py#L549)
- GET /api/v1/manager-finance/contracts/{contract_id}/profile · **read_contract_profile** · API-3b1ece6c7087 · [backend/app/modules/finance/routes.py:368](../../../../backend/app/modules/finance/routes.py#L368)
- PUT /api/v1/manager-finance/contracts/{contract_id}/profile · **save_contract_profile** · API-e6b15e56b530 · [backend/app/modules/finance/routes.py:374](../../../../backend/app/modules/finance/routes.py#L374)
- GET /api/v1/manager-finance/contracts/{contract_id}/receipts · **list_contract_receipts** · API-51430800b6c6 · [backend/app/modules/finance/routes.py:854](../../../../backend/app/modules/finance/routes.py#L854)
- POST /api/v1/manager-finance/contracts/{contract_id}/receipts · **create_contract_receipt** · API-2d28e7771ca9 · [backend/app/modules/finance/routes.py:841](../../../../backend/app/modules/finance/routes.py#L841)
- POST /api/v1/manager-finance/contracts/{contract_id}/receipts/{receipt_id}/allocations · **allocate_contract_receipt** · API-e8723e989b22 · [backend/app/modules/finance/routes.py:870](../../../../backend/app/modules/finance/routes.py#L870)
- GET /api/v1/manager-finance/contracts/{contract_id}/schedules · **list_schedules** · API-8c6ea31c677b · [backend/app/modules/finance/routes.py:447](../../../../backend/app/modules/finance/routes.py#L447)
- POST /api/v1/manager-finance/contracts/{contract_id}/schedules · **create_schedule** · API-08799318d4ca · [backend/app/modules/finance/routes.py:435](../../../../backend/app/modules/finance/routes.py#L435)
- DELETE /api/v1/manager-finance/contracts/{contract_id}/schedules/{schedule_id} · **delete_schedule** · API-4ccd5b3be58e · [backend/app/modules/finance/routes.py:480](../../../../backend/app/modules/finance/routes.py#L480)
- PUT /api/v1/manager-finance/contracts/{contract_id}/schedules/{schedule_id} · **update_schedule** · API-e206187f14a0 · [backend/app/modules/finance/routes.py:460](../../../../backend/app/modules/finance/routes.py#L460)
- GET /api/v1/manager-finance/contracts/{contract_id}/summary · **contract_finance_summary** · API-d0a5932bbcad · [backend/app/modules/finance/routes.py:885](../../../../backend/app/modules/finance/routes.py#L885)
- GET /api/v1/manager-finance/dashboard · **financial_dashboard** · API-481a57ae3b20 · [backend/app/modules/finance/routes.py:634](../../../../backend/app/modules/finance/routes.py#L634)
- GET /api/v1/manager-finance/payments · **payment_workspace** · API-e3f9fb6d1487 · [backend/app/modules/finance/routes.py:860](../../../../backend/app/modules/finance/routes.py#L860)
- GET /api/v1/manager-finance/tickets/lookup · **lookup_ticket_finance** · API-0725d3d5662f · [backend/app/modules/finance/routes.py:193](../../../../backend/app/modules/finance/routes.py#L193)
- GET /api/v1/manager-finance/tickets/{ticket_id} · **read_finance** · API-f21e2ea155b9 · [backend/app/modules/finance/routes.py:200](../../../../backend/app/modules/finance/routes.py#L200)
- POST /api/v1/manager-finance/tickets/{ticket_id}/decisions · **create_decision** · API-e18d1466a83e · [backend/app/modules/finance/routes.py:207](../../../../backend/app/modules/finance/routes.py#L207)
- POST /api/v1/manager-finance/tickets/{ticket_id}/ledger · **create_ledger_entry** · API-c0f0f92533a2 · [backend/app/modules/finance/routes.py:219](../../../../backend/app/modules/finance/routes.py#L219)
- POST /api/v1/manager-finance/tickets/{ticket_id}/payments · **create_ticket_payment** · API-b54e3e43f935 · [backend/app/modules/finance/routes.py:241](../../../../backend/app/modules/finance/routes.py#L241)

## Data ownership and dependencies

- Tables: DB-ticket_commercial_decisions, DB-ticket_finance_ledger_entries, DB-contract_finance_profiles, DB-contract_billing_schedules, DB-contract_invoices, DB-contract_receipts, DB-contract_receipt_allocations, DB-finance_adjustment_reasons, DB-contract_collections
- Imports from: MOD-clients, MOD-contracts, MOD-iam, MOD-tickets
- Imported by: MOD-dashboards, MOD-platform

## Source index

- [backend/app/modules/finance/__init__.py](../../../../backend/app/modules/finance/__init__.py)
- [backend/app/modules/finance/models.py](../../../../backend/app/modules/finance/models.py)
- [backend/app/modules/finance/routes.py](../../../../backend/app/modules/finance/routes.py)
- [backend/app/modules/finance/schemas.py](../../../../backend/app/modules/finance/schemas.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 31. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: client.manage, finance.dashboard.view, finance.invoice.cancel, finance.invoice.confirm, finance.invoice.create, finance.invoice.edit, finance.manage, finance.payment.collect, finance.view, report.export
- Browser consumers linked by request template: [frontend/src/components/FinancialAnalyticsDashboard.tsx](../../../../frontend/src/components/FinancialAnalyticsDashboard.tsx), [frontend/src/pages/ClientFinanceStatementPanel.tsx](../../../../frontend/src/pages/ClientFinanceStatementPanel.tsx), [frontend/src/pages/ContractFinancePanel.tsx](../../../../frontend/src/pages/ContractFinancePanel.tsx), [frontend/src/pages/CrmCatalogsPage.tsx](../../../../frontend/src/pages/CrmCatalogsPage.tsx), [frontend/src/pages/ManagerFinancePage.tsx](../../../../frontend/src/pages/ManagerFinancePage.tsx), [frontend/src/pages/PaymentsPage.tsx](../../../../frontend/src/pages/PaymentsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_contract_finance.py](../../../../backend/app/tests/test_contract_finance.py), [backend/app/tests/test_exception_finance.py](../../../../backend/app/tests/test_exception_finance.py)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-contract_billing_schedules | 10 | MOD-finance | [backend/app/modules/finance/models.py:84](../../../../backend/app/modules/finance/models.py#L84) |
| DB-contract_collections | 15 | MOD-contracts, MOD-finance | [backend/app/modules/finance/models.py:166](../../../../backend/app/modules/finance/models.py#L166) |
| DB-contract_finance_profiles | 14 | MOD-contracts, MOD-finance | [backend/app/modules/finance/models.py:66](../../../../backend/app/modules/finance/models.py#L66) |
| DB-contract_invoices | 18 | MOD-dashboards, MOD-finance | [backend/app/modules/finance/models.py:99](../../../../backend/app/modules/finance/models.py#L99) |
| DB-contract_receipt_allocations | 9 | MOD-finance | [backend/app/modules/finance/models.py:140](../../../../backend/app/modules/finance/models.py#L140) |
| DB-contract_receipts | 13 | MOD-finance | [backend/app/modules/finance/models.py:122](../../../../backend/app/modules/finance/models.py#L122) |
| DB-finance_adjustment_reasons | 7 | MOD-finance | [backend/app/modules/finance/models.py:154](../../../../backend/app/modules/finance/models.py#L154) |
| DB-ticket_commercial_decisions | 11 | MOD-finance | [backend/app/modules/finance/models.py:23](../../../../backend/app/modules/finance/models.py#L23) |
| DB-ticket_finance_ledger_entries | 15 | MOD-finance | [backend/app/modules/finance/models.py:42](../../../../backend/app/modules/finance/models.py#L42) |
