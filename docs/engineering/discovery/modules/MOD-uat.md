# Uat

**MOD-uat** · **ACTIVE_IMPLEMENTATION** from static registration or cross-module imports.

## Entry points and features

- GET /api/v1/deployments · **plans** · API-d35ef3d404d0 · [backend/app/modules/uat/deployment_routes.py:1047](../../../../backend/app/modules/uat/deployment_routes.py#L1047)
- POST /api/v1/deployments · **create** · API-5871b5218c87 · [backend/app/modules/uat/deployment_routes.py:1057](../../../../backend/app/modules/uat/deployment_routes.py#L1057)
- PUT /api/v1/deployments/issues/{issue_id} · **update_issue** · API-b0edf9b3aed3 · [backend/app/modules/uat/deployment_routes.py:1406](../../../../backend/app/modules/uat/deployment_routes.py#L1406)
- POST /api/v1/deployments/issues/{issue_id}/evidence/files · **upload_issue_evidence** · API-17fb369bf0d0 · [backend/app/modules/uat/deployment_routes.py:1867](../../../../backend/app/modules/uat/deployment_routes.py#L1867)
- POST /api/v1/deployments/issues/{issue_id}/evidence/links · **add_issue_evidence_link** · API-92fcd873564f · [backend/app/modules/uat/deployment_routes.py:1880](../../../../backend/app/modules/uat/deployment_routes.py#L1880)
- GET /api/v1/deployments/issues/{issue_id}/evidence/{evidence_id}/download · **download_issue_evidence** · API-d9f5a321c194 · [backend/app/modules/uat/deployment_routes.py:1892](../../../../backend/app/modules/uat/deployment_routes.py#L1892)
- PUT /api/v1/deployments/steps/{step_id}/status · **step_status** · API-2e5992f19574 · [backend/app/modules/uat/deployment_routes.py:1161](../../../../backend/app/modules/uat/deployment_routes.py#L1161)
- PUT /api/v1/deployments/{plan_id} · **update_plan** · API-8b05681f9f6e · [backend/app/modules/uat/deployment_routes.py:1108](../../../../backend/app/modules/uat/deployment_routes.py#L1108)
- POST /api/v1/deployments/{plan_id}/comments · **comment** · API-352094975fa7 · [backend/app/modules/uat/deployment_routes.py:1188](../../../../backend/app/modules/uat/deployment_routes.py#L1188)
- POST /api/v1/deployments/{plan_id}/documents · **upload_plan_document** · API-59a656cbb2d3 · [backend/app/modules/uat/deployment_routes.py:1837](../../../../backend/app/modules/uat/deployment_routes.py#L1837)
- GET /api/v1/deployments/{plan_id}/documents/{document_id}/download · **download_plan_document** · API-45a00a5089dc · [backend/app/modules/uat/deployment_routes.py:1850](../../../../backend/app/modules/uat/deployment_routes.py#L1850)
- POST /api/v1/deployments/{plan_id}/finalize · **finalize** · API-5408b60dfee5 · [backend/app/modules/uat/deployment_routes.py:1909](../../../../backend/app/modules/uat/deployment_routes.py#L1909)
- GET /api/v1/deployments/{plan_id}/issue-options · **issue_options** · API-77e2a37f8d21 · [backend/app/modules/uat/deployment_routes.py:854](../../../../backend/app/modules/uat/deployment_routes.py#L854)
- POST /api/v1/deployments/{plan_id}/issues · **create_issue** · API-064a145da6f5 · [backend/app/modules/uat/deployment_routes.py:1201](../../../../backend/app/modules/uat/deployment_routes.py#L1201)
- GET /api/v1/deployments/{plan_id}/report.docx · **word_report** · API-969b6826d63f · [backend/app/modules/uat/deployment_routes.py:2650](../../../../backend/app/modules/uat/deployment_routes.py#L2650)
- GET /api/v1/deployments/{plan_id}/report.pdf · **report** · API-c925560c8c70 · [backend/app/modules/uat/deployment_routes.py:2636](../../../../backend/app/modules/uat/deployment_routes.py#L2636)
- GET /api/v1/deployments/{plan_id}/share-links · **deployment_share_links** · API-de6362b15483 · [backend/app/modules/uat/deployment_routes.py:2664](../../../../backend/app/modules/uat/deployment_routes.py#L2664)
- POST /api/v1/deployments/{plan_id}/share-links · **create_deployment_share_link** · API-92e968622b96 · [backend/app/modules/uat/deployment_routes.py:2681](../../../../backend/app/modules/uat/deployment_routes.py#L2681)
- POST /api/v1/deployments/{plan_id}/share-links/{link_id}/revoke · **revoke_deployment_share_link** · API-3f7c82dadc6e · [backend/app/modules/uat/deployment_routes.py:2712](../../../../backend/app/modules/uat/deployment_routes.py#L2712)
- PUT /api/v1/deployments/{plan_id}/status · **plan_status** · API-62d44b0db089 · [backend/app/modules/uat/deployment_routes.py:1146](../../../../backend/app/modules/uat/deployment_routes.py#L1146)
- GET /api/v1/portal/deployments · **portal_plans** · API-293ef48a1f41 · [backend/app/modules/uat/deployment_routes.py:2767](../../../../backend/app/modules/uat/deployment_routes.py#L2767)
- POST /api/v1/portal/deployments/issues/{issue_id}/evidence/files · **portal_upload_issue_evidence** · API-ea3c269e04e5 · [backend/app/modules/uat/deployment_routes.py:2929](../../../../backend/app/modules/uat/deployment_routes.py#L2929)
- POST /api/v1/portal/deployments/issues/{issue_id}/evidence/links · **portal_add_issue_evidence_link** · API-71aef7e7921f · [backend/app/modules/uat/deployment_routes.py:2943](../../../../backend/app/modules/uat/deployment_routes.py#L2943)
- GET /api/v1/portal/deployments/issues/{issue_id}/evidence/{evidence_id}/download · **portal_download_issue_evidence** · API-eaa208aad792 · [backend/app/modules/uat/deployment_routes.py:2956](../../../../backend/app/modules/uat/deployment_routes.py#L2956)
- GET /api/v1/portal/deployments/{plan_id} · **portal_detail** · API-b6f68ae8df87 · [backend/app/modules/uat/deployment_routes.py:2782](../../../../backend/app/modules/uat/deployment_routes.py#L2782)
- POST /api/v1/portal/deployments/{plan_id}/comments · **portal_comment** · API-094860d0f9c8 · [backend/app/modules/uat/deployment_routes.py:2823](../../../../backend/app/modules/uat/deployment_routes.py#L2823)
- POST /api/v1/portal/deployments/{plan_id}/documents · **portal_upload_plan_document** · API-ada6769be743 · [backend/app/modules/uat/deployment_routes.py:2898](../../../../backend/app/modules/uat/deployment_routes.py#L2898)
- GET /api/v1/portal/deployments/{plan_id}/documents/{document_id}/download · **portal_download_plan_document** · API-b76ccd13e378 · [backend/app/modules/uat/deployment_routes.py:2911](../../../../backend/app/modules/uat/deployment_routes.py#L2911)
- POST /api/v1/portal/deployments/{plan_id}/issues · **portal_create_issue** · API-cb9c6286d8ff · [backend/app/modules/uat/deployment_routes.py:2837](../../../../backend/app/modules/uat/deployment_routes.py#L2837)
- GET /api/v1/portal/deployments/{plan_id}/report.docx · **portal_word_report** · API-51377713d4de · [backend/app/modules/uat/deployment_routes.py:2807](../../../../backend/app/modules/uat/deployment_routes.py#L2807)
- GET /api/v1/portal/deployments/{plan_id}/report.pdf · **portal_report** · API-33b3110df2e2 · [backend/app/modules/uat/deployment_routes.py:2791](../../../../backend/app/modules/uat/deployment_routes.py#L2791)
- GET /api/v1/portal/uat/availability · **portal_uat_availability** · API-79087742dc72 · [backend/app/modules/uat/portal_routes.py:176](../../../../backend/app/modules/uat/portal_routes.py#L176)
- GET /api/v1/portal/uat/cycles · **list_portal_cycles** · API-95dccd35153b · [backend/app/modules/uat/portal_routes.py:157](../../../../backend/app/modules/uat/portal_routes.py#L157)
- GET /api/v1/portal/uat/cycles/{cycle_id} · **get_portal_cycle** · API-d6eed065f81c · [backend/app/modules/uat/portal_routes.py:219](../../../../backend/app/modules/uat/portal_routes.py#L219)
- GET /api/v1/portal/uat/cycles/{cycle_id}/activity · **client_cycle_activity** · API-6a623ede4b2e · [backend/app/modules/uat/portal_routes.py:240](../../../../backend/app/modules/uat/portal_routes.py#L240)
- GET /api/v1/portal/uat/cycles/{cycle_id}/signoff · **get_client_signoff** · API-2d295b14f609 · [backend/app/modules/uat/portal_routes.py:228](../../../../backend/app/modules/uat/portal_routes.py#L228)
- POST /api/v1/portal/uat/cycles/{cycle_id}/signoff · **decide_client_signoff** · API-089ac5672cdb · [backend/app/modules/uat/portal_routes.py:272](../../../../backend/app/modules/uat/portal_routes.py#L272)
- GET /api/v1/portal/uat/tests/{test_id}/attempts · **portal_attempts** · API-9db85e86e99b · [backend/app/modules/uat/portal_routes.py:455](../../../../backend/app/modules/uat/portal_routes.py#L455)
- POST /api/v1/portal/uat/tests/{test_id}/attempts · **execute_client_test** · API-ed5c65c928bd · [backend/app/modules/uat/portal_routes.py:467](../../../../backend/app/modules/uat/portal_routes.py#L467)
- GET /api/v1/portal/uat/tests/{test_id}/attempts/{attempt_id}/evidence · **list_portal_evidence** · API-72912dc54306 · [backend/app/modules/uat/collaboration_routes.py:120](../../../../backend/app/modules/uat/collaboration_routes.py#L120)
- POST /api/v1/portal/uat/tests/{test_id}/attempts/{attempt_id}/evidence · **upload_portal_evidence** · API-daf07d5b4624 · [backend/app/modules/uat/collaboration_routes.py:160](../../../../backend/app/modules/uat/collaboration_routes.py#L160)
- GET /api/v1/portal/uat/tests/{test_id}/comments · **list_portal_comments** · API-ecc56e4feb41 · [backend/app/modules/uat/collaboration_routes.py:84](../../../../backend/app/modules/uat/collaboration_routes.py#L84)
- POST /api/v1/portal/uat/tests/{test_id}/comments · **add_portal_comment** · API-29423e87c54b · [backend/app/modules/uat/collaboration_routes.py:92](../../../../backend/app/modules/uat/collaboration_routes.py#L92)
- POST /api/v1/portal/uat/tests/{test_id}/defect-ticket · **create_client_defect_ticket** · API-11f470b15c29 · [backend/app/modules/uat/portal_routes.py:417](../../../../backend/app/modules/uat/portal_routes.py#L417)
- GET /api/v1/portal/uat/tests/{test_id}/defect-ticket-draft · **client_defect_draft** · API-054e8f73a51c · [backend/app/modules/uat/portal_routes.py:411](../../../../backend/app/modules/uat/portal_routes.py#L411)
- GET /api/v1/portal/uat/tests/{test_id}/evidence/{evidence_id}/download · **download_portal_evidence** · API-6ad8052a22d9 · [backend/app/modules/uat/collaboration_routes.py:190](../../../../backend/app/modules/uat/collaboration_routes.py#L190)
- PUT /api/v1/portal/uat/tests/{test_id}/workflow · **move_client_test_workflow** · API-b2cd4988ad05 · [backend/app/modules/uat/portal_routes.py:344](../../../../backend/app/modules/uat/portal_routes.py#L344)
- GET /api/v1/public/deployment-shares/{token} · **public_deployment_tracking** · API-7d1ae2fbc7ec · [backend/app/modules/uat/deployment_routes.py:2736](../../../../backend/app/modules/uat/deployment_routes.py#L2736)
- GET /api/v1/public/uat-shares/{token} · **public_tracking** · API-2c6b00978464 · [backend/app/modules/uat/share_routes.py:72](../../../../backend/app/modules/uat/share_routes.py#L72)
- GET /api/v1/tickets/{ticket_id}/uat-evidence · **list_ticket_uat_evidence** · API-028475ea9787 · [backend/app/modules/uat/collaboration_routes.py:212](../../../../backend/app/modules/uat/collaboration_routes.py#L212)
- GET /api/v1/tickets/{ticket_id}/uat-evidence/{evidence_id}/download · **download_ticket_uat_evidence** · API-6b477ff629cb · [backend/app/modules/uat/collaboration_routes.py:217](../../../../backend/app/modules/uat/collaboration_routes.py#L217)
- GET /api/v1/uat/checklist-categories · **list_checklist_categories** · API-cac2050c4b43 · [backend/app/modules/uat/routes.py:678](../../../../backend/app/modules/uat/routes.py#L678)
- POST /api/v1/uat/checklist-categories · **create_checklist_category** · API-41b96f387e6d · [backend/app/modules/uat/routes.py:688](../../../../backend/app/modules/uat/routes.py#L688)
- PUT /api/v1/uat/checklist-categories/{category_id} · **update_checklist_category** · API-8dcac71dc958 · [backend/app/modules/uat/routes.py:704](../../../../backend/app/modules/uat/routes.py#L704)
- POST /api/v1/uat/checklist-categories/{category_id}/archive · **archive_checklist_category** · API-5d88ec90e7d4 · [backend/app/modules/uat/routes.py:723](../../../../backend/app/modules/uat/routes.py#L723)
- GET /api/v1/uat/cycle-tests/{test_id}/attempts · **list_attempts** · API-601d230b6370 · [backend/app/modules/uat/routes.py:2241](../../../../backend/app/modules/uat/routes.py#L2241)
- POST /api/v1/uat/cycle-tests/{test_id}/attempts · **execute_test** · API-1ebfc6ebcf64 · [backend/app/modules/uat/routes.py:2274](../../../../backend/app/modules/uat/routes.py#L2274)
- GET /api/v1/uat/cycle-tests/{test_id}/attempts/{attempt_id}/evidence · **list_internal_evidence** · API-aeb6ff0b846b · [backend/app/modules/uat/collaboration_routes.py:113](../../../../backend/app/modules/uat/collaboration_routes.py#L113)
- POST /api/v1/uat/cycle-tests/{test_id}/attempts/{attempt_id}/evidence · **upload_internal_evidence** · API-56d5b998e2bc · [backend/app/modules/uat/collaboration_routes.py:147](../../../../backend/app/modules/uat/collaboration_routes.py#L147)
- PUT /api/v1/uat/cycle-tests/{test_id}/client-tester · **assign_client_tester** · API-a1628adebf84 · [backend/app/modules/uat/routes.py:1972](../../../../backend/app/modules/uat/routes.py#L1972)
- POST /api/v1/uat/cycle-tests/{test_id}/client-unblock · **unblock_client_test** · API-89dedd97668a · [backend/app/modules/uat/routes.py:2021](../../../../backend/app/modules/uat/routes.py#L2021)
- GET /api/v1/uat/cycle-tests/{test_id}/comments · **list_internal_comments** · API-dc32eda7720b · [backend/app/modules/uat/collaboration_routes.py:63](../../../../backend/app/modules/uat/collaboration_routes.py#L63)
- POST /api/v1/uat/cycle-tests/{test_id}/comments · **add_internal_comment** · API-8316996490df · [backend/app/modules/uat/collaboration_routes.py:69](../../../../backend/app/modules/uat/collaboration_routes.py#L69)
- POST /api/v1/uat/cycle-tests/{test_id}/defect-ticket · **create_defect_ticket** · API-fb326f930eee · [backend/app/modules/uat/routes.py:2551](../../../../backend/app/modules/uat/routes.py#L2551)
- GET /api/v1/uat/cycle-tests/{test_id}/defect-ticket-draft · **defect_ticket_draft** · API-6d56292e046c · [backend/app/modules/uat/routes.py:2539](../../../../backend/app/modules/uat/routes.py#L2539)
- GET /api/v1/uat/cycle-tests/{test_id}/evidence/{evidence_id}/download · **download_internal_evidence** · API-907fb068aad8 · [backend/app/modules/uat/collaboration_routes.py:183](../../../../backend/app/modules/uat/collaboration_routes.py#L183)
- POST /api/v1/uat/cycle-tests/{test_id}/unblock · **unblock_test** · API-89f9a72bd5eb · [backend/app/modules/uat/routes.py:2412](../../../../backend/app/modules/uat/routes.py#L2412)
- PUT /api/v1/uat/cycle-tests/{test_id}/workflow · **move_test_workflow** · API-8455af1badc8 · [backend/app/modules/uat/routes.py:2433](../../../../backend/app/modules/uat/routes.py#L2433)
- GET /api/v1/uat/cycles · **list_cycles** · API-b9795756177c · [backend/app/modules/uat/routes.py:1000](../../../../backend/app/modules/uat/routes.py#L1000)
- POST /api/v1/uat/cycles · **create_cycle** · API-65d355f4ac19 · [backend/app/modules/uat/routes.py:1546](../../../../backend/app/modules/uat/routes.py#L1546)
- GET /api/v1/uat/cycles/{cycle_id} · **get_cycle** · API-6726ed1252bf · [backend/app/modules/uat/routes.py:1010](../../../../backend/app/modules/uat/routes.py#L1010)
- PUT /api/v1/uat/cycles/{cycle_id} · **update_cycle** · API-61519d9a6eb8 · [backend/app/modules/uat/routes.py:1732](../../../../backend/app/modules/uat/routes.py#L1732)
- POST /api/v1/uat/cycles/{cycle_id}/activate · **activate_cycle** · API-53760472d0e3 · [backend/app/modules/uat/routes.py:1715](../../../../backend/app/modules/uat/routes.py#L1715)
- GET /api/v1/uat/cycles/{cycle_id}/activity · **uat_cycle_activity** · API-35a77f360238 · [backend/app/modules/uat/reporting_routes.py:183](../../../../backend/app/modules/uat/reporting_routes.py#L183)
- POST /api/v1/uat/cycles/{cycle_id}/bulk-tests · **bulk_update_tests** · API-1460f2f8ecb3 · [backend/app/modules/uat/routes.py:2045](../../../../backend/app/modules/uat/routes.py#L2045)
- GET /api/v1/uat/cycles/{cycle_id}/dashboard · **cycle_dashboard** · API-a9993550a759 · [backend/app/modules/uat/routes.py:1022](../../../../backend/app/modules/uat/routes.py#L1022)
- PUT /api/v1/uat/cycles/{cycle_id}/portal-settings · **update_portal_settings** · API-f89bd7375d79 · [backend/app/modules/uat/routes.py:1851](../../../../backend/app/modules/uat/routes.py#L1851)
- GET /api/v1/uat/cycles/{cycle_id}/results-report · **cycle_results_report** · API-e81b2bbbdd84 · [backend/app/modules/uat/reporting_routes.py:263](../../../../backend/app/modules/uat/reporting_routes.py#L263)
- GET /api/v1/uat/cycles/{cycle_id}/results-report.pdf · **export_cycle_results_pdf** · API-4cb6420afd01 · [backend/app/modules/uat/reporting_routes.py:290](../../../../backend/app/modules/uat/reporting_routes.py#L290)
- GET /api/v1/uat/cycles/{cycle_id}/results-report.xlsx · **export_cycle_results** · API-84808e87a676 · [backend/app/modules/uat/reporting_routes.py:268](../../../../backend/app/modules/uat/reporting_routes.py#L268)
- GET /api/v1/uat/cycles/{cycle_id}/share-links · **list_share_links** · API-fb6428444d13 · [backend/app/modules/uat/share_routes.py:36](../../../../backend/app/modules/uat/share_routes.py#L36)
- POST /api/v1/uat/cycles/{cycle_id}/share-links · **create_share_link** · API-49a300205c50 · [backend/app/modules/uat/share_routes.py:43](../../../../backend/app/modules/uat/share_routes.py#L43)
- POST /api/v1/uat/cycles/{cycle_id}/share-links/{link_id}/revoke · **revoke_share_link** · API-a441010be55a · [backend/app/modules/uat/share_routes.py:60](../../../../backend/app/modules/uat/share_routes.py#L60)
- GET /api/v1/uat/cycles/{cycle_id}/signoff · **get_signoff** · API-91663ee1dc72 · [backend/app/modules/uat/routes.py:1261](../../../../backend/app/modules/uat/routes.py#L1261)
- POST /api/v1/uat/cycles/{cycle_id}/signoff/approve · **approve_signoff** · API-cbf04fda849d · [backend/app/modules/uat/routes.py:1452](../../../../backend/app/modules/uat/routes.py#L1452)
- POST /api/v1/uat/cycles/{cycle_id}/signoff/reject · **reject_signoff** · API-44aa8ff7f6e7 · [backend/app/modules/uat/routes.py:1462](../../../../backend/app/modules/uat/routes.py#L1462)
- POST /api/v1/uat/cycles/{cycle_id}/signoff/request · **request_signoff** · API-b6f8b4418418 · [backend/app/modules/uat/routes.py:1284](../../../../backend/app/modules/uat/routes.py#L1284)
- PUT /api/v1/uat/cycles/{cycle_id}/test-order · **update_cycle_test_order** · API-58a456e50cc6 · [backend/app/modules/uat/routes.py:2209](../../../../backend/app/modules/uat/routes.py#L2209)
- POST /api/v1/uat/cycles/{cycle_id}/tests · **add_cycle_tests** · API-9eb80cd31100 · [backend/app/modules/uat/routes.py:2111](../../../../backend/app/modules/uat/routes.py#L2111)
- GET /api/v1/uat/implementation-progress · **list_progress** · API-8d766469c6d9 · [backend/app/modules/uat/routes.py:2635](../../../../backend/app/modules/uat/routes.py#L2635)
- POST /api/v1/uat/implementation-progress · **create_progress** · API-ff5ddd403ac0 · [backend/app/modules/uat/routes.py:2645](../../../../backend/app/modules/uat/routes.py#L2645)
- PUT /api/v1/uat/implementation-progress/{task_id} · **update_progress** · API-bcfec46a534a · [backend/app/modules/uat/routes.py:2675](../../../../backend/app/modules/uat/routes.py#L2675)
- GET /api/v1/uat/metadata · **metadata** · API-30f0eef97228 · [backend/app/modules/uat/routes.py:344](../../../../backend/app/modules/uat/routes.py#L344)
- GET /api/v1/uat/portfolio · **uat_portfolio** · API-cc558bf91f0c · [backend/app/modules/uat/reporting_routes.py:178](../../../../backend/app/modules/uat/reporting_routes.py#L178)
- GET /api/v1/uat/portfolio.csv · **export_uat_portfolio** · API-36beb52c7c8b · [backend/app/modules/uat/reporting_routes.py:206](../../../../backend/app/modules/uat/reporting_routes.py#L206)
- GET /api/v1/uat/saved-views · **list_uat_views** · API-9ab6aaeac2ff · [backend/app/modules/uat/saved_view_routes.py:44](../../../../backend/app/modules/uat/saved_view_routes.py#L44)
- POST /api/v1/uat/saved-views · **save_uat_view** · API-943cdfd871e8 · [backend/app/modules/uat/saved_view_routes.py:49](../../../../backend/app/modules/uat/saved_view_routes.py#L49)
- DELETE /api/v1/uat/saved-views/{view_id} · **delete_uat_view** · API-ab61d14c42c4 · [backend/app/modules/uat/saved_view_routes.py:64](../../../../backend/app/modules/uat/saved_view_routes.py#L64)
- GET /api/v1/uat/templates · **list_templates** · API-d30d46e34d5d · [backend/app/modules/uat/routes.py:738](../../../../backend/app/modules/uat/routes.py#L738)
- POST /api/v1/uat/templates · **create_template** · API-1d3090b658ba · [backend/app/modules/uat/routes.py:748](../../../../backend/app/modules/uat/routes.py#L748)
- POST /api/v1/uat/templates/import · **import_checklists** · API-cb7ea3a7c8be · [backend/app/modules/uat/import_routes.py:241](../../../../backend/app/modules/uat/import_routes.py#L241)
- GET /api/v1/uat/templates/import-template.xlsx · **download_import_template** · API-6e6cd3c66993 · [backend/app/modules/uat/import_routes.py:43](../../../../backend/app/modules/uat/import_routes.py#L43)
- PUT /api/v1/uat/templates/{template_id} · **update_template** · API-22d10206633f · [backend/app/modules/uat/routes.py:768](../../../../backend/app/modules/uat/routes.py#L768)
- POST /api/v1/uat/templates/{template_id}/archive · **archive_template** · API-d281d167a95e · [backend/app/modules/uat/routes.py:880](../../../../backend/app/modules/uat/routes.py#L880)
- POST /api/v1/uat/templates/{template_id}/duplicate · **duplicate_template** · API-6dfea0b12efa · [backend/app/modules/uat/routes.py:813](../../../../backend/app/modules/uat/routes.py#L813)
- GET /api/v1/uat/templates/{template_id}/export.xlsx · **export_checklist** · API-b4bd8c4abb29 · [backend/app/modules/uat/import_routes.py:140](../../../../backend/app/modules/uat/import_routes.py#L140)
- POST /api/v1/uat/templates/{template_id}/versions · **create_template_version** · API-0bb9026fc8e7 · [backend/app/modules/uat/routes.py:790](../../../../backend/app/modules/uat/routes.py#L790)
- GET /api/v1/uat/test-cases · **list_cases** · API-12b66ade0a25 · [backend/app/modules/uat/routes.py:382](../../../../backend/app/modules/uat/routes.py#L382)
- POST /api/v1/uat/test-cases · **create_case** · API-db16adf49f40 · [backend/app/modules/uat/routes.py:391](../../../../backend/app/modules/uat/routes.py#L391)
- POST /api/v1/uat/test-cases/import · **import_test_cases** · API-53e0610d5ca6 · [backend/app/modules/uat/import_routes.py:180](../../../../backend/app/modules/uat/import_routes.py#L180)
- DELETE /api/v1/uat/test-cases/{case_id} · **remove_case** · API-5d5a9f20d810 · [backend/app/modules/uat/routes.py:449](../../../../backend/app/modules/uat/routes.py#L449)
- PUT /api/v1/uat/test-cases/{case_id} · **update_case** · API-b8ca01df5a0e · [backend/app/modules/uat/routes.py:408](../../../../backend/app/modules/uat/routes.py#L408)
- POST /api/v1/uat/test-cases/{case_id}/archive · **archive_case** · API-7b4316353eef · [backend/app/modules/uat/routes.py:434](../../../../backend/app/modules/uat/routes.py#L434)
- POST /api/v1/uat/test-cases/{case_id}/duplicate · **duplicate_case** · API-3b23d979767f · [backend/app/modules/uat/routes.py:480](../../../../backend/app/modules/uat/routes.py#L480)

## Data ownership and dependencies

- Tables: DB-uat_test_cases, DB-uat_test_case_steps, DB-uat_checklist_categories, DB-uat_checklist_templates, DB-uat_checklist_template_clients, DB-uat_checklist_versions, DB-uat_checklist_version_items, DB-uat_cycles, DB-uat_cycle_participants, DB-uat_cycle_tests, DB-uat_test_attempts, DB-uat_defect_links, DB-uat_signoffs, DB-uat_client_signoffs, DB-uat_comments, DB-uat_evidence, DB-uat_share_links, DB-uat_saved_views, DB-deployment_plans, DB-deployment_plan_products, DB-deployment_steps, DB-deployment_comments, DB-deployment_issues, DB-deployment_issue_root_causes, DB-deployment_issue_resolution_services, DB-deployment_issue_transitions, DB-deployment_share_links, DB-deployment_issue_evidence, DB-deployment_documents, DB-uat_implementation_progress
- Imports from: MOD-clients, MOD-contracts, MOD-iam, MOD-knowledge_base, MOD-notifications, MOD-service_management, MOD-tickets
- Imported by: MOD-client_portal, MOD-clients, MOD-escalations, MOD-iam, MOD-platform, MOD-reports, MOD-service_management, MOD-tickets

## Source index

- [backend/app/modules/uat/__init__.py](../../../../backend/app/modules/uat/__init__.py)
- [backend/app/modules/uat/collaboration_routes.py](../../../../backend/app/modules/uat/collaboration_routes.py)
- [backend/app/modules/uat/deployment_routes.py](../../../../backend/app/modules/uat/deployment_routes.py)
- [backend/app/modules/uat/deployment_ticket_sync.py](../../../../backend/app/modules/uat/deployment_ticket_sync.py)
- [backend/app/modules/uat/evidence.py](../../../../backend/app/modules/uat/evidence.py)
- [backend/app/modules/uat/import_routes.py](../../../../backend/app/modules/uat/import_routes.py)
- [backend/app/modules/uat/models.py](../../../../backend/app/modules/uat/models.py)
- [backend/app/modules/uat/portal_routes.py](../../../../backend/app/modules/uat/portal_routes.py)
- [backend/app/modules/uat/reporting_routes.py](../../../../backend/app/modules/uat/reporting_routes.py)
- [backend/app/modules/uat/routes.py](../../../../backend/app/modules/uat/routes.py)
- [backend/app/modules/uat/saved_view_routes.py](../../../../backend/app/modules/uat/saved_view_routes.py)
- [backend/app/modules/uat/service.py](../../../../backend/app/modules/uat/service.py)
- [backend/app/modules/uat/share_routes.py](../../../../backend/app/modules/uat/share_routes.py)

Runtime enablement, object-level access, transitive side effects and deployment-specific behavior still require verification.

## Cross-references

- Route-derived feature candidates: 114. Review handler declarations before grouping them into user-facing features.
- Handler permission literals: uat.cycle.manage, uat.library.manage, uat.portal.comment, uat.portal.create_ticket, uat.portal.evidence, uat.portal.execute, uat.portal.signoff, uat.portal.view, uat.progress.manage, uat.progress.view, uat.signoff.approve, uat.signoff.reject, uat.signoff.request, uat.test.execute, uat.view
- Browser consumers linked by request template: [frontend/src/pages/DeploymentTracker.tsx](../../../../frontend/src/pages/DeploymentTracker.tsx), [frontend/src/pages/PortalUatActivity.tsx](../../../../frontend/src/pages/PortalUatActivity.tsx), [frontend/src/pages/PortalUatPage.tsx](../../../../frontend/src/pages/PortalUatPage.tsx), [frontend/src/pages/PublicDeploymentTrackingPage.tsx](../../../../frontend/src/pages/PublicDeploymentTrackingPage.tsx), [frontend/src/pages/PublicUatTrackingPage.tsx](../../../../frontend/src/pages/PublicUatTrackingPage.tsx), [frontend/src/pages/UatActivityPanel.tsx](../../../../frontend/src/pages/UatActivityPanel.tsx), [frontend/src/pages/UatBulkPanel.tsx](../../../../frontend/src/pages/UatBulkPanel.tsx), [frontend/src/pages/UatChecklistBuilder.tsx](../../../../frontend/src/pages/UatChecklistBuilder.tsx), [frontend/src/pages/UatCycleEditor.tsx](../../../../frontend/src/pages/UatCycleEditor.tsx), [frontend/src/pages/UatCycleReview.tsx](../../../../frontend/src/pages/UatCycleReview.tsx), [frontend/src/pages/UatCycleWizard.tsx](../../../../frontend/src/pages/UatCycleWizard.tsx), [frontend/src/pages/UatImportPanel.tsx](../../../../frontend/src/pages/UatImportPanel.tsx), [frontend/src/pages/UatPage.tsx](../../../../frontend/src/pages/UatPage.tsx), [frontend/src/pages/UatPortalSettings.tsx](../../../../frontend/src/pages/UatPortalSettings.tsx), [frontend/src/pages/UatPortfolioPanel.tsx](../../../../frontend/src/pages/UatPortfolioPanel.tsx), [frontend/src/pages/UatResultsReport.tsx](../../../../frontend/src/pages/UatResultsReport.tsx), [frontend/src/pages/UatSharePanel.tsx](../../../../frontend/src/pages/UatSharePanel.tsx), [frontend/src/pages/UatSignoffPanel.tsx](../../../../frontend/src/pages/UatSignoffPanel.tsx), [frontend/src/pages/UatTicketEvidencePanel.tsx](../../../../frontend/src/pages/UatTicketEvidencePanel.tsx)
- Selected workflow traces: No detailed trace in this checkpoint.
- Test filename matches for review: No direct name match. This is not a coverage result.

## Mapped table sources

| Entity | Columns | Importing modules | Model evidence |
| --- | --- | --- | --- |
| DB-deployment_comments | 7 | MOD-uat | [backend/app/modules/uat/models.py:432](../../../../backend/app/modules/uat/models.py#L432) |
| DB-deployment_documents | 10 | MOD-uat | [backend/app/modules/uat/models.py:582](../../../../backend/app/modules/uat/models.py#L582) |
| DB-deployment_issue_evidence | 13 | MOD-uat | [backend/app/modules/uat/models.py:561](../../../../backend/app/modules/uat/models.py#L561) |
| DB-deployment_issue_resolution_services | 4 | MOD-uat | [backend/app/modules/uat/models.py:515](../../../../backend/app/modules/uat/models.py#L515) |
| DB-deployment_issue_root_causes | 4 | MOD-uat | [backend/app/modules/uat/models.py:503](../../../../backend/app/modules/uat/models.py#L503) |
| DB-deployment_issue_transitions | 9 | MOD-uat | [backend/app/modules/uat/models.py:527](../../../../backend/app/modules/uat/models.py#L527) |
| DB-deployment_issues | 39 | MOD-uat | [backend/app/modules/uat/models.py:445](../../../../backend/app/modules/uat/models.py#L445) |
| DB-deployment_plan_products | 6 | MOD-uat | [backend/app/modules/uat/models.py:390](../../../../backend/app/modules/uat/models.py#L390) |
| DB-deployment_plans | 23 | MOD-client_portal, MOD-clients, MOD-reports, MOD-uat | [backend/app/modules/uat/models.py:361](../../../../backend/app/modules/uat/models.py#L361) |
| DB-deployment_share_links | 7 | MOD-uat | [backend/app/modules/uat/models.py:546](../../../../backend/app/modules/uat/models.py#L546) |
| DB-deployment_steps | 15 | MOD-clients, MOD-uat | [backend/app/modules/uat/models.py:408](../../../../backend/app/modules/uat/models.py#L408) |
| DB-uat_checklist_categories | 4 | MOD-uat | [backend/app/modules/uat/models.py:60](../../../../backend/app/modules/uat/models.py#L60) |
| DB-uat_checklist_template_clients | 3 | MOD-uat | [backend/app/modules/uat/models.py:92](../../../../backend/app/modules/uat/models.py#L92) |
| DB-uat_checklist_templates | 14 | MOD-uat | [backend/app/modules/uat/models.py:69](../../../../backend/app/modules/uat/models.py#L69) |
| DB-uat_checklist_version_items | 6 | MOD-uat | [backend/app/modules/uat/models.py:116](../../../../backend/app/modules/uat/models.py#L116) |
| DB-uat_checklist_versions | 5 | MOD-uat | [backend/app/modules/uat/models.py:103](../../../../backend/app/modules/uat/models.py#L103) |
| DB-uat_client_signoffs | 8 | MOD-uat | [backend/app/modules/uat/models.py:291](../../../../backend/app/modules/uat/models.py#L291) |
| DB-uat_comments | 6 | MOD-uat | [backend/app/modules/uat/models.py:305](../../../../backend/app/modules/uat/models.py#L305) |
| DB-uat_cycle_participants | 5 | MOD-uat | [backend/app/modules/uat/models.py:168](../../../../backend/app/modules/uat/models.py#L168) |
| DB-uat_cycle_tests | 22 | MOD-clients, MOD-service_management, MOD-tickets, MOD-uat | [backend/app/modules/uat/models.py:179](../../../../backend/app/modules/uat/models.py#L179) |
| DB-uat_cycles | 30 | MOD-client_portal, MOD-clients, MOD-reports, MOD-service_management, MOD-uat | [backend/app/modules/uat/models.py:130](../../../../backend/app/modules/uat/models.py#L130) |
| DB-uat_defect_links | 10 | MOD-tickets, MOD-uat | [backend/app/modules/uat/models.py:243](../../../../backend/app/modules/uat/models.py#L243) |
| DB-uat_evidence | 10 | MOD-uat | [backend/app/modules/uat/models.py:319](../../../../backend/app/modules/uat/models.py#L319) |
| DB-uat_implementation_progress | 11 | MOD-iam, MOD-uat | [backend/app/modules/uat/models.py:600](../../../../backend/app/modules/uat/models.py#L600) |
| DB-uat_saved_views | 5 | MOD-uat | [backend/app/modules/uat/models.py:350](../../../../backend/app/modules/uat/models.py#L350) |
| DB-uat_share_links | 7 | MOD-uat | [backend/app/modules/uat/models.py:337](../../../../backend/app/modules/uat/models.py#L337) |
| DB-uat_signoffs | 12 | MOD-uat | [backend/app/modules/uat/models.py:264](../../../../backend/app/modules/uat/models.py#L264) |
| DB-uat_test_attempts | 15 | MOD-clients, MOD-uat | [backend/app/modules/uat/models.py:220](../../../../backend/app/modules/uat/models.py#L220) |
| DB-uat_test_case_steps | 5 | MOD-uat | [backend/app/modules/uat/models.py:47](../../../../backend/app/modules/uat/models.py#L47) |
| DB-uat_test_cases | 16 | MOD-uat | [backend/app/modules/uat/models.py:24](../../../../backend/app/modules/uat/models.py#L24) |
