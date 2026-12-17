# Projects

**MOD-projects** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- POST /api/v1/collaboration-requests/{request_id}/respond · **respond_request** · API-9cff5e9426e2 · [backend/app/modules/projects/collaboration_routes.py:209](../../../../backend/app/modules/projects/collaboration_routes.py#L209)
- PATCH /api/v1/handover-items/{item_id} · **update_item** · API-946c691dcbb9 · [backend/app/modules/projects/handover_routes.py:348](../../../../backend/app/modules/projects/handover_routes.py#L348)
- POST /api/v1/handover/residual-items/{item_id}/close · **close_residual_item** · API-1e79eaffc5a9 · [backend/app/modules/projects/handover_routes.py:550](../../../../backend/app/modules/projects/handover_routes.py#L550)
- GET /api/v1/project-analytics/executive/portfolio · **get_executive_portfolio** · API-5e395eec76b3 · [backend/app/modules/projects/analytics_routes.py:100](../../../../backend/app/modules/projects/analytics_routes.py#L100)
- GET /api/v1/project-analytics/kpi-dictionary · **list_kpi_dictionary** · API-fc238b04b35f · [backend/app/modules/projects/analytics_routes.py:213](../../../../backend/app/modules/projects/analytics_routes.py#L213)
- GET /api/v1/project-analytics/kpi-dictionary/{code} · **get_kpi_definition** · API-f445f810e404 · [backend/app/modules/projects/analytics_routes.py:228](../../../../backend/app/modules/projects/analytics_routes.py#L228)
- GET /api/v1/project-analytics/options/{domain} · **get_analytics_options** · API-46faa274a205 · [backend/app/modules/projects/analytics_routes.py:62](../../../../backend/app/modules/projects/analytics_routes.py#L62)
- GET /api/v1/project-analytics/project-effort · **get_project_effort** · API-dbb104b87062 · [backend/app/modules/projects/analytics_routes.py:162](../../../../backend/app/modules/projects/analytics_routes.py#L162)
- GET /api/v1/project-analytics/projections/kpi/{code}/drilldown · **get_projection_drilldown** · API-4701c67f5525 · [backend/app/modules/projects/analytics_routes.py:180](../../../../backend/app/modules/projects/analytics_routes.py#L180)
- GET /api/v1/project-analytics/projections/{domain} · **get_projection** · API-561101b1fa2e · [backend/app/modules/projects/analytics_routes.py:129](../../../../backend/app/modules/projects/analytics_routes.py#L129)
- GET /api/v1/project-analytics/scope-policy · **get_scope_policy** · API-4ec026855512 · [backend/app/modules/projects/analytics_routes.py:242](../../../../backend/app/modules/projects/analytics_routes.py#L242)
- GET /api/v1/project-analytics/support-readiness/queue · **get_support_readiness_queue** · API-4374010b3b8f · [backend/app/modules/projects/analytics_routes.py:71](../../../../backend/app/modules/projects/analytics_routes.py#L71)
- GET /api/v1/project-handover-inbox · **handover_inbox** · API-cba66e846a0a · [backend/app/modules/projects/handover_routes.py:215](../../../../backend/app/modules/projects/handover_routes.py#L215)
- POST /api/v1/project-task-blockers/{blocker_id}/resolve · **resolve_blocker** · API-3365becdf1e5 · [backend/app/modules/projects/execution_routes.py:877](../../../../backend/app/modules/projects/execution_routes.py#L877)
- GET /api/v1/project-tasks/capacity-plan · **capacity_plan** · API-8f4a01066c02 · [backend/app/modules/projects/execution_routes.py:354](../../../../backend/app/modules/projects/execution_routes.py#L354)
- GET /api/v1/project-tasks/delivery-attention · **delivery_attention** · API-e22710658aa3 · [backend/app/modules/projects/execution_routes.py:620](../../../../backend/app/modules/projects/execution_routes.py#L620)
- GET /api/v1/project-tasks/my-work · **my_work** · API-6487feb86672 · [backend/app/modules/projects/execution_routes.py:291](../../../../backend/app/modules/projects/execution_routes.py#L291)
- GET /api/v1/project-tasks/team-delivery · **team_delivery** · API-878aff238188 · [backend/app/modules/projects/execution_routes.py:309](../../../../backend/app/modules/projects/execution_routes.py#L309)
- POST /api/v1/project-tasks/{task_id}/actions/{action} · **task_action** · API-c19459422233 · [backend/app/modules/projects/execution_routes.py:696](../../../../backend/app/modules/projects/execution_routes.py#L696)
- POST /api/v1/project-tasks/{task_id}/approve-unplanned · **approve_unplanned** · API-714e14ae0b97 · [backend/app/modules/projects/execution_routes.py:664](../../../../backend/app/modules/projects/execution_routes.py#L664)
- POST /api/v1/project-tasks/{task_id}/blockers · **add_blocker** · API-5de96d507600 · [backend/app/modules/projects/execution_routes.py:858](../../../../backend/app/modules/projects/execution_routes.py#L858)
- POST /api/v1/project-tasks/{task_id}/evidence · **add_evidence** · API-672d1a556cfe · [backend/app/modules/projects/execution_routes.py:908](../../../../backend/app/modules/projects/execution_routes.py#L908)
- PUT /api/v1/project-tasks/{task_id}/owner · **change_task_owner** · API-a13da281d4b6 · [backend/app/modules/projects/execution_routes.py:471](../../../../backend/app/modules/projects/execution_routes.py#L471)
- POST /api/v1/project-tasks/{task_id}/reviews · **review_task** · API-465c30ceb8f5 · [backend/app/modules/projects/execution_routes.py:933](../../../../backend/app/modules/projects/execution_routes.py#L933)
- POST /api/v1/project-tasks/{task_id}/timer/start · **start_timer** · API-ed1e4351d93f · [backend/app/modules/projects/execution_routes.py:791](../../../../backend/app/modules/projects/execution_routes.py#L791)
- POST /api/v1/project-tasks/{task_id}/timer/stop · **stop_timer** · API-0be2383475dc · [backend/app/modules/projects/execution_routes.py:825](../../../../backend/app/modules/projects/execution_routes.py#L825)
- POST /api/v1/project-tasks/{task_id}/work-logs · **add_work_log** · API-5fd4b7e07144 · [backend/app/modules/projects/execution_routes.py:760](../../../../backend/app/modules/projects/execution_routes.py#L760)
- GET /api/v1/project-templates · **list_templates** · API-737f0b5f59b4 · [backend/app/modules/projects/template_routes.py:88](../../../../backend/app/modules/projects/template_routes.py#L88)
- POST /api/v1/project-templates · **create_template** · API-2db3de03a86e · [backend/app/modules/projects/template_routes.py:97](../../../../backend/app/modules/projects/template_routes.py#L97)
- GET /api/v1/project-templates/{template_id}/versions · **list_versions** · API-10252f91d7cf · [backend/app/modules/projects/template_routes.py:107](../../../../backend/app/modules/projects/template_routes.py#L107)
- POST /api/v1/project-templates/{template_id}/versions · **create_version** · API-d51898aeed85 · [backend/app/modules/projects/template_routes.py:119](../../../../backend/app/modules/projects/template_routes.py#L119)
- GET /api/v1/projects · **list_projects** · API-59e976d6ed5f · [backend/app/modules/projects/routes.py:251](../../../../backend/app/modules/projects/routes.py#L251)
- POST /api/v1/projects · **create_project** · API-a15c2e96d92e · [backend/app/modules/projects/routes.py:309](../../../../backend/app/modules/projects/routes.py#L309)
- GET /api/v1/projects/assignment-requests/inbox · **assignment_request_inbox** · API-3c8083d5fd38 · [backend/app/modules/projects/routes.py:2318](../../../../backend/app/modules/projects/routes.py#L2318)
- POST /api/v1/projects/assignment-requests/{request_id}/respond · **respond_assignment** · API-54234e1bf8d2 · [backend/app/modules/projects/routes.py:2362](../../../../backend/app/modules/projects/routes.py#L2362)
- GET /api/v1/projects/my-work/delivery-exceptions · **my_delivery_exceptions** · API-489812b7048d · [backend/app/modules/projects/routes.py:1735](../../../../backend/app/modules/projects/routes.py#L1735)
- GET /api/v1/projects/my-work/pending-schedule-decisions · **my_pending_schedule_decisions** · API-73e325d188eb · [backend/app/modules/projects/routes.py:1769](../../../../backend/app/modules/projects/routes.py#L1769)
- GET /api/v1/projects/options · **project_options** · API-0f59b17683c8 · [backend/app/modules/projects/routes.py:813](../../../../backend/app/modules/projects/routes.py#L813)
- GET /api/v1/projects/portfolio-products · **portfolio_products** · API-0ccbb25ca486 · [backend/app/modules/projects/routes.py:786](../../../../backend/app/modules/projects/routes.py#L786)
- GET /api/v1/projects/portfolio-summary · **portfolio_summary** · API-a8bd9936cabc · [backend/app/modules/projects/routes.py:271](../../../../backend/app/modules/projects/routes.py#L271)
- POST /api/v1/projects/wizard · **create_project_from_wizard** · API-aa78a3c082a9 · [backend/app/modules/projects/routes.py:436](../../../../backend/app/modules/projects/routes.py#L436)
- DELETE /api/v1/projects/wizard-draft · **delete_wizard_draft** · API-49ee9a2370be · [backend/app/modules/projects/routes.py:159](../../../../backend/app/modules/projects/routes.py#L159)
- GET /api/v1/projects/wizard-draft · **get_wizard_draft** · API-531988673c67 · [backend/app/modules/projects/routes.py:124](../../../../backend/app/modules/projects/routes.py#L124)
- PUT /api/v1/projects/wizard-draft · **save_wizard_draft** · API-71f24a8bdc2f · [backend/app/modules/projects/routes.py:133](../../../../backend/app/modules/projects/routes.py#L133)
- GET /api/v1/projects/wizard/contract-options · **wizard_contract_options** · API-b7fb8ce4ebeb · [backend/app/modules/projects/routes.py:377](../../../../backend/app/modules/projects/routes.py#L377)
- POST /api/v1/projects/wizard/coverage · **wizard_coverage** · API-baadc1213d9e · [backend/app/modules/projects/routes.py:352](../../../../backend/app/modules/projects/routes.py#L352)
- GET /api/v1/projects/{project_id} · **get_project** · API-c7a0e4a52e70 · [backend/app/modules/projects/routes.py:886](../../../../backend/app/modules/projects/routes.py#L886)
- PATCH /api/v1/projects/{project_id} · **update_project** · API-afa2dc00105c · [backend/app/modules/projects/routes.py:1460](../../../../backend/app/modules/projects/routes.py#L1460)
- POST /api/v1/projects/{project_id}/assignment-requests/{request_id}/resubmit · **resubmit_assignment** · API-692eb5164b7f · [backend/app/modules/projects/routes.py:2270](../../../../backend/app/modules/projects/routes.py#L2270)
- GET /api/v1/projects/{project_id}/collaboration · **project_collaboration** · API-d6b2ef69660a · [backend/app/modules/projects/collaboration_routes.py:120](../../../../backend/app/modules/projects/collaboration_routes.py#L120)
- POST /api/v1/projects/{project_id}/collaboration-requests · **create_request** · API-19bd8ac9ca98 · [backend/app/modules/projects/collaboration_routes.py:156](../../../../backend/app/modules/projects/collaboration_routes.py#L156)
- GET /api/v1/projects/{project_id}/delivery-owner-options · **delivery_owner_options** · API-6cf0a467c985 · [backend/app/modules/projects/execution_routes.py:462](../../../../backend/app/modules/projects/execution_routes.py#L462)
- GET /api/v1/projects/{project_id}/delivery-readiness · **delivery_readiness** · API-6b37da57ec30 · [backend/app/modules/projects/execution_routes.py:562](../../../../backend/app/modules/projects/execution_routes.py#L562)
- GET /api/v1/projects/{project_id}/delivery-scopes · **list_delivery_scopes** · API-e0845a3999f6 · [backend/app/modules/projects/routes.py:895](../../../../backend/app/modules/projects/routes.py#L895)
- POST /api/v1/projects/{project_id}/delivery-scopes · **create_delivery_scope** · API-00933c369c27 · [backend/app/modules/projects/routes.py:1390](../../../../backend/app/modules/projects/routes.py#L1390)
- GET /api/v1/projects/{project_id}/delivery-scopes/options · **delivery_scope_options** · API-466f07655737 · [backend/app/modules/projects/routes.py:1313](../../../../backend/app/modules/projects/routes.py#L1313)
- PUT /api/v1/projects/{project_id}/delivery-scopes/{scope_id}/contract · **assign_delivery_contract** · API-83b3d343c52b · [backend/app/modules/projects/routes.py:1133](../../../../backend/app/modules/projects/routes.py#L1133)
- POST /api/v1/projects/{project_id}/delivery-scopes/{scope_id}/contract-draft · **create_delivery_contract_draft** · API-45074c236daa · [backend/app/modules/projects/routes.py:1278](../../../../backend/app/modules/projects/routes.py#L1278)
- GET /api/v1/projects/{project_id}/delivery-scopes/{scope_id}/contract-options · **delivery_contract_options** · API-a2b40ecf6ceb · [backend/app/modules/projects/routes.py:995](../../../../backend/app/modules/projects/routes.py#L995)
- GET /api/v1/projects/{project_id}/delivery-scopes/{scope_id}/coverage-requests · **list_delivery_coverage_requests** · API-877db7baa728 · [backend/app/modules/projects/routes.py:1060](../../../../backend/app/modules/projects/routes.py#L1060)
- POST /api/v1/projects/{project_id}/delivery-scopes/{scope_id}/coverage-requests · **request_delivery_coverage** · API-300b9286e2f2 · [backend/app/modules/projects/routes.py:1080](../../../../backend/app/modules/projects/routes.py#L1080)
- GET /api/v1/projects/{project_id}/delivery-scopes/{scope_id}/warranty-draft-options · **delivery_warranty_draft_options** · API-8f60a6f177aa · [backend/app/modules/projects/routes.py:1239](../../../../backend/app/modules/projects/routes.py#L1239)
- GET /api/v1/projects/{project_id}/delivery-submission · **get_delivery_submission** · API-305bae8954c6 · [backend/app/modules/projects/execution_routes.py:524](../../../../backend/app/modules/projects/execution_routes.py#L524)
- POST /api/v1/projects/{project_id}/delivery-submission · **submit_delivery** · API-14ccc62d9199 · [backend/app/modules/projects/execution_routes.py:581](../../../../backend/app/modules/projects/execution_routes.py#L581)
- POST /api/v1/projects/{project_id}/events · **create_event** · API-13db8160975b · [backend/app/modules/projects/collaboration_routes.py:291](../../../../backend/app/modules/projects/collaboration_routes.py#L291)
- GET /api/v1/projects/{project_id}/handover · **get_handover** · API-03715c5da0ca · [backend/app/modules/projects/handover_routes.py:293](../../../../backend/app/modules/projects/handover_routes.py#L293)
- GET /api/v1/projects/{project_id}/handover-routing · **get_handover_routing** · API-81da7f639146 · [backend/app/modules/projects/handover_routes.py:156](../../../../backend/app/modules/projects/handover_routes.py#L156)
- PUT /api/v1/projects/{project_id}/handover-routing · **set_handover_routing** · API-1fc3d29c2a91 · [backend/app/modules/projects/handover_routes.py:181](../../../../backend/app/modules/projects/handover_routes.py#L181)
- POST /api/v1/projects/{project_id}/handover/activate-support · **activate_support** · API-495a7cb4acb5 · [backend/app/modules/projects/handover_routes.py:579](../../../../backend/app/modules/projects/handover_routes.py#L579)
- POST /api/v1/projects/{project_id}/handover/complete-stabilization · **complete_stabilization** · API-064b1c8f41c6 · [backend/app/modules/projects/handover_routes.py:643](../../../../backend/app/modules/projects/handover_routes.py#L643)
- POST /api/v1/projects/{project_id}/handover/initialize · **initialize** · API-b5a78a86f054 · [backend/app/modules/projects/handover_routes.py:244](../../../../backend/app/modules/projects/handover_routes.py#L244)
- POST /api/v1/projects/{project_id}/handover/residual-items · **add_residual** · API-60424a640b78 · [backend/app/modules/projects/handover_routes.py:526](../../../../backend/app/modules/projects/handover_routes.py#L526)
- PUT /api/v1/projects/{project_id}/handover/stabilization · **put_stabilization** · API-0715039b4bfc · [backend/app/modules/projects/handover_routes.py:499](../../../../backend/app/modules/projects/handover_routes.py#L499)
- POST /api/v1/projects/{project_id}/handover/submit · **submit** · API-80a2a8b1c0e0 · [backend/app/modules/projects/handover_routes.py:389](../../../../backend/app/modules/projects/handover_routes.py#L389)
- POST /api/v1/projects/{project_id}/handover/support-decision · **support_decision** · API-a90c4b2590ff · [backend/app/modules/projects/handover_routes.py:443](../../../../backend/app/modules/projects/handover_routes.py#L443)
- POST /api/v1/projects/{project_id}/hold · **hold_project** · API-a535e80c5c3b · [backend/app/modules/projects/routes.py:1528](../../../../backend/app/modules/projects/routes.py#L1528)
- GET /api/v1/projects/{project_id}/milestone-revisions · **list_milestone_revisions** · API-f270b374b8dc · [backend/app/modules/projects/routes.py:1800](../../../../backend/app/modules/projects/routes.py#L1800)
- POST /api/v1/projects/{project_id}/milestone-revisions/{revision_id}/decision · **decide_milestone_revision** · API-cdf319d553dc · [backend/app/modules/projects/routes.py:1888](../../../../backend/app/modules/projects/routes.py#L1888)
- POST /api/v1/projects/{project_id}/milestones · **add_milestone** · API-c31448f34731 · [backend/app/modules/projects/routes.py:1665](../../../../backend/app/modules/projects/routes.py#L1665)
- POST /api/v1/projects/{project_id}/milestones/{milestone_id}/revisions · **request_milestone_revision** · API-1e0bb7b4ae53 · [backend/app/modules/projects/routes.py:1829](../../../../backend/app/modules/projects/routes.py#L1829)
- PATCH /api/v1/projects/{project_id}/milestones/{milestone_id}/schedule · **update_milestone_schedule** · API-11041a6a4769 · [backend/app/modules/projects/routes.py:1687](../../../../backend/app/modules/projects/routes.py#L1687)
- POST /api/v1/projects/{project_id}/phases · **add_phase** · API-47e9f267850c · [backend/app/modules/projects/routes.py:1649](../../../../backend/app/modules/projects/routes.py#L1649)
- GET /api/v1/projects/{project_id}/plan · **project_plan** · API-87f4b160525e · [backend/app/modules/projects/routes.py:1613](../../../../backend/app/modules/projects/routes.py#L1613)
- GET /api/v1/projects/{project_id}/register · **list_project_register** · API-36f707fa24f2 · [backend/app/modules/projects/routes.py:1957](../../../../backend/app/modules/projects/routes.py#L1957)
- POST /api/v1/projects/{project_id}/register · **create_project_register_entry** · API-59365829d4ad · [backend/app/modules/projects/routes.py:1981](../../../../backend/app/modules/projects/routes.py#L1981)
- POST /api/v1/projects/{project_id}/register/{entry_id}/decision · **decide_project_register_entry** · API-243b655d2bb5 · [backend/app/modules/projects/routes.py:1996](../../../../backend/app/modules/projects/routes.py#L1996)
- POST /api/v1/projects/{project_id}/request-implementation · **request_implementation** · API-bf76e9a7257e · [backend/app/modules/projects/routes.py:2241](../../../../backend/app/modules/projects/routes.py#L2241)
- POST /api/v1/projects/{project_id}/resume · **resume_project** · API-f8d4a57aa13f · [backend/app/modules/projects/routes.py:1550](../../../../backend/app/modules/projects/routes.py#L1550)
- GET /api/v1/projects/{project_id}/schedule-baseline · **get_schedule_baseline** · API-8cf440ef944f · [backend/app/modules/projects/routes.py:2040](../../../../backend/app/modules/projects/routes.py#L2040)
- POST /api/v1/projects/{project_id}/schedule-baseline · **capture_schedule_baseline** · API-959d633c8da5 · [backend/app/modules/projects/routes.py:2062](../../../../backend/app/modules/projects/routes.py#L2062)
- GET /api/v1/projects/{project_id}/task-dependencies · **list_task_dependencies** · API-1124e27cdbbf · [backend/app/modules/projects/execution_routes.py:272](../../../../backend/app/modules/projects/execution_routes.py#L272)
- GET /api/v1/projects/{project_id}/tasks · **list_tasks** · API-53e5e760c3dc · [backend/app/modules/projects/execution_routes.py:236](../../../../backend/app/modules/projects/execution_routes.py#L236)
- POST /api/v1/projects/{project_id}/tasks · **create_planned_task** · API-f0754b0274d1 · [backend/app/modules/projects/execution_routes.py:644](../../../../backend/app/modules/projects/execution_routes.py#L644)
- PUT /api/v1/projects/{project_id}/tasks/{task_id}/dependencies · **replace_task_dependencies** · API-291995739ab9 · [backend/app/modules/projects/routes.py:2162](../../../../backend/app/modules/projects/routes.py#L2162)
- POST /api/v1/projects/{project_id}/tasks/{task_id}/revisions · **request_task_revision** · API-624069cf76b2 · [backend/app/modules/projects/routes.py:1853](../../../../backend/app/modules/projects/routes.py#L1853)
- PATCH /api/v1/projects/{project_id}/tasks/{task_id}/schedule · **update_task_schedule** · API-06715bb8c8cd · [backend/app/modules/projects/routes.py:2096](../../../../backend/app/modules/projects/routes.py#L2096)
- POST /api/v1/projects/{project_id}/ticket-links · **link_ticket** · API-e7d4bd2d2173 · [backend/app/modules/projects/collaboration_routes.py:333](../../../../backend/app/modules/projects/collaboration_routes.py#L333)
- POST /api/v1/projects/{project_id}/transition · **transition_project_status** · API-d1d74e32ad5b · [backend/app/modules/projects/routes.py:1495](../../../../backend/app/modules/projects/routes.py#L1495)
- GET /api/v1/projects/{project_id}/transitions · **project_transition_history** · API-eb48a99d922b · [backend/app/modules/projects/routes.py:1598](../../../../backend/app/modules/projects/routes.py#L1598)
- POST /api/v1/projects/{project_id}/unplanned-work · **create_unplanned_task** · API-ecc12d82e31b · [backend/app/modules/projects/execution_routes.py:654](../../../../backend/app/modules/projects/execution_routes.py#L654)
- GET /api/v1/tickets/{ticket_id}/implementation-history · **ticket_implementation_history** · API-ed68e18cf58c · [backend/app/modules/projects/collaboration_routes.py:384](../../../../backend/app/modules/projects/collaboration_routes.py#L384)

## Data ownership and dependencies

- Tables: DB-project_wizard_drafts, DB-project_templates, DB-project_template_versions, DB-company_projects, DB-project_delivery_scopes, DB-delivery_coverage_requests, DB-company_project_branch_scopes, DB-company_project_product_scopes, DB-company_project_module_scopes, DB-company_project_departments, DB-company_project_teams, DB-company_project_phases, DB-project_phase_product_scopes, DB-project_phase_module_scopes, DB-company_project_milestones, DB-company_project_assignment_requests, DB-project_status_transitions, DB-project_tasks, DB-project_task_assignees, DB-project_task_dependencies, DB-project_work_logs, DB-project_task_blockers, DB-project_evidence, DB-project_task_reviews, DB-cross_department_requests, DB-cross_department_request_events, DB-project_collaboration_events, DB-ticket_project_links, DB-project_support_handovers, DB-project_support_handover_sections, DB-project_support_handover_items, DB-project_support_handover_decisions, DB-project_stabilization_plans, DB-project_support_residual_items, DB-project_kpi_definitions
- Imports from: MOD-clients, MOD-contracts, MOD-customer_structure, MOD-iam, MOD-notifications, MOD-project_handovers, MOD-tickets
- Imported by: MOD-contracts, MOD-platform, MOD-project_handovers, MOD-tickets

## Source index

- [backend/app/modules/projects/__init__.py](../../../../backend/app/modules/projects/__init__.py)
- [backend/app/modules/projects/access.py](../../../../backend/app/modules/projects/access.py)
- [backend/app/modules/projects/analytics_routes.py](../../../../backend/app/modules/projects/analytics_routes.py)
- [backend/app/modules/projects/analytics_schemas.py](../../../../backend/app/modules/projects/analytics_schemas.py)
- [backend/app/modules/projects/analytics_service.py](../../../../backend/app/modules/projects/analytics_service.py)
- [backend/app/modules/projects/collaboration_routes.py](../../../../backend/app/modules/projects/collaboration_routes.py)
- [backend/app/modules/projects/collaboration_schemas.py](../../../../backend/app/modules/projects/collaboration_schemas.py)
- [backend/app/modules/projects/execution_routes.py](../../../../backend/app/modules/projects/execution_routes.py)
- [backend/app/modules/projects/execution_schemas.py](../../../../backend/app/modules/projects/execution_schemas.py)
- [backend/app/modules/projects/handover_routes.py](../../../../backend/app/modules/projects/handover_routes.py)
- [backend/app/modules/projects/handover_schemas.py](../../../../backend/app/modules/projects/handover_schemas.py)
- [backend/app/modules/projects/lifecycle.py](../../../../backend/app/modules/projects/lifecycle.py)
- [backend/app/modules/projects/migration_reconciliation.py](../../../../backend/app/modules/projects/migration_reconciliation.py)
- [backend/app/modules/projects/models.py](../../../../backend/app/modules/projects/models.py)
- [backend/app/modules/projects/numbering.py](../../../../backend/app/modules/projects/numbering.py)
- [backend/app/modules/projects/routes.py](../../../../backend/app/modules/projects/routes.py)
- [backend/app/modules/projects/schemas.py](../../../../backend/app/modules/projects/schemas.py)
- [backend/app/modules/projects/template_plan.py](../../../../backend/app/modules/projects/template_plan.py)
- [backend/app/modules/projects/template_routes.py](../../../../backend/app/modules/projects/template_routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 101. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: analytics.dictionary.view, client.view, contract.manage, cross_department.event.publish, cross_department.history.view, cross_department.request.create, cross_department.request.respond, cross_department.ticket_link.manage, handover.activate_support, handover.prepare, handover.review, handover.submit, handover.view, implementation.task.assign, implementation.task.blocker.manage, implementation.task.evidence.create, implementation.task.execute, implementation.task.manage, implementation.task.review, implementation.task.view, implementation.task.worklog, implementation.unplanned.approve, implementation.unplanned.create, project.assignment.request, project.assignment.respond, project.create, project.manage, project.portfolio.view
- Browser consumers linked by request template: [frontend/src/components/ProjectCollaborationPanel.tsx](../../../../frontend/src/components/ProjectCollaborationPanel.tsx), [frontend/src/components/ProjectCreationWizard.tsx](../../../../frontend/src/components/ProjectCreationWizard.tsx), [frontend/src/components/ProjectSupportHandoverPanel.tsx](../../../../frontend/src/components/ProjectSupportHandoverPanel.tsx), [frontend/src/components/UnifiedOperationsExecutivePanel.tsx](../../../../frontend/src/components/UnifiedOperationsExecutivePanel.tsx), [frontend/src/pages/ImplementationAnalyticsPage.tsx](../../../../frontend/src/pages/ImplementationAnalyticsPage.tsx), [frontend/src/pages/ImplementationIntakePage.tsx](../../../../frontend/src/pages/ImplementationIntakePage.tsx), [frontend/src/pages/ImplementationWorkspacePage.tsx](../../../../frontend/src/pages/ImplementationWorkspacePage.tsx), [frontend/src/pages/ProjectAnalyticsPage.tsx](../../../../frontend/src/pages/ProjectAnalyticsPage.tsx), [frontend/src/pages/ProjectExecutionPage.tsx](../../../../frontend/src/pages/ProjectExecutionPage.tsx), [frontend/src/pages/ProjectManagementPage.tsx](../../../../frontend/src/pages/ProjectManagementPage.tsx), [frontend/src/pages/ProjectSchedulePage.tsx](../../../../frontend/src/pages/ProjectSchedulePage.tsx), [frontend/src/pages/ProjectTemplatesPage.tsx](../../../../frontend/src/pages/ProjectTemplatesPage.tsx), [frontend/src/pages/ProjectWorkPackagesPage.tsx](../../../../frontend/src/pages/ProjectWorkPackagesPage.tsx), [frontend/src/pages/ProjectWorkspacePage.tsx](../../../../frontend/src/pages/ProjectWorkspacePage.tsx), [frontend/src/pages/ProjectsPage.tsx](../../../../frontend/src/pages/ProjectsPage.tsx), [frontend/src/pages/SupportHandoverInboxPage.tsx](../../../../frontend/src/pages/SupportHandoverInboxPage.tsx), [frontend/src/pages/SupportReadinessAnalyticsPage.tsx](../../../../frontend/src/pages/SupportReadinessAnalyticsPage.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: [backend/app/tests/test_project_analytics_dictionary.py](../../../../backend/app/tests/test_project_analytics_dictionary.py), [backend/app/tests/test_project_collaboration.py](../../../../backend/app/tests/test_project_collaboration.py), [backend/app/tests/test_project_delivery_review.py](../../../../backend/app/tests/test_project_delivery_review.py), [backend/app/tests/test_project_execution.py](../../../../backend/app/tests/test_project_execution.py), [backend/app/tests/test_project_portfolio.py](../../../../backend/app/tests/test_project_portfolio.py), [backend/app/tests/test_project_role_profiles.py](../../../../backend/app/tests/test_project_role_profiles.py), [backend/app/tests/test_project_support_handover.py](../../../../backend/app/tests/test_project_support_handover.py), [backend/app/tests/test_project_templates.py](../../../../backend/app/tests/test_project_templates.py), [frontend/src/test/ProjectAnalyticsPage.test.ts](../../../../frontend/src/test/ProjectAnalyticsPage.test.ts), [frontend/src/test/ProjectCollaborationPanel.test.ts](../../../../frontend/src/test/ProjectCollaborationPanel.test.ts), [frontend/src/test/ProjectCreationWizard.test.tsx](../../../../frontend/src/test/ProjectCreationWizard.test.tsx), [frontend/src/test/ProjectDeliveryScopes.test.tsx](../../../../frontend/src/test/ProjectDeliveryScopes.test.tsx), [frontend/src/test/ProjectEffortDashboard.test.tsx](../../../../frontend/src/test/ProjectEffortDashboard.test.tsx), [frontend/src/test/ProjectExecutionPage.test.ts](../../../../frontend/src/test/ProjectExecutionPage.test.ts), [frontend/src/test/ProjectHandoverList.test.tsx](../../../../frontend/src/test/ProjectHandoverList.test.tsx), [frontend/src/test/ProjectHandoversWizard.test.tsx](../../../../frontend/src/test/ProjectHandoversWizard.test.tsx), [frontend/src/test/ProjectPortfolioPlanning.test.tsx](../../../../frontend/src/test/ProjectPortfolioPlanning.test.tsx), [frontend/src/test/ProjectSchedulePage.test.ts](../../../../frontend/src/test/ProjectSchedulePage.test.ts), [frontend/src/test/ProjectSidebar.test.tsx](../../../../frontend/src/test/ProjectSidebar.test.tsx), [frontend/src/test/ProjectSupportHandoverPanel.test.ts](../../../../frontend/src/test/ProjectSupportHandoverPanel.test.ts), [frontend/src/test/ProjectTeamQueue.test.ts](../../../../frontend/src/test/ProjectTeamQueue.test.ts), [frontend/src/test/ProjectTeamViews.test.tsx](../../../../frontend/src/test/ProjectTeamViews.test.tsx), [frontend/src/test/ProjectWorkspaceAccess.test.ts](../../../../frontend/src/test/ProjectWorkspaceAccess.test.ts), [frontend/src/test/ProjectsPage.test.ts](../../../../frontend/src/test/ProjectsPage.test.ts)

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-company_project_assignment_requests | 14 | MOD-projects | [backend/app/modules/projects/models.py:262](../../../../backend/app/modules/projects/models.py#L262) |
| DB-company_project_branch_scopes | 3 | MOD-projects | [backend/app/modules/projects/models.py:157](../../../../backend/app/modules/projects/models.py#L157) |
| DB-company_project_departments | 5 | MOD-projects | [backend/app/modules/projects/models.py:187](../../../../backend/app/modules/projects/models.py#L187) |
| DB-company_project_milestones | 7 | MOD-projects | [backend/app/modules/projects/models.py:249](../../../../backend/app/modules/projects/models.py#L249) |
| DB-company_project_module_scopes | 3 | MOD-projects | [backend/app/modules/projects/models.py:177](../../../../backend/app/modules/projects/models.py#L177) |
| DB-company_project_phases | 9 | MOD-projects | [backend/app/modules/projects/models.py:213](../../../../backend/app/modules/projects/models.py#L213) |
| DB-company_project_product_scopes | 3 | MOD-projects | [backend/app/modules/projects/models.py:167](../../../../backend/app/modules/projects/models.py#L167) |
| DB-company_project_teams | 4 | MOD-projects | [backend/app/modules/projects/models.py:202](../../../../backend/app/modules/projects/models.py#L202) |
| DB-company_projects | 27 | MOD-contracts, MOD-project_handovers, MOD-projects | [backend/app/modules/projects/models.py:55](../../../../backend/app/modules/projects/models.py#L55) |
| DB-cross_department_request_events | 8 | MOD-projects | [backend/app/modules/projects/models.py:453](../../../../backend/app/modules/projects/models.py#L453) |
| DB-cross_department_requests | 18 | MOD-projects | [backend/app/modules/projects/models.py:424](../../../../backend/app/modules/projects/models.py#L424) |
| DB-delivery_coverage_requests | 13 | MOD-contracts, MOD-projects | [backend/app/modules/projects/models.py:131](../../../../backend/app/modules/projects/models.py#L131) |
| DB-project_collaboration_events | 10 | MOD-projects | [backend/app/modules/projects/models.py:467](../../../../backend/app/modules/projects/models.py#L467) |
| DB-project_delivery_scopes | 11 | MOD-contracts, MOD-project_handovers, MOD-projects | [backend/app/modules/projects/models.py:102](../../../../backend/app/modules/projects/models.py#L102) |
| DB-project_evidence | 10 | MOD-projects | [backend/app/modules/projects/models.py:398](../../../../backend/app/modules/projects/models.py#L398) |
| DB-project_kpi_definitions | 22 | MOD-projects | [backend/app/modules/projects/models.py:602](../../../../backend/app/modules/projects/models.py#L602) |
| DB-project_phase_module_scopes | 3 | MOD-projects | [backend/app/modules/projects/models.py:239](../../../../backend/app/modules/projects/models.py#L239) |
| DB-project_phase_product_scopes | 3 | MOD-projects | [backend/app/modules/projects/models.py:229](../../../../backend/app/modules/projects/models.py#L229) |
| DB-project_stabilization_plans | 10 | MOD-projects | [backend/app/modules/projects/models.py:571](../../../../backend/app/modules/projects/models.py#L571) |
| DB-project_status_transitions | 8 | MOD-projects | [backend/app/modules/projects/models.py:282](../../../../backend/app/modules/projects/models.py#L282) |
| DB-project_support_handover_decisions | 6 | MOD-projects | [backend/app/modules/projects/models.py:559](../../../../backend/app/modules/projects/models.py#L559) |
| DB-project_support_handover_items | 12 | MOD-projects | [backend/app/modules/projects/models.py:539](../../../../backend/app/modules/projects/models.py#L539) |
| DB-project_support_handover_sections | 6 | MOD-projects | [backend/app/modules/projects/models.py:526](../../../../backend/app/modules/projects/models.py#L526) |
| DB-project_support_handovers | 11 | MOD-projects | [backend/app/modules/projects/models.py:504](../../../../backend/app/modules/projects/models.py#L504) |
| DB-project_support_residual_items | 9 | MOD-projects | [backend/app/modules/projects/models.py:587](../../../../backend/app/modules/projects/models.py#L587) |
| DB-project_task_assignees | 6 | MOD-projects | [backend/app/modules/projects/models.py:341](../../../../backend/app/modules/projects/models.py#L341) |
| DB-project_task_blockers | 10 | MOD-projects | [backend/app/modules/projects/models.py:384](../../../../backend/app/modules/projects/models.py#L384) |
| DB-project_task_dependencies | 4 | MOD-projects | [backend/app/modules/projects/models.py:352](../../../../backend/app/modules/projects/models.py#L352) |
| DB-project_task_reviews | 6 | MOD-projects | [backend/app/modules/projects/models.py:414](../../../../backend/app/modules/projects/models.py#L414) |
| DB-project_tasks | 32 | MOD-projects | [backend/app/modules/projects/models.py:297](../../../../backend/app/modules/projects/models.py#L297) |
| DB-project_template_versions | 6 | MOD-projects | [backend/app/modules/projects/models.py:43](../../../../backend/app/modules/projects/models.py#L43) |
| DB-project_templates | 4 | MOD-projects | [backend/app/modules/projects/models.py:33](../../../../backend/app/modules/projects/models.py#L33) |
| DB-project_wizard_drafts | 3 | MOD-projects | [backend/app/modules/projects/models.py:25](../../../../backend/app/modules/projects/models.py#L25) |
| DB-project_work_logs | 9 | MOD-projects | [backend/app/modules/projects/models.py:361](../../../../backend/app/modules/projects/models.py#L361) |
| DB-ticket_project_links | 8 | MOD-projects | [backend/app/modules/projects/models.py:486](../../../../backend/app/modules/projects/models.py#L486) |
