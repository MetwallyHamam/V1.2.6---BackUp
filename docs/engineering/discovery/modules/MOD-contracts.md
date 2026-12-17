# Contracts

**MOD-contracts** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/business-calendars · **list_calendars** · API-160fea66cbee · [backend/app/modules/contracts/routes.py:4365](../../../../backend/app/modules/contracts/routes.py#L4365)
- GET /api/v1/business-calendars/{calendar_id}/schedule · **get_calendar_schedule** · API-623865c34d68 · [backend/app/modules/contracts/routes.py:4373](../../../../backend/app/modules/contracts/routes.py#L4373)
- PUT /api/v1/business-calendars/{calendar_id}/schedule · **update_calendar_schedule** · API-c0061aa122cd · [backend/app/modules/contracts/routes.py:4398](../../../../backend/app/modules/contracts/routes.py#L4398)
- POST /api/v1/clients/onboard · **onboard_client** · API-736baa2b47e8 · [backend/app/modules/contracts/routes.py:2484](../../../../backend/app/modules/contracts/routes.py#L2484)
- POST /api/v1/clients/{client_id}/contracts/from-template · **create_client_contract_from_template** · API-c5ca61787391 · [backend/app/modules/contracts/routes.py:2588](../../../../backend/app/modules/contracts/routes.py#L2588)
- GET /api/v1/contract-template-types · **list_contract_template_types** · API-6dd7ef8f748f · [backend/app/modules/contracts/routes.py:628](../../../../backend/app/modules/contracts/routes.py#L628)
- POST /api/v1/contract-template-types · **create_contract_template_type** · API-1231d409aa7d · [backend/app/modules/contracts/routes.py:640](../../../../backend/app/modules/contracts/routes.py#L640)
- DELETE /api/v1/contract-template-types/{type_id} · **delete_contract_template_type** · API-f66e3be14dc9 · [backend/app/modules/contracts/routes.py:694](../../../../backend/app/modules/contracts/routes.py#L694)
- PATCH /api/v1/contract-template-types/{type_id} · **update_contract_template_type** · API-e5025ccc65d0 · [backend/app/modules/contracts/routes.py:666](../../../../backend/app/modules/contracts/routes.py#L666)
- GET /api/v1/contract-templates · **list_contract_templates** · API-73c36db77947 · [backend/app/modules/contracts/routes.py:721](../../../../backend/app/modules/contracts/routes.py#L721)
- POST /api/v1/contract-templates · **create_contract_template** · API-1e85624a0d2b · [backend/app/modules/contracts/routes.py:745](../../../../backend/app/modules/contracts/routes.py#L745)
- GET /api/v1/contract-templates/project-managers · **contract_template_project_managers** · API-fd58226e03ad · [backend/app/modules/contracts/routes.py:735](../../../../backend/app/modules/contracts/routes.py#L735)
- PATCH /api/v1/contract-templates/{template_id} · **update_contract_template** · API-b8aacef874d4 · [backend/app/modules/contracts/routes.py:790](../../../../backend/app/modules/contracts/routes.py#L790)
- POST /api/v1/contract-templates/{template_id}/clone · **clone_contract_template** · API-54f901d570ad · [backend/app/modules/contracts/routes.py:834](../../../../backend/app/modules/contracts/routes.py#L834)
- POST /api/v1/contract-templates/{template_id}/make-default · **make_default_contract_template** · API-02d37cf2fdad · [backend/app/modules/contracts/routes.py:911](../../../../backend/app/modules/contracts/routes.py#L911)
- POST /api/v1/contract-templates/{template_id}/preview · **preview_contract_template** · API-fd1e99ae3de2 · [backend/app/modules/contracts/routes.py:936](../../../../backend/app/modules/contracts/routes.py#L936)
- GET /api/v1/contract-types · **list_contract_types** · API-0a423bee531e · [backend/app/modules/contracts/routes.py:950](../../../../backend/app/modules/contracts/routes.py#L950)
- POST /api/v1/contract-types · **create_contract_type** · API-e5d0be54037b · [backend/app/modules/contracts/routes.py:1010](../../../../backend/app/modules/contracts/routes.py#L1010)
- PUT /api/v1/contract-types/{type_id} · **update_contract_type** · API-001e5c8ec2a3 · [backend/app/modules/contracts/routes.py:1043](../../../../backend/app/modules/contracts/routes.py#L1043)
- GET /api/v1/contract-types/{type_id}/clients · **list_contract_type_clients** · API-059b14f5c21a · [backend/app/modules/contracts/routes.py:975](../../../../backend/app/modules/contracts/routes.py#L975)
- GET /api/v1/contract-types/{type_id}/defaults-preview · **preview_contract_type_defaults** · API-5b16d98d0463 · [backend/app/modules/contracts/routes.py:1093](../../../../backend/app/modules/contracts/routes.py#L1093)
- GET /api/v1/contracts · **list_contracts** · API-38b329d880a0 · [backend/app/modules/contracts/routes.py:2138](../../../../backend/app/modules/contracts/routes.py#L2138)
- POST /api/v1/contracts · **create_contract** · API-8967bb0f0d70 · [backend/app/modules/contracts/routes.py:2278](../../../../backend/app/modules/contracts/routes.py#L2278)
- GET /api/v1/contracts/client-coverage · **client_contract_coverage** · API-4087b5e3a2a4 · [backend/app/modules/contracts/routes.py:1735](../../../../backend/app/modules/contracts/routes.py#L1735)
- GET /api/v1/contracts/delivery-coverage-requests · **list_contract_delivery_coverage_requests** · API-3c3c5c0dd0df · [backend/app/modules/contracts/routes.py:1920](../../../../backend/app/modules/contracts/routes.py#L1920)
- POST /api/v1/contracts/delivery-coverage-requests/{request_id}/decision · **review_delivery_coverage_request** · API-f7fa7c1b23a6 · [backend/app/modules/contracts/routes.py:2015](../../../../backend/app/modules/contracts/routes.py#L2015)
- GET /api/v1/contracts/delivery-coverage-requests/{request_id}/overlap · **preview_delivery_coverage_overlap** · API-12f1bd2b57d9 · [backend/app/modules/contracts/routes.py:1988](../../../../backend/app/modules/contracts/routes.py#L1988)
- GET /api/v1/contracts/lifecycle/board · **contract_lifecycle_board** · API-3e8a027f5539 · [backend/app/modules/contracts/routes.py:3934](../../../../backend/app/modules/contracts/routes.py#L3934)
- GET /api/v1/contracts/notification-deliveries · **contract_notification_deliveries** · API-358a1b278fb6 · [backend/app/modules/contracts/routes.py:375](../../../../backend/app/modules/contracts/routes.py#L375)
- GET /api/v1/contracts/notification-recipient-options · **contract_notification_recipient_options** · API-533f016f23f7 · [backend/app/modules/contracts/routes.py:356](../../../../backend/app/modules/contracts/routes.py#L356)
- GET /api/v1/contracts/notification-settings · **get_contract_notification_settings** · API-badf52bc89e9 · [backend/app/modules/contracts/routes.py:288](../../../../backend/app/modules/contracts/routes.py#L288)
- PUT /api/v1/contracts/notification-settings · **update_contract_notification_settings** · API-312ae4df9b51 · [backend/app/modules/contracts/routes.py:296](../../../../backend/app/modules/contracts/routes.py#L296)
- GET /api/v1/contracts/options/approval-groups · **contract_approval_group_options** · API-7e019b475d1e · [backend/app/modules/contracts/routes.py:427](../../../../backend/app/modules/contracts/routes.py#L427)
- POST /api/v1/contracts/renewals/notify · **notify_upcoming_contract_renewals** · API-b1ea29b1dffa · [backend/app/modules/contracts/routes.py:2228](../../../../backend/app/modules/contracts/routes.py#L2228)
- GET /api/v1/contracts/renewals/upcoming · **upcoming_contract_renewals** · API-8887ed947273 · [backend/app/modules/contracts/routes.py:2203](../../../../backend/app/modules/contracts/routes.py#L2203)
- GET /api/v1/contracts/unassigned-delivery-scopes · **list_unassigned_delivery_scopes** · API-394edc43a927 · [backend/app/modules/contracts/routes.py:1876](../../../../backend/app/modules/contracts/routes.py#L1876)
- DELETE /api/v1/contracts/{contract_id} · **delete_contract** · API-e1f057c0e446 · [backend/app/modules/contracts/routes.py:3085](../../../../backend/app/modules/contracts/routes.py#L3085)
- GET /api/v1/contracts/{contract_id} · **get_contract** · API-d6871d2a8d34 · [backend/app/modules/contracts/routes.py:2845](../../../../backend/app/modules/contracts/routes.py#L2845)
- PATCH /api/v1/contracts/{contract_id} · **update_contract** · API-4424ff31430c · [backend/app/modules/contracts/routes.py:3014](../../../../backend/app/modules/contracts/routes.py#L3014)
- POST /api/v1/contracts/{contract_id}/apply-template · **apply_template_to_contract** · API-0fc41b101cc8 · [backend/app/modules/contracts/routes.py:2716](../../../../backend/app/modules/contracts/routes.py#L2716)
- POST /api/v1/contracts/{contract_id}/assignments/bulk · **save_bulk_contract_assignments** · API-eb3cd5967812 · [backend/app/modules/contracts/routes.py:3344](../../../../backend/app/modules/contracts/routes.py#L3344)
- GET /api/v1/contracts/{contract_id}/branches · **contract_branches** · API-70c847e3e0fe · [backend/app/modules/contracts/routes.py:461](../../../../backend/app/modules/contracts/routes.py#L461)
- POST /api/v1/contracts/{contract_id}/client-selection/apply · **apply_contract_client_selection** · API-6cdb808922ba · [backend/app/modules/contracts/routes.py:2975](../../../../backend/app/modules/contracts/routes.py#L2975)
- POST /api/v1/contracts/{contract_id}/client-selection/preview · **preview_contract_client_selection** · API-dee442b350e8 · [backend/app/modules/contracts/routes.py:2941](../../../../backend/app/modules/contracts/routes.py#L2941)
- GET /api/v1/contracts/{contract_id}/clients · **list_contract_clients** · API-ca5f1038ce00 · [backend/app/modules/contracts/routes.py:2901](../../../../backend/app/modules/contracts/routes.py#L2901)
- GET /api/v1/contracts/{contract_id}/clients/page · **page_contract_clients** · API-f8474eb8d6c2 · [backend/app/modules/contracts/routes.py:2860](../../../../backend/app/modules/contracts/routes.py#L2860)
- GET /api/v1/contracts/{contract_id}/contacts · **contract_contacts** · API-a0cd5acfd701 · [backend/app/modules/contracts/routes.py:445](../../../../backend/app/modules/contracts/routes.py#L445)
- GET /api/v1/contracts/{contract_id}/coverage · **list_contract_coverage** · API-fa5d368b6890 · [backend/app/modules/contracts/routes.py:3138](../../../../backend/app/modules/contracts/routes.py#L3138)
- POST /api/v1/contracts/{contract_id}/coverage · **add_contract_coverage** · API-f6ced67cbd6e · [backend/app/modules/contracts/routes.py:3170](../../../../backend/app/modules/contracts/routes.py#L3170)
- POST /api/v1/contracts/{contract_id}/coverage/retire-batch · **retire_contract_coverage_batch** · API-c467dcd3755e · [backend/app/modules/contracts/routes.py:3546](../../../../backend/app/modules/contracts/routes.py#L3546)
- DELETE /api/v1/contracts/{contract_id}/coverage/{coverage_id} · **delete_contract_coverage** · API-9a01bd1f1f58 · [backend/app/modules/contracts/routes.py:3528](../../../../backend/app/modules/contracts/routes.py#L3528)
- POST /api/v1/contracts/{contract_id}/coverage/{coverage_id}/amend · **amend_contract_coverage** · API-cac19544db6d · [backend/app/modules/contracts/routes.py:3269](../../../../backend/app/modules/contracts/routes.py#L3269)
- GET /api/v1/contracts/{contract_id}/coverage/{coverage_id}/history · **coverage_history** · API-b33269dd7240 · [backend/app/modules/contracts/routes.py:3245](../../../../backend/app/modules/contracts/routes.py#L3245)
- GET /api/v1/contracts/{contract_id}/documents · **list_contract_documents** · API-c107decbf158 · [backend/app/modules/contracts/routes.py:4150](../../../../backend/app/modules/contracts/routes.py#L4150)
- POST /api/v1/contracts/{contract_id}/documents · **upload_contract_document** · API-bb486348bd89 · [backend/app/modules/contracts/routes.py:4169](../../../../backend/app/modules/contracts/routes.py#L4169)
- DELETE /api/v1/contracts/{contract_id}/documents/{document_id} · **delete_contract_document** · API-d6914270da6b · [backend/app/modules/contracts/routes.py:4232](../../../../backend/app/modules/contracts/routes.py#L4232)
- GET /api/v1/contracts/{contract_id}/documents/{document_id}/download · **download_contract_document** · API-3e9a21623b29 · [backend/app/modules/contracts/routes.py:4210](../../../../backend/app/modules/contracts/routes.py#L4210)
- POST /api/v1/contracts/{contract_id}/lifecycle-transition · **transition_contract_lifecycle** · API-5d6309b4218c · [backend/app/modules/contracts/routes.py:4074](../../../../backend/app/modules/contracts/routes.py#L4074)
- GET /api/v1/contracts/{contract_id}/renewal-opportunities · **list_renewal_opportunities** · API-764a62e1a583 · [backend/app/modules/contracts/routes.py:3613](../../../../backend/app/modules/contracts/routes.py#L3613)
- POST /api/v1/contracts/{contract_id}/renewal-opportunities · **create_renewal_opportunity** · API-749737f9b4a5 · [backend/app/modules/contracts/routes.py:3635](../../../../backend/app/modules/contracts/routes.py#L3635)
- PUT /api/v1/contracts/{contract_id}/renewal-opportunities/{opportunity_id} · **update_renewal_opportunity** · API-b66e468e64d2 · [backend/app/modules/contracts/routes.py:3744](../../../../backend/app/modules/contracts/routes.py#L3744)
- POST /api/v1/contracts/{contract_id}/renewal-opportunities/{opportunity_id}/service-draft · **create_warranty_service_draft** · API-b35c24848f30 · [backend/app/modules/contracts/routes.py:3776](../../../../backend/app/modules/contracts/routes.py#L3776)
- GET /api/v1/contracts/{contract_id}/renewal-owners · **list_renewal_owners** · API-96b2c37716fb · [backend/app/modules/contracts/routes.py:3594](../../../../backend/app/modules/contracts/routes.py#L3594)
- POST /api/v1/contracts/{contract_id}/save-as-template · **save_contract_as_template** · API-3eec0cf73a9c · [backend/app/modules/contracts/routes.py:2621](../../../../backend/app/modules/contracts/routes.py#L2621)
- DELETE /api/v1/contracts/{contract_id}/sla · **unlink_contract_sla** · API-06ca1e734f54 · [backend/app/modules/contracts/routes.py:4582](../../../../backend/app/modules/contracts/routes.py#L4582)
- GET /api/v1/contracts/{contract_id}/sla · **get_contract_sla** · API-79a4da9aed4f · [backend/app/modules/contracts/routes.py:4485](../../../../backend/app/modules/contracts/routes.py#L4485)
- PUT /api/v1/contracts/{contract_id}/sla · **save_contract_sla** · API-44e4d6c4ed63 · [backend/app/modules/contracts/routes.py:4517](../../../../backend/app/modules/contracts/routes.py#L4517)
- GET /api/v1/contracts/{contract_id}/sla/coverage-preview · **preview_contract_sla_coverage** · API-31937c3bd809 · [backend/app/modules/contracts/routes.py:4441](../../../../backend/app/modules/contracts/routes.py#L4441)
- POST /api/v1/contracts/{contract_id}/sla/targets · **add_sla_target** · API-573a63e10733 · [backend/app/modules/contracts/routes.py:4610](../../../../backend/app/modules/contracts/routes.py#L4610)
- POST /api/v1/contracts/{contract_id}/sla/targets/bulk · **add_sla_targets_bulk** · API-073577babc71 · [backend/app/modules/contracts/routes.py:4694](../../../../backend/app/modules/contracts/routes.py#L4694)
- DELETE /api/v1/contracts/{contract_id}/sla/targets/{target_id} · **delete_sla_target** · API-0d5807b2830f · [backend/app/modules/contracts/routes.py:4801](../../../../backend/app/modules/contracts/routes.py#L4801)
- POST /api/v1/contracts/{contract_id}/template-preview · **preview_template_for_contract** · API-5236c8cfc5df · [backend/app/modules/contracts/routes.py:2701](../../../../backend/app/modules/contracts/routes.py#L2701)
- GET /api/v1/contracts/{contract_id}/usage · **get_contract_usage** · API-dad09b3294e3 · [backend/app/modules/contracts/routes.py:3157](../../../../backend/app/modules/contracts/routes.py#L3157)
- GET /api/v1/entitlements/candidates · **entitlement_candidates** · API-5e80660eb1e3 · [backend/app/modules/contracts/routes.py:4299](../../../../backend/app/modules/contracts/routes.py#L4299)
- GET /api/v1/entitlements/check · **check_entitlement** · API-45cdd6a06b7f · [backend/app/modules/contracts/routes.py:4262](../../../../backend/app/modules/contracts/routes.py#L4262)
- GET /api/v1/sla-policies · **list_sla_policies** · API-503533f23342 · [backend/app/modules/contracts/routes.py:1179](../../../../backend/app/modules/contracts/routes.py#L1179)
- POST /api/v1/sla-policies · **create_sla_policy** · API-0362cc3b33ae · [backend/app/modules/contracts/routes.py:1213](../../../../backend/app/modules/contracts/routes.py#L1213)
- POST /api/v1/sla-policies/presets/l1-l4 · **create_l1_l4_sla_preset** · API-af103b62f19d · [backend/app/modules/contracts/routes.py:1264](../../../../backend/app/modules/contracts/routes.py#L1264)
- DELETE /api/v1/sla-policies/{policy_id} · **delete_sla_policy** · API-417b4a9cfa65 · [backend/app/modules/contracts/routes.py:1378](../../../../backend/app/modules/contracts/routes.py#L1378)
- PUT /api/v1/sla-policies/{policy_id} · **update_sla_policy** · API-dafee389a1f7 · [backend/app/modules/contracts/routes.py:1324](../../../../backend/app/modules/contracts/routes.py#L1324)
- POST /api/v1/sla-policies/{policy_id}/publish · **publish_sla_policy** · API-9f7f3c98b465 · [backend/app/modules/contracts/routes.py:1508](../../../../backend/app/modules/contracts/routes.py#L1508)
- POST /api/v1/sla-policies/{policy_id}/targets · **save_policy_target** · API-5b8fb49c1f9e · [backend/app/modules/contracts/routes.py:1412](../../../../backend/app/modules/contracts/routes.py#L1412)
- DELETE /api/v1/sla-policies/{policy_id}/targets/{target_id} · **delete_policy_target** · API-fdc8fc741199 · [backend/app/modules/contracts/routes.py:1453](../../../../backend/app/modules/contracts/routes.py#L1453)
- GET /api/v1/sla-policies/{policy_id}/usage · **sla_policy_usage** · API-01ddbc639f79 · [backend/app/modules/contracts/routes.py:1191](../../../../backend/app/modules/contracts/routes.py#L1191)
- GET /api/v1/sla-policies/{policy_id}/versions · **list_sla_policy_versions** · API-5b78dd13ba56 · [backend/app/modules/contracts/routes.py:1491](../../../../backend/app/modules/contracts/routes.py#L1491)
- GET /api/v1/sla/shadow-comparisons · **list_sla_shadow_comparisons** · API-24779c265e5b · [backend/app/modules/contracts/routes.py:4916](../../../../backend/app/modules/contracts/routes.py#L4916)
- GET /api/v1/tickets/{ticket_id}/sla · **ticket_sla** · API-d738d8cffc18 · [backend/app/modules/contracts/routes.py:4874](../../../../backend/app/modules/contracts/routes.py#L4874)
- GET /api/v1/tickets/{ticket_id}/sla/shadow-comparison · **ticket_sla_shadow_comparison** · API-d324578a17fc · [backend/app/modules/contracts/routes.py:4899](../../../../backend/app/modules/contracts/routes.py#L4899)

## Data ownership and dependencies

- Tables: DB-business_calendars, DB-business_calendar_days, DB-holidays, DB-contract_types, DB-contracts, DB-contract_expiration_notification_deliveries, DB-contract_templates, DB-contract_template_types, DB-contract_template_coverages, DB-contract_client_links, DB-contract_coverages, DB-contract_coverage_clients, DB-contract_coverage_revisions, DB-contract_renewal_opportunities, DB-contract_renewal_lines, DB-contract_renewal_tasks, DB-contract_documents, DB-sla_policies, DB-sla_targets, DB-sla_policy_versions, DB-sla_target_versions, DB-ticket_sla_clocks, DB-sla_shadow_comparisons, DB-ticket_sla_intervals
- Imports from: MOD-clients, MOD-configuration, MOD-entitlements, MOD-iam, MOD-notifications, MOD-projects, MOD-tickets, MOD-visits
- Imported by: MOD-client_portal, MOD-clients, MOD-configuration, MOD-dashboards, MOD-escalations, MOD-finance, MOD-home, MOD-iam, MOD-imports, MOD-integrations, MOD-internal_operations, MOD-kpis, MOD-notifications, MOD-platform, MOD-project_handovers, MOD-projects, MOD-reports, MOD-sla, MOD-ticket_flags, MOD-tickets, MOD-uat, MOD-visits

## Source index

- [backend/app/modules/contracts/__init__.py](../../../../backend/app/modules/contracts/__init__.py)
- [backend/app/modules/contracts/access.py](../../../../backend/app/modules/contracts/access.py)
- [backend/app/modules/contracts/attachments.py](../../../../backend/app/modules/contracts/attachments.py)
- [backend/app/modules/contracts/dates.py](../../../../backend/app/modules/contracts/dates.py)
- [backend/app/modules/contracts/lifecycle.py](../../../../backend/app/modules/contracts/lifecycle.py)
- [backend/app/modules/contracts/models.py](../../../../backend/app/modules/contracts/models.py)
- [backend/app/modules/contracts/renewals.py](../../../../backend/app/modules/contracts/renewals.py)
- [backend/app/modules/contracts/routes.py](../../../../backend/app/modules/contracts/routes.py)
- [backend/app/modules/contracts/schemas.py](../../../../backend/app/modules/contracts/schemas.py)
- [backend/app/modules/contracts/service.py](../../../../backend/app/modules/contracts/service.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 88. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: client.manage, client.view, contract.delete, contract.manage, contract.notification_rules.manage, contract.template.apply, contract.template.manage, contract.template.view, contract.view, ticket.create
- Browser consumers linked by request template: [frontend/src/components/ProjectCreationWizard.tsx](../../../../frontend/src/components/ProjectCreationWizard.tsx), [frontend/src/pages/ClientsPage.tsx](../../../../frontend/src/pages/ClientsPage.tsx), [frontend/src/pages/ContractAssignmentWizard.tsx](../../../../frontend/src/pages/ContractAssignmentWizard.tsx), [frontend/src/pages/ContractClientBulkSelector.tsx](../../../../frontend/src/pages/ContractClientBulkSelector.tsx), [frontend/src/pages/ContractCoverageRequestsPage.tsx](../../../../frontend/src/pages/ContractCoverageRequestsPage.tsx), [frontend/src/pages/ContractCustomersCompact.tsx](../../../../frontend/src/pages/ContractCustomersCompact.tsx), [frontend/src/pages/ContractGovernanceCard.tsx](../../../../frontend/src/pages/ContractGovernanceCard.tsx), [frontend/src/pages/ContractLifecycleBoard.tsx](../../../../frontend/src/pages/ContractLifecycleBoard.tsx), [frontend/src/pages/ContractNotificationSettings.tsx](../../../../frontend/src/pages/ContractNotificationSettings.tsx), [frontend/src/pages/ContractRenewalsPanel.tsx](../../../../frontend/src/pages/ContractRenewalsPanel.tsx), [frontend/src/pages/ContractTemplatesPage.tsx](../../../../frontend/src/pages/ContractTemplatesPage.tsx), [frontend/src/pages/ContractTypesPanel.tsx](../../../../frontend/src/pages/ContractTypesPanel.tsx), [frontend/src/pages/ContractVisitsPanel.tsx](../../../../frontend/src/pages/ContractVisitsPanel.tsx), [frontend/src/pages/ContractsPage.tsx](../../../../frontend/src/pages/ContractsPage.tsx), [frontend/src/pages/CreateTicketPage.tsx](../../../../frontend/src/pages/CreateTicketPage.tsx), [frontend/src/pages/CrmCatalogsPage.tsx](../../../../frontend/src/pages/CrmCatalogsPage.tsx), [frontend/src/pages/FeaturePolicyControl.tsx](../../../../frontend/src/pages/FeaturePolicyControl.tsx), [frontend/src/pages/PaymentsPage.tsx](../../../../frontend/src/pages/PaymentsPage.tsx), [frontend/src/pages/PortalCreateTicketPage.tsx](../../../../frontend/src/pages/PortalCreateTicketPage.tsx), [frontend/src/pages/PortalTicketDetailPage.tsx](../../../../frontend/src/pages/PortalTicketDetailPage.tsx), [frontend/src/pages/ProductScopedSlaEditor.tsx](../../../../frontend/src/pages/ProductScopedSlaEditor.tsx), [frontend/src/pages/ProjectWorkspacePage.tsx](../../../../frontend/src/pages/ProjectWorkspacePage.tsx), [frontend/src/pages/SlaTemplatesPage.tsx](../../../../frontend/src/pages/SlaTemplatesPage.tsx), [frontend/src/pages/TicketDetailPage.tsx](../../../../frontend/src/pages/TicketDetailPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_contract_entitlements.py](../../../../backend/app/tests/test_contract_entitlements.py), [backend/app/tests/test_contract_finance.py](../../../../backend/app/tests/test_contract_finance.py), [backend/app/tests/test_contract_lifecycle_board.py](../../../../backend/app/tests/test_contract_lifecycle_board.py), [backend/app/tests/test_contract_multi_client_updates.py](../../../../backend/app/tests/test_contract_multi_client_updates.py), [backend/app/tests/test_contract_renewal_hardening.py](../../../../backend/app/tests/test_contract_renewal_hardening.py), [backend/app/tests/test_contract_template_sqlserver_indexes.py](../../../../backend/app/tests/test_contract_template_sqlserver_indexes.py), [backend/app/tests/test_contract_templates_onboarding.py](../../../../backend/app/tests/test_contract_templates_onboarding.py), [backend/app/tests/test_contract_types.py](../../../../backend/app/tests/test_contract_types.py), [frontend/src/test/ContractClientBulkSelector.test.tsx](../../../../frontend/src/test/ContractClientBulkSelector.test.tsx), [frontend/src/test/ContractClientCoveragePage.test.tsx](../../../../frontend/src/test/ContractClientCoveragePage.test.tsx), [frontend/src/test/ContractCoverageRequestsPage.test.tsx](../../../../frontend/src/test/ContractCoverageRequestsPage.test.tsx), [frontend/src/test/ContractNotificationSettings.test.tsx](../../../../frontend/src/test/ContractNotificationSettings.test.tsx), [frontend/src/test/ContractRenewalsPanel.test.tsx](../../../../frontend/src/test/ContractRenewalsPanel.test.tsx), [frontend/src/test/ContractWorkspaceNavigation.test.ts](../../../../frontend/src/test/ContractWorkspaceNavigation.test.ts)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-business_calendar_days | 6 | MOD-client_portal, MOD-contracts, MOD-dashboards, MOD-escalations, MOD-iam, MOD-reports, MOD-sla | [backend/app/modules/contracts/models.py:34](../../../../backend/app/modules/contracts/models.py#L34) |
| DB-business_calendars | 5 | MOD-client_portal, MOD-contracts, MOD-dashboards, MOD-escalations, MOD-iam, MOD-imports, MOD-sla | [backend/app/modules/contracts/models.py:25](../../../../backend/app/modules/contracts/models.py#L25) |
| DB-contract_client_links | 3 | MOD-client_portal, MOD-clients, MOD-contracts, MOD-finance, MOD-internal_operations, MOD-reports, MOD-tickets | [backend/app/modules/contracts/models.py:245](../../../../backend/app/modules/contracts/models.py#L245) |
| DB-contract_coverage_clients | 3 | MOD-client_portal, MOD-contracts, MOD-imports, MOD-tickets | [backend/app/modules/contracts/models.py:296](../../../../backend/app/modules/contracts/models.py#L296) |
| DB-contract_coverage_revisions | 11 | MOD-contracts, MOD-imports | [backend/app/modules/contracts/models.py:310](../../../../backend/app/modules/contracts/models.py#L310) |
| DB-contract_coverages | 16 | MOD-client_portal, MOD-contracts, MOD-imports, MOD-tickets | [backend/app/modules/contracts/models.py:253](../../../../backend/app/modules/contracts/models.py#L253) |
| DB-contract_documents | 8 | MOD-contracts | [backend/app/modules/contracts/models.py:376](../../../../backend/app/modules/contracts/models.py#L376) |
| DB-contract_expiration_notification_deliveries | 19 | MOD-contracts, MOD-notifications | [backend/app/modules/contracts/models.py:136](../../../../backend/app/modules/contracts/models.py#L136) |
| DB-contract_renewal_lines | 6 | MOD-contracts | [backend/app/modules/contracts/models.py:351](../../../../backend/app/modules/contracts/models.py#L351) |
| DB-contract_renewal_opportunities | 14 | MOD-contracts, MOD-projects | [backend/app/modules/contracts/models.py:329](../../../../backend/app/modules/contracts/models.py#L329) |
| DB-contract_renewal_tasks | 9 | MOD-contracts | [backend/app/modules/contracts/models.py:362](../../../../backend/app/modules/contracts/models.py#L362) |
| DB-contract_template_coverages | 9 | MOD-contracts | [backend/app/modules/contracts/models.py:232](../../../../backend/app/modules/contracts/models.py#L232) |
| DB-contract_template_types | 8 | MOD-contracts, MOD-iam | [backend/app/modules/contracts/models.py:220](../../../../backend/app/modules/contracts/models.py#L220) |
| DB-contract_templates | 33 | MOD-contracts, MOD-project_handovers | [backend/app/modules/contracts/models.py:179](../../../../backend/app/modules/contracts/models.py#L179) |
| DB-contract_types | 13 | MOD-contracts, MOD-iam, MOD-project_handovers, MOD-projects, MOD-reports | [backend/app/modules/contracts/models.py:54](../../../../backend/app/modules/contracts/models.py#L54) |
| DB-contracts | 35 | MOD-client_portal, MOD-clients, MOD-configuration, MOD-contracts, MOD-dashboards, MOD-finance, MOD-imports, MOD-internal_operations, MOD-project_handovers, MOD-projects, MOD-reports, MOD-sla, MOD-tickets, MOD-uat, MOD-visits | [backend/app/modules/contracts/models.py:72](../../../../backend/app/modules/contracts/models.py#L72) |
| DB-holidays | 4 | MOD-contracts, MOD-dashboards, MOD-escalations, MOD-sla | [backend/app/modules/contracts/models.py:45](../../../../backend/app/modules/contracts/models.py#L45) |
| DB-sla_policies | 9 | MOD-client_portal, MOD-contracts, MOD-dashboards, MOD-escalations, MOD-iam, MOD-imports, MOD-projects, MOD-sla, MOD-ticket_flags, MOD-tickets | [backend/app/modules/contracts/models.py:390](../../../../backend/app/modules/contracts/models.py#L390) |
| DB-sla_policy_versions | 13 | MOD-contracts, MOD-iam, MOD-tickets | [backend/app/modules/contracts/models.py:422](../../../../backend/app/modules/contracts/models.py#L422) |
| DB-sla_shadow_comparisons | 13 | MOD-contracts, MOD-tickets | [backend/app/modules/contracts/models.py:508](../../../../backend/app/modules/contracts/models.py#L508) |
| DB-sla_target_versions | 14 | MOD-contracts, MOD-iam, MOD-tickets | [backend/app/modules/contracts/models.py:440](../../../../backend/app/modules/contracts/models.py#L440) |
| DB-sla_targets | 14 | MOD-client_portal, MOD-contracts, MOD-iam, MOD-imports, MOD-sla, MOD-tickets | [backend/app/modules/contracts/models.py:403](../../../../backend/app/modules/contracts/models.py#L403) |
| DB-ticket_sla_clocks | 31 | MOD-client_portal, MOD-contracts, MOD-dashboards, MOD-escalations, MOD-home, MOD-integrations, MOD-kpis, MOD-sla, MOD-ticket_flags, MOD-tickets | [backend/app/modules/contracts/models.py:472](../../../../backend/app/modules/contracts/models.py#L472) |
| DB-ticket_sla_intervals | 8 | MOD-escalations, MOD-integrations, MOD-sla, MOD-ticket_flags, MOD-tickets | [backend/app/modules/contracts/models.py:526](../../../../backend/app/modules/contracts/models.py#L526) |
