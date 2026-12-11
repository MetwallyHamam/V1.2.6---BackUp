# Source action inventory

This static route index lists declared API actions with source locations and router prefixes. Router-level, alias-based and handler-body authorization and validation also apply. A route declaration is not evidence of an exposed button or a tested action. See the domain documents for traced business actions and source names. Runtime verification: pending for every entry.

```text
backend/app/modules/project_handovers\routes.py:37:router = APIRouter(prefix="/project-handovers", tags=["project-handovers"])
backend/app/modules/project_handovers\routes.py:44:@router.get("/options/clients")
backend/app/modules/project_handovers\routes.py:58:@router.get("/options/engineers")
backend/app/modules/project_handovers\routes.py:66:@router.get("/options/products")
backend/app/modules/project_handovers\routes.py:74:@router.get("/options/scope-catalog")
backend/app/modules/project_handovers\routes.py:88:@router.get("/options/templates/{template_id}/scope")
backend/app/modules/project_handovers\routes.py:97:@router.get("/onboarding/options")
backend/app/modules/project_handovers\routes.py:114:@router.post("/onboard-client", status_code=201)
backend/app/modules/project_handovers\routes.py:135:@router.post("/clients/{client_id}/contacts", status_code=201)
backend/app/modules/project_handovers\routes.py:145:@router.post("/clients/{client_id}/access", status_code=201)
backend/app/modules/project_handovers\routes.py:223:@router.get("", response_model=list[HandoverRead])
backend/app/modules/project_handovers\routes.py:232:@router.get("/project-managers/options", response_model=list[ProjectManagerRead])
backend/app/modules/project_handovers\routes.py:237:@router.post("/project-managers", response_model=ProjectManagerRead, status_code=201)
backend/app/modules/project_handovers\routes.py:244:@router.post("", response_model=HandoverRead, status_code=201)
backend/app/modules/project_handovers\routes.py:275:@router.patch("/{handover_id}", response_model=HandoverRead)
backend/app/modules/project_handovers\routes.py:320:@router.get("/{handover_id}", response_model=HandoverRead)
backend/app/modules/project_handovers\routes.py:328:@router.post("/{handover_id}/comments", response_model=HandoverRead)
backend/app/modules/project_handovers\routes.py:335:@router.post("/{handover_id}/documents",response_model=HandoverRead)
backend/app/modules/project_handovers\routes.py:342:@router.get("/{handover_id}/documents/{document_id}/download")
backend/app/modules/uat\collaboration_routes.py:25:internal_router = APIRouter(prefix="/uat", tags=["uat collaboration"])
backend/app/modules/uat\collaboration_routes.py:26:portal_router = APIRouter(prefix="/portal/uat", tags=["client portal uat collaboration"])
backend/app/modules/uat\collaboration_routes.py:27:ticket_router = APIRouter(prefix="/tickets", tags=["ticket uat evidence"])
backend/app/modules/uat\collaboration_routes.py:63:@internal_router.get("/cycle-tests/{test_id}/comments")
backend/app/modules/uat\collaboration_routes.py:69:@internal_router.post("/cycle-tests/{test_id}/comments", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\collaboration_routes.py:84:@portal_router.get("/tests/{test_id}/comments")
backend/app/modules/uat\collaboration_routes.py:92:@portal_router.post("/tests/{test_id}/comments", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\collaboration_routes.py:113:@internal_router.get("/cycle-tests/{test_id}/attempts/{attempt_id}/evidence")
backend/app/modules/uat\collaboration_routes.py:120:@portal_router.get("/tests/{test_id}/attempts/{attempt_id}/evidence")
backend/app/modules/uat\collaboration_routes.py:147:@internal_router.post("/cycle-tests/{test_id}/attempts/{attempt_id}/evidence", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\collaboration_routes.py:160:@portal_router.post("/tests/{test_id}/attempts/{attempt_id}/evidence", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\collaboration_routes.py:183:@internal_router.get("/cycle-tests/{test_id}/evidence/{evidence_id}/download")
backend/app/modules/uat\collaboration_routes.py:190:@portal_router.get("/tests/{test_id}/evidence/{evidence_id}/download")
backend/app/modules/uat\collaboration_routes.py:212:@ticket_router.get("/{ticket_id}/uat-evidence")
backend/app/modules/uat\collaboration_routes.py:217:@ticket_router.get("/{ticket_id}/uat-evidence/{evidence_id}/download")
backend/app/modules/entitlements\routes.py:33:router = APIRouter(prefix="/entitlement-approvals", tags=["entitlement approvals"])
backend/app/modules/entitlements\routes.py:49:@router.post("", response_model=ApprovalRead, status_code=201)
backend/app/modules/entitlements\routes.py:93:@router.get("", response_model=list[ApprovalRead])
backend/app/modules/entitlements\routes.py:107:@router.post("/{approval_id}/decision", response_model=ApprovalRead)
backend/app/modules/entitlements\routes.py:168:@router.post("/{approval_id}/consume", response_model=ApprovalRead)
backend/app/modules/entitlements\routes.py:184:@router.post("/{approval_id}/revoke", response_model=ApprovalRead)
backend/app/modules/entitlements\routes.py:197:@router.post("/expire-overdue")
backend/app/modules/entitlements\routes.py:211:@router.post("/{approval_id}/reminder", response_model=ApprovalRead)
backend/app/modules/entitlements\routes.py:257:@router.get("/groups", response_model=list[ApprovalGroupRead])
backend/app/modules/entitlements\routes.py:270:@router.post("/groups", response_model=ApprovalGroupRead, status_code=201)
backend/app/modules/uat\deployment_routes.py:82:router = APIRouter(prefix="/deployments", tags=["deployment tracking"])
backend/app/modules/uat\deployment_routes.py:83:portal_router = APIRouter(prefix="/portal/deployments", tags=["client portal deployment tracking"])
backend/app/modules/uat\deployment_routes.py:84:public_router = APIRouter(prefix="/public/deployment-shares", tags=["public deployment tracking"])
backend/app/modules/uat\deployment_routes.py:854:@router.get("/{plan_id}/issue-options")
backend/app/modules/uat\deployment_routes.py:1047:@router.get("")
backend/app/modules/uat\deployment_routes.py:1057:@router.post("", status_code=201)
backend/app/modules/uat\deployment_routes.py:1108:@router.put("/{plan_id}")
backend/app/modules/uat\deployment_routes.py:1146:@router.put("/{plan_id}/status")
backend/app/modules/uat\deployment_routes.py:1161:@router.put("/steps/{step_id}/status")
backend/app/modules/uat\deployment_routes.py:1188:@router.post("/{plan_id}/comments", status_code=201)
backend/app/modules/uat\deployment_routes.py:1201:@router.post("/{plan_id}/issues", status_code=201)
backend/app/modules/uat\deployment_routes.py:1406:@router.put("/issues/{issue_id}")
backend/app/modules/uat\deployment_routes.py:1837:@router.post("/{plan_id}/documents", status_code=201)
backend/app/modules/uat\deployment_routes.py:1850:@router.get("/{plan_id}/documents/{document_id}/download")
backend/app/modules/uat\deployment_routes.py:1867:@router.post("/issues/{issue_id}/evidence/files", status_code=201)
backend/app/modules/uat\deployment_routes.py:1880:@router.post("/issues/{issue_id}/evidence/links", status_code=201)
backend/app/modules/uat\deployment_routes.py:1892:@router.get("/issues/{issue_id}/evidence/{evidence_id}/download")
backend/app/modules/uat\deployment_routes.py:1909:@router.post("/{plan_id}/finalize")
backend/app/modules/uat\deployment_routes.py:2636:@router.get("/{plan_id}/report.pdf")
backend/app/modules/uat\deployment_routes.py:2650:@router.get("/{plan_id}/report.docx")
backend/app/modules/uat\deployment_routes.py:2664:@router.get("/{plan_id}/share-links")
backend/app/modules/uat\deployment_routes.py:2681:@router.post("/{plan_id}/share-links", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\deployment_routes.py:2712:@router.post("/{plan_id}/share-links/{link_id}/revoke")
backend/app/modules/uat\deployment_routes.py:2736:@public_router.get("/{token}")
backend/app/modules/uat\deployment_routes.py:2767:@portal_router.get("")
backend/app/modules/uat\deployment_routes.py:2782:@portal_router.get("/{plan_id}")
backend/app/modules/uat\deployment_routes.py:2791:@portal_router.get("/{plan_id}/report.pdf")
backend/app/modules/uat\deployment_routes.py:2807:@portal_router.get("/{plan_id}/report.docx")
backend/app/modules/uat\deployment_routes.py:2823:@portal_router.post("/{plan_id}/comments", status_code=201)
backend/app/modules/uat\deployment_routes.py:2837:@portal_router.post("/{plan_id}/issues", status_code=201)
backend/app/modules/uat\deployment_routes.py:2898:@portal_router.post("/{plan_id}/documents", status_code=201)
backend/app/modules/uat\deployment_routes.py:2911:@portal_router.get("/{plan_id}/documents/{document_id}/download")
backend/app/modules/uat\deployment_routes.py:2929:@portal_router.post("/issues/{issue_id}/evidence/files", status_code=201)
backend/app/modules/uat\deployment_routes.py:2943:@portal_router.post("/issues/{issue_id}/evidence/links", status_code=201)
backend/app/modules/uat\deployment_routes.py:2956:@portal_router.get("/issues/{issue_id}/evidence/{evidence_id}/download")
backend/app/modules/projects\analytics_routes.py:29:router = APIRouter(prefix="/project-analytics", tags=["project-analytics"])
backend/app/modules/projects\analytics_routes.py:60:@router.get("/options/{domain}", response_model=AnalyticsOptionsRead)
backend/app/modules/projects\analytics_routes.py:69:@router.get("/support-readiness/queue", response_model=SupportReadinessQueueRead)
backend/app/modules/projects\analytics_routes.py:98:@router.get("/executive/portfolio", response_model=ExecutivePortfolioRead)
backend/app/modules/projects\analytics_routes.py:127:@router.get("/projections/{domain}", response_model=AnalyticsProjectionRead)
backend/app/modules/projects\analytics_routes.py:160:@router.get("/projections/kpi/{code}/drilldown", response_model=KpiDrilldownRead)
backend/app/modules/projects\analytics_routes.py:193:@router.get("/kpi-dictionary", response_model=list[ProjectKpiDefinitionRead])
backend/app/modules/projects\analytics_routes.py:208:@router.get("/kpi-dictionary/{code}", response_model=ProjectKpiDefinitionRead)
backend/app/modules/projects\analytics_routes.py:222:@router.get("/scope-policy", response_model=AnalyticsScopePolicyRead)
backend/app/modules/contracts\routes.py:134:router = APIRouter(tags=["contracts and SLA"])
backend/app/modules/contracts\routes.py:238:@router.get("/contracts/notification-settings", response_model=ContractExpirationNotificationSettings)
backend/app/modules/contracts\routes.py:246:@router.put("/contracts/notification-settings", response_model=ContractExpirationNotificationSettings)
backend/app/modules/contracts\routes.py:295:@router.get("/contracts/notification-recipient-options")
backend/app/modules/contracts\routes.py:314:@router.get(
backend/app/modules/contracts\routes.py:353:@router.get("/contracts/options/approval-groups")
backend/app/modules/contracts\routes.py:371:@router.get("/contracts/{contract_id}/contacts", response_model=list[ContactRead])
backend/app/modules/contracts\routes.py:387:@router.get("/contracts/{contract_id}/branches", response_model=list[BranchRead])
backend/app/modules/contracts\routes.py:516:@router.get("/contract-template-types", response_model=list[ContractTemplateTypeRead])
backend/app/modules/contracts\routes.py:528:@router.post("/contract-template-types", response_model=ContractTemplateTypeRead, status_code=201)
backend/app/modules/contracts\routes.py:554:@router.patch("/contract-template-types/{type_id}", response_model=ContractTemplateTypeRead)
backend/app/modules/contracts\routes.py:582:@router.delete("/contract-template-types/{type_id}", status_code=204)
backend/app/modules/contracts\routes.py:609:@router.get("/contract-templates", response_model=list[ContractTemplateRead])
backend/app/modules/contracts\routes.py:623:@router.post("/contract-templates", response_model=ContractTemplateRead, status_code=201)
backend/app/modules/contracts\routes.py:666:@router.patch("/contract-templates/{template_id}", response_model=ContractTemplateRead)
backend/app/modules/contracts\routes.py:702:@router.post(
backend/app/modules/contracts\routes.py:775:@router.post("/contract-templates/{template_id}/make-default", response_model=ContractTemplateRead)
backend/app/modules/contracts\routes.py:800:@router.post("/contract-templates/{template_id}/preview", response_model=ContractTemplatePreview)
backend/app/modules/contracts\routes.py:814:@router.get("/contract-types", response_model=list[ContractTypeRead])
backend/app/modules/contracts\routes.py:833:@router.get("/contract-types/{type_id}/clients", response_model=ContractTypeClientPage)
backend/app/modules/contracts\routes.py:875:@router.post("/contract-types", response_model=ContractTypeRead, status_code=201)
backend/app/modules/contracts\routes.py:908:@router.put("/contract-types/{type_id}", response_model=ContractTypeRead)
backend/app/modules/contracts\routes.py:958:@router.get(
backend/app/modules/contracts\routes.py:1040:@router.get("/sla-policies", response_model=list[SlaPolicyRead])
backend/app/modules/contracts\routes.py:1052:@router.get("/sla-policies/{policy_id}/usage")
backend/app/modules/contracts\routes.py:1074:@router.post("/sla-policies", response_model=SlaPolicyRead, status_code=201)
backend/app/modules/contracts\routes.py:1125:@router.post("/sla-policies/presets/l1-l4", response_model=SlaPolicyRead, status_code=201)
backend/app/modules/contracts\routes.py:1185:@router.put("/sla-policies/{policy_id}", response_model=SlaPolicyRead)
backend/app/modules/contracts\routes.py:1223:@router.delete("/sla-policies/{policy_id}", status_code=204)
backend/app/modules/contracts\routes.py:1257:@router.post("/sla-policies/{policy_id}/targets", response_model=SlaTargetRead, status_code=201)
backend/app/modules/contracts\routes.py:1298:@router.delete("/sla-policies/{policy_id}/targets/{target_id}", status_code=204)
backend/app/modules/contracts\routes.py:1336:@router.get("/sla-policies/{policy_id}/versions", response_model=list[SlaPolicyVersionRead])
backend/app/modules/contracts\routes.py:1353:@router.post(
backend/app/modules/contracts\routes.py:1580:@router.get("/contracts", response_model=list[ContractRead])
backend/app/modules/contracts\routes.py:1638:@router.get("/contracts/renewals/upcoming", response_model=list[ContractRead])
backend/app/modules/contracts\routes.py:1663:@router.post("/contracts/renewals/notify")
backend/app/modules/contracts\routes.py:1713:@router.post("/contracts", response_model=ContractRead, status_code=status.HTTP_201_CREATED)
backend/app/modules/contracts\routes.py:1881:@router.post("/clients/onboard", response_model=ClientOnboardingRead, status_code=201)
backend/app/modules/contracts\routes.py:1985:@router.post(
backend/app/modules/contracts\routes.py:2018:@router.post(
backend/app/modules/contracts\routes.py:2097:@router.post("/contracts/{contract_id}/template-preview", response_model=ContractTemplatePreview)
backend/app/modules/contracts\routes.py:2112:@router.post("/contracts/{contract_id}/apply-template", response_model=ContractRead)
backend/app/modules/contracts\routes.py:2238:@router.get("/contracts/{contract_id}", response_model=ContractRead)
backend/app/modules/contracts\routes.py:2253:@router.get("/contracts/{contract_id}/clients/page")
backend/app/modules/contracts\routes.py:2294:@router.get("/contracts/{contract_id}/clients", response_model=list[ClientRead])
backend/app/modules/contracts\routes.py:2334:@router.post(
backend/app/modules/contracts\routes.py:2368:@router.post("/contracts/{contract_id}/client-selection/apply", response_model=ContractRead)
backend/app/modules/contracts\routes.py:2407:@router.patch("/contracts/{contract_id}", response_model=ContractRead)
backend/app/modules/contracts\routes.py:2474:@router.delete("/contracts/{contract_id}", status_code=204)
backend/app/modules/contracts\routes.py:2520:@router.get("/contracts/{contract_id}/coverage", response_model=list[ContractCoverageRead])
backend/app/modules/contracts\routes.py:2539:@router.get("/contracts/{contract_id}/usage", response_model=ContractUsageRead)
backend/app/modules/contracts\routes.py:2552:@router.post(
backend/app/modules/contracts\routes.py:2620:@router.get(
backend/app/modules/contracts\routes.py:2644:@router.post(
backend/app/modules/contracts\routes.py:2719:@router.post(
backend/app/modules/contracts\routes.py:2903:@router.delete("/contracts/{contract_id}/coverage/{coverage_id}", status_code=204)
backend/app/modules/contracts\routes.py:2921:@router.post("/contracts/{contract_id}/coverage/retire-batch", status_code=204)
backend/app/modules/contracts\routes.py:2969:@router.get("/contracts/{contract_id}/renewal-owners")
backend/app/modules/contracts\routes.py:2988:@router.get(
backend/app/modules/contracts\routes.py:3010:@router.post(
backend/app/modules/contracts\routes.py:3111:@router.put(
backend/app/modules/contracts\routes.py:3161:@router.get("/contracts/lifecycle/board")
backend/app/modules/contracts\routes.py:3301:@router.post("/contracts/{contract_id}/lifecycle-transition")
backend/app/modules/contracts\routes.py:3375:@router.get("/contracts/{contract_id}/documents", response_model=list[ContractDocumentRead])
backend/app/modules/contracts\routes.py:3394:@router.post(
backend/app/modules/contracts\routes.py:3435:@router.get("/contracts/{contract_id}/documents/{document_id}/download")
backend/app/modules/contracts\routes.py:3457:@router.delete("/contracts/{contract_id}/documents/{document_id}", status_code=204)
backend/app/modules/contracts\routes.py:3487:@router.get("/entitlements/check", response_model=EntitlementCheckRead)
backend/app/modules/contracts\routes.py:3524:@router.get("/entitlements/candidates", response_model=list[EntitlementCandidateRead])
backend/app/modules/contracts\routes.py:3590:@router.get("/business-calendars", response_model=list[CalendarRead])
backend/app/modules/contracts\routes.py:3598:@router.get("/business-calendars/{calendar_id}/schedule", response_model=CalendarScheduleRead)
backend/app/modules/contracts\routes.py:3623:@router.put("/business-calendars/{calendar_id}/schedule", response_model=CalendarScheduleRead)
backend/app/modules/contracts\routes.py:3666:@router.get("/contracts/{contract_id}/sla/coverage-preview")
backend/app/modules/contracts\routes.py:3710:@router.get("/contracts/{contract_id}/sla", response_model=ContractSlaRead | None)
backend/app/modules/contracts\routes.py:3742:@router.put("/contracts/{contract_id}/sla", response_model=ContractSlaRead)
backend/app/modules/contracts\routes.py:3807:@router.delete("/contracts/{contract_id}/sla", status_code=204)
backend/app/modules/contracts\routes.py:3829:@router.post("/contracts/{contract_id}/sla/targets", response_model=SlaTargetRead, status_code=201)
backend/app/modules/contracts\routes.py:3913:@router.post(
backend/app/modules/contracts\routes.py:4018:@router.delete("/contracts/{contract_id}/sla/targets/{target_id}", status_code=204)
backend/app/modules/contracts\routes.py:4091:@router.get("/tickets/{ticket_id}/sla", response_model=list[SlaClockRead])
backend/app/modules/contracts\routes.py:4114:@router.get(
backend/app/modules/contracts\routes.py:4131:@router.get("/sla/shadow-comparisons", response_model=list[SlaShadowComparisonRead])
backend/app/modules/uat\import_routes.py:33:router = APIRouter(prefix="/uat", tags=["uat import"])
backend/app/modules/uat\import_routes.py:43:@router.get("/templates/import-template.xlsx")
backend/app/modules/uat\import_routes.py:140:@router.get("/templates/{template_id}/export.xlsx")
backend/app/modules/uat\import_routes.py:180:@router.post("/test-cases/import", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\import_routes.py:241:@router.post("/templates/import", status_code=status.HTTP_201_CREATED)
backend/app/modules/projects\execution_routes.py:51:router = APIRouter(tags=["project execution"])
backend/app/modules/projects\execution_routes.py:236:@router.get("/projects/{project_id}/tasks")
backend/app/modules/projects\execution_routes.py:272:@router.get("/projects/{project_id}/task-dependencies")
backend/app/modules/projects\execution_routes.py:291:@router.get("/project-tasks/my-work")
backend/app/modules/projects\execution_routes.py:309:@router.get("/project-tasks/team-delivery")
backend/app/modules/projects\execution_routes.py:354:@router.get("/project-tasks/capacity-plan")
backend/app/modules/projects\execution_routes.py:462:@router.get("/projects/{project_id}/delivery-owner-options")
backend/app/modules/projects\execution_routes.py:471:@router.put("/project-tasks/{task_id}/owner")
backend/app/modules/projects\execution_routes.py:524:@router.get("/projects/{project_id}/delivery-submission")
backend/app/modules/projects\execution_routes.py:562:@router.get("/projects/{project_id}/delivery-readiness")
backend/app/modules/projects\execution_routes.py:581:@router.post("/projects/{project_id}/delivery-submission", status_code=201)
backend/app/modules/projects\execution_routes.py:620:@router.get("/project-tasks/delivery-attention")
backend/app/modules/projects\execution_routes.py:644:@router.post("/projects/{project_id}/tasks", status_code=status.HTTP_201_CREATED)
backend/app/modules/projects\execution_routes.py:654:@router.post("/projects/{project_id}/unplanned-work", status_code=status.HTTP_201_CREATED)
backend/app/modules/projects\execution_routes.py:664:@router.post("/project-tasks/{task_id}/approve-unplanned")
backend/app/modules/projects\execution_routes.py:696:@router.post("/project-tasks/{task_id}/actions/{action}")
backend/app/modules/projects\execution_routes.py:760:@router.post("/project-tasks/{task_id}/work-logs", status_code=201)
backend/app/modules/projects\execution_routes.py:791:@router.post("/project-tasks/{task_id}/timer/start", status_code=201)
backend/app/modules/projects\execution_routes.py:825:@router.post("/project-tasks/{task_id}/timer/stop")
backend/app/modules/projects\execution_routes.py:858:@router.post("/project-tasks/{task_id}/blockers", status_code=201)
backend/app/modules/projects\execution_routes.py:877:@router.post("/project-task-blockers/{blocker_id}/resolve")
backend/app/modules/projects\execution_routes.py:908:@router.post("/project-tasks/{task_id}/evidence", status_code=201)
backend/app/modules/projects\execution_routes.py:933:@router.post("/project-tasks/{task_id}/reviews", status_code=201)
backend/app/modules/clients\routes.py:118:router = APIRouter(prefix="/clients", tags=["clients"])
backend/app/modules/clients\routes.py:119:catalog_router = APIRouter(tags=["CRM catalogs"])
backend/app/modules/clients\routes.py:161:@catalog_router.get("/countries", response_model=list[CountryRead])
backend/app/modules/clients\routes.py:173:@catalog_router.post("/countries", response_model=CountryRead, status_code=201)
backend/app/modules/clients\routes.py:204:@catalog_router.patch("/countries/{country_id}", response_model=CountryRead)
backend/app/modules/clients\routes.py:221:@catalog_router.get("/cities", response_model=list[CityRead])
backend/app/modules/clients\routes.py:236:@catalog_router.post("/cities", response_model=CityRead, status_code=201)
backend/app/modules/clients\routes.py:256:@catalog_router.patch("/cities/{city_id}", response_model=CityRead)
backend/app/modules/clients\routes.py:273:@catalog_router.get("/client-locations", response_model=list[ClientLocationRead])
backend/app/modules/clients\routes.py:285:@router.get("/{client_id}/locations", response_model=list[ClientLocationRead])
backend/app/modules/clients\routes.py:298:@router.post("/{client_id}/locations", response_model=ClientLocationRead, status_code=201)
backend/app/modules/clients\routes.py:373:@router.get("", response_model=list[ClientRead])
backend/app/modules/clients\routes.py:398:@router.get("/search-page", response_model=ClientPageRead)
backend/app/modules/clients\routes.py:442:@router.post("/bulk-assign-country", response_model=ClientBulkCountryAssignResult)
backend/app/modules/clients\routes.py:473:@router.get("/metrics/inactive")
backend/app/modules/clients\routes.py:491:@router.get("/ticket-options", response_model=list[ClientTicketOptionRead])
backend/app/modules/clients\routes.py:539:@router.post("", response_model=ClientRead, status_code=201)
backend/app/modules/clients\routes.py:611:@router.get("/{client_id}", response_model=ClientRead)
backend/app/modules/clients\routes.py:640:@router.get("/{client_id}/ancestors", response_model=list[ClientHierarchyNode])
backend/app/modules/clients\routes.py:649:@router.get("/{client_id}/descendants", response_model=list[ClientHierarchyNode])
backend/app/modules/clients\routes.py:666:@router.get("/{client_id}/hierarchy", response_model=ClientHierarchyRead)
backend/app/modules/clients\routes.py:682:@router.patch("/{client_id}", response_model=ClientRead)
backend/app/modules/clients\routes.py:775:@router.delete("/{client_id}", status_code=204)
backend/app/modules/clients\routes.py:964:@router.get("/{client_id}/access", response_model=list[ClientAccessRead])
backend/app/modules/clients\routes.py:981:@router.post("/{client_id}/access", response_model=ClientAccessRead, status_code=201)
backend/app/modules/clients\routes.py:1031:@router.patch("/{client_id}/access/{access_id}", response_model=ClientAccessRead)
backend/app/modules/clients\routes.py:1066:@router.post("/{client_id}/access/{access_id}/reveal", response_model=ClientAccessRevealResponse)
backend/app/modules/clients\routes.py:1089:@router.get("/{client_id}/branches", response_model=list[BranchRead])
backend/app/modules/clients\routes.py:1100:@router.post("/{client_id}/branches", response_model=BranchRead, status_code=201)
backend/app/modules/clients\routes.py:1147:@router.patch("/{client_id}/branches/{branch_id}", response_model=BranchRead)
backend/app/modules/clients\routes.py:1173:@catalog_router.get("/contacts", response_model=list[ContactRead])
backend/app/modules/clients\routes.py:1202:@catalog_router.get("/contacts/search-existing", response_model=list[ContactRead])
backend/app/modules/clients\routes.py:1234:@catalog_router.post("/clients/{client_id}/contacts/link", response_model=ContactRead)
backend/app/modules/clients\routes.py:1271:@catalog_router.post("/contacts", response_model=ContactRead, status_code=201)
backend/app/modules/clients\routes.py:1300:@catalog_router.patch("/contacts/{contact_id}", response_model=ContactRead)
backend/app/modules/clients\routes.py:1330:@catalog_router.get("/products", response_model=list[ProductRead])
backend/app/modules/clients\routes.py:1338:@catalog_router.post("/products", response_model=ProductRead, status_code=201)
backend/app/modules/clients\routes.py:1358:@catalog_router.patch("/products/{product_id}", response_model=ProductRead)
backend/app/modules/clients\routes.py:1377:@catalog_router.post(
backend/app/modules/clients\routes.py:1409:@catalog_router.patch(
backend/app/modules/clients\routes.py:1435:@catalog_router.get("/installations", response_model=list[InstallationRead])
backend/app/modules/clients\routes.py:1447:@catalog_router.post("/installations", response_model=InstallationRead, status_code=201)
backend/app/modules/clients\routes.py:1506:@catalog_router.patch("/installations/{installation_id}", response_model=InstallationRead)
backend/app/modules/clients\routes.py:1573:@catalog_router.get("/client-statuses", response_model=list[ClientStatusRead])
backend/app/modules/clients\routes.py:1581:@catalog_router.post("/client-statuses", response_model=ClientStatusRead, status_code=201)
backend/app/modules/clients\routes.py:1603:@catalog_router.patch("/client-statuses/{status_id}", response_model=ClientStatusRead)
backend/app/modules/clients\routes.py:1622:@catalog_router.get("/environments", response_model=list[EnvironmentRead])
backend/app/modules/clients\routes.py:1641:@catalog_router.post("/environments", response_model=EnvironmentRead, status_code=201)
backend/app/modules/clients\routes.py:1663:@catalog_router.patch("/environments/{environment_id}", response_model=EnvironmentRead)
backend/app/modules/clients\routes.py:1682:@catalog_router.post("/services", response_model=ServiceRead, status_code=status.HTTP_201_CREATED)
backend/app/modules/clients\routes.py:1723:@catalog_router.get("/products/{product_id}/modules", response_model=list[ProductModuleRead])
backend/app/modules/clients\routes.py:1738:@catalog_router.get("/services", response_model=list[ServiceRead])
backend/app/modules/clients\routes.py:1746:@catalog_router.patch("/services/{service_id}", response_model=ServiceRead)
backend/app/modules/clients\routes.py:1796:@catalog_router.post("/vendors", response_model=VendorRead, status_code=201)
backend/app/modules/clients\routes.py:1816:@catalog_router.get("/vendors", response_model=list[VendorRead])
backend/app/modules/clients\routes.py:1824:@catalog_router.get("/skills", response_model=list[SupportCatalogRead])
backend/app/modules/clients\routes.py:1831:@catalog_router.get("/ticket-categories", response_model=list[ServiceRead])
backend/app/modules/clients\routes.py:1838:@catalog_router.get("/deployment-issue-types", response_model=list[DeploymentIssueTypeRead])
backend/app/modules/clients\routes.py:1850:@catalog_router.post(
backend/app/modules/clients\routes.py:1880:@catalog_router.patch(
backend/app/modules/clients\routes.py:1907:@catalog_router.post("/ticket-categories", response_model=ServiceRead, status_code=201)
backend/app/modules/clients\routes.py:1924:@catalog_router.patch("/ticket-categories/{category_id}", response_model=ServiceRead)
backend/app/modules/clients\routes.py:1943:@catalog_router.get(
backend/app/modules/clients\routes.py:1961:@catalog_router.get("/ticket-subcategories", response_model=list[TicketSubcategoryRead])
backend/app/modules/clients\routes.py:1975:@catalog_router.post("/ticket-subcategories", response_model=TicketSubcategoryRead, status_code=201)
backend/app/modules/clients\routes.py:1998:@catalog_router.patch(
backend/app/modules/clients\routes.py:2019:@catalog_router.post(
backend/app/modules/clients\routes.py:2045:@catalog_router.patch(
backend/app/modules/clients\routes.py:2068:@catalog_router.post("/skills", response_model=SupportCatalogRead, status_code=201)
backend/app/modules/clients\routes.py:2090:@catalog_router.patch("/skills/{skill_id}", response_model=SupportCatalogRead)
backend/app/modules/clients\routes.py:2112:@catalog_router.get("/support-teams", response_model=list[SupportCatalogRead])
backend/app/modules/clients\routes.py:2119:@catalog_router.post("/support-teams", response_model=SupportCatalogRead, status_code=201)
backend/app/modules/clients\routes.py:2169:@catalog_router.patch("/support-teams/{team_id}", response_model=SupportCatalogRead)
backend/app/modules/clients\routes.py:2225:@catalog_router.patch("/vendors/{vendor_id}", response_model=VendorRead)
backend/app/modules/projects\collaboration_routes.py:34:router = APIRouter(tags=["project collaboration"])
backend/app/modules/projects\collaboration_routes.py:120:@router.get("/projects/{project_id}/collaboration")
backend/app/modules/projects\collaboration_routes.py:156:@router.post("/projects/{project_id}/collaboration-requests", status_code=status.HTTP_201_CREATED)
backend/app/modules/projects\collaboration_routes.py:209:@router.post("/collaboration-requests/{request_id}/respond")
backend/app/modules/projects\collaboration_routes.py:291:@router.post("/projects/{project_id}/events", status_code=201)
backend/app/modules/projects\collaboration_routes.py:333:@router.post("/projects/{project_id}/ticket-links", status_code=201)
backend/app/modules/projects\collaboration_routes.py:384:@router.get("/tickets/{ticket_id}/implementation-history")
backend/app/modules/projects\handover_routes.py:39:router = APIRouter(tags=["project support handover"])
backend/app/modules/projects\handover_routes.py:156:@router.get("/projects/{project_id}/handover-routing")
backend/app/modules/projects\handover_routes.py:181:@router.put("/projects/{project_id}/handover-routing")
backend/app/modules/projects\handover_routes.py:215:@router.get("/project-handover-inbox")
backend/app/modules/projects\handover_routes.py:244:@router.post("/projects/{project_id}/handover/initialize", status_code=status.HTTP_201_CREATED)
backend/app/modules/projects\handover_routes.py:291:@router.get("/projects/{project_id}/handover")
backend/app/modules/projects\handover_routes.py:346:@router.patch("/handover-items/{item_id}")
backend/app/modules/projects\handover_routes.py:387:@router.post("/projects/{project_id}/handover/submit")
backend/app/modules/projects\handover_routes.py:441:@router.post("/projects/{project_id}/handover/support-decision")
backend/app/modules/projects\handover_routes.py:497:@router.put("/projects/{project_id}/handover/stabilization")
backend/app/modules/projects\handover_routes.py:524:@router.post("/projects/{project_id}/handover/residual-items", status_code=201)
backend/app/modules/projects\handover_routes.py:548:@router.post("/handover/residual-items/{item_id}/close")
backend/app/modules/projects\handover_routes.py:577:@router.post("/projects/{project_id}/handover/activate-support")
backend/app/modules/projects\handover_routes.py:641:@router.post("/projects/{project_id}/handover/complete-stabilization")
backend/app/modules/projects\routes.py:77:router = APIRouter(prefix="/projects", tags=["project portfolio"])
backend/app/modules/projects\routes.py:80:@router.get("/wizard-draft")
backend/app/modules/projects\routes.py:89:@router.put("/wizard-draft")
backend/app/modules/projects\routes.py:115:@router.delete("/wizard-draft", status_code=204)
backend/app/modules/projects\routes.py:205:@router.get("", response_model=list[ProjectRead])
backend/app/modules/projects\routes.py:225:@router.get("/portfolio-summary")
backend/app/modules/projects\routes.py:263:@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
backend/app/modules/projects\routes.py:302:@router.post("/wizard/coverage", dependencies=[Depends(require_permission("client.view"))])
backend/app/modules/projects\routes.py:342:@router.post("/wizard", response_model=ProjectWizardResult, status_code=status.HTTP_201_CREATED)
backend/app/modules/projects\routes.py:621:@router.get("/portfolio-products")
backend/app/modules/projects\routes.py:638:@router.get("/options")
backend/app/modules/projects\routes.py:707:@router.get("/{project_id}", response_model=ProjectRead)
backend/app/modules/projects\routes.py:730:@router.patch("/{project_id}", response_model=ProjectRead)
backend/app/modules/projects\routes.py:765:@router.post("/{project_id}/transition", response_model=ProjectRead)
backend/app/modules/projects\routes.py:798:@router.post("/{project_id}/hold", response_model=ProjectRead)
backend/app/modules/projects\routes.py:820:@router.post("/{project_id}/resume", response_model=ProjectRead)
backend/app/modules/projects\routes.py:868:@router.get("/{project_id}/transitions")
backend/app/modules/projects\routes.py:883:@router.get("/{project_id}/plan")
backend/app/modules/projects\routes.py:919:@router.post("/{project_id}/phases", status_code=201)
backend/app/modules/projects\routes.py:935:@router.post("/{project_id}/milestones", status_code=201)
backend/app/modules/projects\routes.py:957:@router.patch("/{project_id}/milestones/{milestone_id}/schedule")
backend/app/modules/projects\routes.py:1005:@router.get("/my-work/delivery-exceptions")
backend/app/modules/projects\routes.py:1039:@router.get("/my-work/pending-schedule-decisions")
backend/app/modules/projects\routes.py:1070:@router.get("/{project_id}/milestone-revisions")
backend/app/modules/projects\routes.py:1099:@router.post("/{project_id}/milestones/{milestone_id}/revisions", status_code=201)
backend/app/modules/projects\routes.py:1123:@router.post("/{project_id}/tasks/{task_id}/revisions", status_code=201)
backend/app/modules/projects\routes.py:1158:@router.post("/{project_id}/milestone-revisions/{revision_id}/decision")
backend/app/modules/projects\routes.py:1227:@router.get("/{project_id}/register")
backend/app/modules/projects\routes.py:1251:@router.post("/{project_id}/register", status_code=201)
backend/app/modules/projects\routes.py:1266:@router.post("/{project_id}/register/{entry_id}/decision")
backend/app/modules/projects\routes.py:1310:@router.get("/{project_id}/schedule-baseline")
backend/app/modules/projects\routes.py:1332:@router.post("/{project_id}/schedule-baseline", status_code=201)
backend/app/modules/projects\routes.py:1366:@router.patch("/{project_id}/tasks/{task_id}/schedule")
backend/app/modules/projects\routes.py:1432:@router.put("/{project_id}/tasks/{task_id}/dependencies")
backend/app/modules/projects\routes.py:1511:@router.post("/{project_id}/request-implementation", status_code=201)
backend/app/modules/projects\routes.py:1540:@router.post("/{project_id}/assignment-requests/{request_id}/resubmit", status_code=201)
backend/app/modules/projects\routes.py:1588:@router.get("/assignment-requests/inbox")
backend/app/modules/projects\routes.py:1632:@router.post("/assignment-requests/{request_id}/respond")
backend/app/modules/projects\template_routes.py:18:router = APIRouter(prefix="/project-templates", tags=["project templates"])
backend/app/modules/projects\template_routes.py:88:@router.get("", response_model=list[TemplateRead])
backend/app/modules/projects\template_routes.py:97:@router.post("", response_model=TemplateVersionRead, status_code=201)
backend/app/modules/projects\template_routes.py:107:@router.get("/{template_id}/versions", response_model=list[TemplateVersionRead])
backend/app/modules/projects\template_routes.py:119:@router.post("/{template_id}/versions", response_model=TemplateVersionRead, status_code=201)
backend/app/modules/uat\portal_routes.py:35:router = APIRouter(prefix="/portal/uat", tags=["client portal uat"])
backend/app/modules/uat\portal_routes.py:157:@router.get("/cycles")
backend/app/modules/uat\portal_routes.py:176:@router.get("/availability")
backend/app/modules/uat\portal_routes.py:219:@router.get("/cycles/{cycle_id}")
backend/app/modules/uat\portal_routes.py:228:@router.get("/cycles/{cycle_id}/signoff")
backend/app/modules/uat\portal_routes.py:240:@router.get("/cycles/{cycle_id}/activity")
backend/app/modules/uat\portal_routes.py:272:@router.post("/cycles/{cycle_id}/signoff", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\portal_routes.py:341:@router.put("/tests/{test_id}/workflow")
backend/app/modules/uat\portal_routes.py:408:@router.get("/tests/{test_id}/defect-ticket-draft")
backend/app/modules/uat\portal_routes.py:414:@router.post("/tests/{test_id}/defect-ticket", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\portal_routes.py:452:@router.get("/tests/{test_id}/attempts")
backend/app/modules/uat\portal_routes.py:464:@router.post("/tests/{test_id}/attempts", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\reporting_routes.py:39:router = APIRouter(prefix="/uat", tags=["uat reporting"])
backend/app/modules/uat\reporting_routes.py:178:@router.get("/portfolio")
backend/app/modules/uat\reporting_routes.py:183:@router.get("/cycles/{cycle_id}/activity")
backend/app/modules/uat\reporting_routes.py:206:@router.get("/portfolio.csv")
backend/app/modules/uat\reporting_routes.py:263:@router.get("/cycles/{cycle_id}/results-report")
backend/app/modules/uat\reporting_routes.py:268:@router.get("/cycles/{cycle_id}/results-report.xlsx")
backend/app/modules/uat\reporting_routes.py:290:@router.get("/cycles/{cycle_id}/results-report.pdf")
backend/app/modules/uat\routes.py:46:router = APIRouter(prefix="/uat", tags=["uat"])
backend/app/modules/uat\routes.py:343:@router.get("/metadata")
backend/app/modules/uat\routes.py:381:@router.get("/test-cases")
backend/app/modules/uat\routes.py:390:@router.post("/test-cases", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:407:@router.put("/test-cases/{case_id}")
backend/app/modules/uat\routes.py:433:@router.post("/test-cases/{case_id}/archive")
backend/app/modules/uat\routes.py:448:@router.delete("/test-cases/{case_id}")
backend/app/modules/uat\routes.py:479:@router.post("/test-cases/{case_id}/duplicate", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:677:@router.get("/checklist-categories")
backend/app/modules/uat\routes.py:687:@router.post("/checklist-categories", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:703:@router.put("/checklist-categories/{category_id}")
backend/app/modules/uat\routes.py:722:@router.post("/checklist-categories/{category_id}/archive")
backend/app/modules/uat\routes.py:737:@router.get("/templates")
backend/app/modules/uat\routes.py:747:@router.post("/templates", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:767:@router.put("/templates/{template_id}")
backend/app/modules/uat\routes.py:789:@router.post("/templates/{template_id}/versions", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:812:@router.post("/templates/{template_id}/duplicate", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:879:@router.post("/templates/{template_id}/archive")
backend/app/modules/uat\routes.py:999:@router.get("/cycles")
backend/app/modules/uat\routes.py:1009:@router.get("/cycles/{cycle_id}")
backend/app/modules/uat\routes.py:1021:@router.get("/cycles/{cycle_id}/dashboard")
backend/app/modules/uat\routes.py:1260:@router.get("/cycles/{cycle_id}/signoff")
backend/app/modules/uat\routes.py:1283:@router.post("/cycles/{cycle_id}/signoff/request", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:1451:@router.post("/cycles/{cycle_id}/signoff/approve")
backend/app/modules/uat\routes.py:1461:@router.post("/cycles/{cycle_id}/signoff/reject")
backend/app/modules/uat\routes.py:1545:@router.post("/cycles", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:1714:@router.post("/cycles/{cycle_id}/activate")
backend/app/modules/uat\routes.py:1731:@router.put("/cycles/{cycle_id}")
backend/app/modules/uat\routes.py:1850:@router.put("/cycles/{cycle_id}/portal-settings")
backend/app/modules/uat\routes.py:1971:@router.put("/cycle-tests/{test_id}/client-tester")
backend/app/modules/uat\routes.py:2020:@router.post("/cycle-tests/{test_id}/client-unblock")
backend/app/modules/uat\routes.py:2044:@router.post("/cycles/{cycle_id}/bulk-tests")
backend/app/modules/uat\routes.py:2110:@router.post("/cycles/{cycle_id}/tests", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:2208:@router.put("/cycles/{cycle_id}/test-order")
backend/app/modules/uat\routes.py:2240:@router.get("/cycle-tests/{test_id}/attempts")
backend/app/modules/uat\routes.py:2272:@router.post("/cycle-tests/{test_id}/attempts", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:2409:@router.post("/cycle-tests/{test_id}/unblock")
backend/app/modules/uat\routes.py:2430:@router.put("/cycle-tests/{test_id}/workflow")
backend/app/modules/uat\routes.py:2536:@router.get("/cycle-tests/{test_id}/defect-ticket-draft")
backend/app/modules/uat\routes.py:2548:@router.post("/cycle-tests/{test_id}/defect-ticket", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:2632:@router.get("/implementation-progress")
backend/app/modules/uat\routes.py:2642:@router.post("/implementation-progress", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\routes.py:2672:@router.put("/implementation-progress/{task_id}")
backend/app/modules/uat\saved_view_routes.py:19:router = APIRouter(prefix="/uat", tags=["uat saved views"])
backend/app/modules/uat\saved_view_routes.py:44:@router.get("/saved-views")
backend/app/modules/uat\saved_view_routes.py:49:@router.post("/saved-views", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\saved_view_routes.py:64:@router.delete("/saved-views/{view_id}", status_code=status.HTTP_204_NO_CONTENT)
backend/app/modules/uat\share_routes.py:19:internal_router = APIRouter(prefix="/uat", tags=["uat sharing"])
backend/app/modules/uat\share_routes.py:20:public_router = APIRouter(prefix="/public/uat-shares", tags=["public uat tracking"])
backend/app/modules/uat\share_routes.py:36:@internal_router.get("/cycles/{cycle_id}/share-links")
backend/app/modules/uat\share_routes.py:43:@internal_router.post("/cycles/{cycle_id}/share-links", status_code=status.HTTP_201_CREATED)
backend/app/modules/uat\share_routes.py:60:@internal_router.post("/cycles/{cycle_id}/share-links/{link_id}/revoke")
backend/app/modules/uat\share_routes.py:72:@public_router.get("/{token}")
```

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

## Mutation handler cross-reference

Paths are relative to the router prefixes in the index above. This extracted table covers single-line route paths with a nearby handler declaration. The endpoint source is authoritative for side effects, authorization and validation. Unresolved dependencies are not treated as unrestricted access.

| Action | Handler | Body schema when detected | Inline permission when detected | Source |
|---|---|---|---|---|
| POST `/test-cases/import` | `import_test_cases` | See handler | uat.library.manage | `backend/app/modules/uat/import_routes.py:180` |
| POST `/templates/import` | `import_checklists` | See handler | uat.library.manage | `backend/app/modules/uat/import_routes.py:241` |
| POST `/cycles/{cycle_id}/signoff` | `decide_client_signoff` | ClientSignoffInput | uat.portal.signoff | `backend/app/modules/uat/portal_routes.py:272` |
| PUT `/tests/{test_id}/workflow` | `move_client_test_workflow` | ClientWorkflowMoveInput | uat.portal.execute | `backend/app/modules/uat/portal_routes.py:341` |
| POST `/tests/{test_id}/defect-ticket` | `create_client_defect_ticket` | ClientDefectInput | uat.portal.create_ticket | `backend/app/modules/uat/portal_routes.py:414` |
| POST `/tests/{test_id}/attempts` | `execute_client_test` | ClientAttemptInput | uat.portal.execute | `backend/app/modules/uat/portal_routes.py:464` |
| POST `/{template_id}/versions` | `create_version` | TemplateRevisionWrite | Resolve dependency or handler | `backend/app/modules/projects/template_routes.py:119` |
| POST `/saved-views` | `save_uat_view` | SaveViewInput | uat.view | `backend/app/modules/uat/saved_view_routes.py:49` |
| DELETE `/saved-views/{view_id}` | `delete_uat_view` | See handler | uat.view | `backend/app/modules/uat/saved_view_routes.py:64` |
| PUT `/{plan_id}` | `update_plan` | PlanUpdate | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1108` |
| PUT `/{plan_id}/status` | `plan_status` | See handler | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1146` |
| PUT `/steps/{step_id}/status` | `step_status` | StepStateInput | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1161` |
| POST `/{plan_id}/comments` | `comment` | CommentInput | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1188` |
| POST `/{plan_id}/issues` | `create_issue` | IssueInput | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1201` |
| PUT `/issues/{issue_id}` | `update_issue` | IssueUpdate | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1406` |
| POST `/{plan_id}/documents` | `upload_plan_document` | See handler | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1837` |
| POST `/issues/{issue_id}/evidence/files` | `upload_issue_evidence` | See handler | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1867` |
| POST `/issues/{issue_id}/evidence/links` | `add_issue_evidence_link` | EvidenceLinkInput | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1880` |
| POST `/{plan_id}/finalize` | `finalize` | FinalizeInput | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:1909` |
| POST `/{plan_id}/share-links` | `create_deployment_share_link` | DeploymentShareInput | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:2681` |
| POST `/{plan_id}/share-links/{link_id}/revoke` | `revoke_deployment_share_link` | See handler | uat.cycle.manage | `backend/app/modules/uat/deployment_routes.py:2712` |
| POST `/{plan_id}/comments` | `portal_comment` | CommentInput | uat.portal.view | `backend/app/modules/uat/deployment_routes.py:2823` |
| POST `/{plan_id}/issues` | `portal_create_issue` | IssueInput | uat.portal.view | `backend/app/modules/uat/deployment_routes.py:2837` |
| POST `/{plan_id}/documents` | `portal_upload_plan_document` | See handler | uat.portal.view | `backend/app/modules/uat/deployment_routes.py:2898` |
| POST `/issues/{issue_id}/evidence/files` | `portal_upload_issue_evidence` | See handler | uat.portal.view | `backend/app/modules/uat/deployment_routes.py:2929` |
| POST `/issues/{issue_id}/evidence/links` | `portal_add_issue_evidence_link` | EvidenceLinkInput | uat.portal.view | `backend/app/modules/uat/deployment_routes.py:2943` |
| POST `/{approval_id}/decision` | `decide_approval` | ApprovalDecisionWrite | entitlement_approval.decide | `backend/app/modules/entitlements/routes.py:107` |
| POST `/{approval_id}/consume` | `consume_approval` | ApprovalConsumeWrite | entitlement_approval.request | `backend/app/modules/entitlements/routes.py:168` |
| POST `/{approval_id}/revoke` | `revoke_approval` | ApprovalRevokeWrite | entitlement_approval.decide | `backend/app/modules/entitlements/routes.py:184` |
| POST `/expire-overdue` | `expire_overdue_approvals` | See handler | entitlement_approval.decide | `backend/app/modules/entitlements/routes.py:197` |
| POST `/{approval_id}/reminder` | `remind_approvers` | See handler | entitlement_approval.view | `backend/app/modules/entitlements/routes.py:211` |
| POST `/groups` | `create_group` | ApprovalGroupWrite | entitlement_approval.manage | `backend/app/modules/entitlements/routes.py:270` |
| POST `/cycles/{cycle_id}/share-links` | `create_share_link` | CreateShareInput | uat.cycle.manage | `backend/app/modules/uat/share_routes.py:43` |
| POST `/cycles/{cycle_id}/share-links/{link_id}/revoke` | `revoke_share_link` | See handler | uat.cycle.manage | `backend/app/modules/uat/share_routes.py:60` |
| POST `/cycle-tests/{test_id}/comments` | `add_internal_comment` | CommentInput | uat.test.execute | `backend/app/modules/uat/collaboration_routes.py:69` |
| POST `/tests/{test_id}/comments` | `add_portal_comment` | PortalCommentInput | uat.portal.comment | `backend/app/modules/uat/collaboration_routes.py:92` |
| POST `/cycle-tests/{test_id}/attempts/{attempt_id}/evidence` | `upload_internal_evidence` | See handler | uat.test.execute | `backend/app/modules/uat/collaboration_routes.py:147` |
| POST `/tests/{test_id}/attempts/{attempt_id}/evidence` | `upload_portal_evidence` | See handler | uat.portal.evidence | `backend/app/modules/uat/collaboration_routes.py:160` |
| POST `/countries` | `create_country` | CountryCreate | client.manage | `backend/app/modules/clients/routes.py:173` |
| PATCH `/countries/{country_id}` | `update_country` | CountryUpdate | client.manage | `backend/app/modules/clients/routes.py:204` |
| POST `/cities` | `create_city` | CityCreate | client.manage | `backend/app/modules/clients/routes.py:236` |
| PATCH `/cities/{city_id}` | `update_city` | CityUpdate | client.manage | `backend/app/modules/clients/routes.py:256` |
| POST `/{client_id}/locations` | `create_client_location` | ClientLocationCreate | client.manage | `backend/app/modules/clients/routes.py:298` |
| POST `/bulk-assign-country` | `bulk_assign_client_country` | ClientBulkCountryAssign | client.manage | `backend/app/modules/clients/routes.py:442` |
| PATCH `/{client_id}` | `update_client` | ClientUpdate | client.manage | `backend/app/modules/clients/routes.py:682` |
| DELETE `/{client_id}` | `delete_client` | See handler | client.delete | `backend/app/modules/clients/routes.py:775` |
| POST `/{client_id}/access` | `create_client_access` | ClientAccessCreate | client_access.manage | `backend/app/modules/clients/routes.py:981` |
| PATCH `/{client_id}/access/{access_id}` | `update_client_access` | ClientAccessUpdate | client_access.manage | `backend/app/modules/clients/routes.py:1031` |
| POST `/{client_id}/access/{access_id}/reveal` | `reveal_client_access_password` | See handler | client_access.reveal | `backend/app/modules/clients/routes.py:1066` |
| POST `/{client_id}/branches` | `create_branch` | BranchCreate | client.manage, project.manage.assigned | `backend/app/modules/clients/routes.py:1100` |
| PATCH `/{client_id}/branches/{branch_id}` | `update_branch` | BranchUpdate | client.manage | `backend/app/modules/clients/routes.py:1147` |
| POST `/clients/{client_id}/contacts/link` | `link_existing_contact` | ContactLinkCreate | contact.link_existing | `backend/app/modules/clients/routes.py:1234` |
| POST `/contacts` | `create_contact` | ContactCreate | contact.manage | `backend/app/modules/clients/routes.py:1271` |
| PATCH `/contacts/{contact_id}` | `update_contact` | ContactUpdate | contact.manage | `backend/app/modules/clients/routes.py:1300` |
| POST `/products` | `create_product` | ProductCreate | installation.manage | `backend/app/modules/clients/routes.py:1338` |
| PATCH `/products/{product_id}` | `update_product` | ProductUpdate | installation.manage | `backend/app/modules/clients/routes.py:1358` |
| POST `/installations` | `create_installation` | InstallationCreate | installation.manage | `backend/app/modules/clients/routes.py:1447` |
| PATCH `/installations/{installation_id}` | `update_installation` | InstallationUpdate | installation.manage | `backend/app/modules/clients/routes.py:1506` |
| POST `/client-statuses` | `create_status` | ClientStatusCreate | client.manage | `backend/app/modules/clients/routes.py:1581` |
| PATCH `/client-statuses/{status_id}` | `update_status` | ClientStatusUpdate | client.manage | `backend/app/modules/clients/routes.py:1603` |
| POST `/environments` | `create_environment` | EnvironmentCreate | installation.manage | `backend/app/modules/clients/routes.py:1641` |
| PATCH `/environments/{environment_id}` | `update_environment` | EnvironmentUpdate | installation.manage | `backend/app/modules/clients/routes.py:1663` |
| POST `/services` | `create_service` | ServiceCreate | client.manage | `backend/app/modules/clients/routes.py:1682` |
| PATCH `/services/{service_id}` | `update_service` | ServiceUpdate | client.manage | `backend/app/modules/clients/routes.py:1746` |
| POST `/vendors` | `create_vendor` | VendorCreate | client.manage | `backend/app/modules/clients/routes.py:1796` |
| POST `/ticket-categories` | `create_ticket_category` | CatalogCreate | configuration.manage | `backend/app/modules/clients/routes.py:1907` |
| PATCH `/ticket-categories/{category_id}` | `update_ticket_category` | CatalogUpdate | configuration.manage | `backend/app/modules/clients/routes.py:1924` |
| POST `/ticket-subcategories` | `create_ticket_subcategory_admin` | TicketSubcategoryAdminCreate | configuration.manage | `backend/app/modules/clients/routes.py:1975` |
| POST `/skills` | `create_skill` | SupportCatalogCreate | configuration.manage | `backend/app/modules/clients/routes.py:2068` |
| PATCH `/skills/{skill_id}` | `update_skill` | SupportCatalogUpdate | configuration.manage | `backend/app/modules/clients/routes.py:2090` |
| POST `/support-teams` | `create_support_team` | SupportCatalogCreate | configuration.manage | `backend/app/modules/clients/routes.py:2119` |
| PATCH `/support-teams/{team_id}` | `update_support_team` | SupportCatalogUpdate | configuration.manage | `backend/app/modules/clients/routes.py:2169` |
| PATCH `/vendors/{vendor_id}` | `update_vendor` | VendorUpdate | client.manage | `backend/app/modules/clients/routes.py:2225` |
| POST `/test-cases` | `create_case` | CaseInput | uat.library.manage | `backend/app/modules/uat/routes.py:390` |
| PUT `/test-cases/{case_id}` | `update_case` | CaseInput | uat.library.manage | `backend/app/modules/uat/routes.py:407` |
| POST `/test-cases/{case_id}/archive` | `archive_case` | See handler | uat.library.manage | `backend/app/modules/uat/routes.py:433` |
| DELETE `/test-cases/{case_id}` | `remove_case` | See handler | uat.library.manage | `backend/app/modules/uat/routes.py:448` |
| POST `/test-cases/{case_id}/duplicate` | `duplicate_case` | DuplicateUatInput | uat.library.manage | `backend/app/modules/uat/routes.py:479` |
| POST `/checklist-categories` | `create_checklist_category` | ChecklistCategoryInput | uat.library.manage | `backend/app/modules/uat/routes.py:687` |
| PUT `/checklist-categories/{category_id}` | `update_checklist_category` | ChecklistCategoryInput | uat.library.manage | `backend/app/modules/uat/routes.py:703` |
| POST `/checklist-categories/{category_id}/archive` | `archive_checklist_category` | See handler | uat.library.manage | `backend/app/modules/uat/routes.py:722` |
| POST `/templates` | `create_template` | TemplateInput | uat.library.manage | `backend/app/modules/uat/routes.py:747` |
| PUT `/templates/{template_id}` | `update_template` | TemplateInput | uat.library.manage | `backend/app/modules/uat/routes.py:767` |
| POST `/templates/{template_id}/versions` | `create_template_version` | TemplateInput | uat.library.manage | `backend/app/modules/uat/routes.py:789` |
| POST `/templates/{template_id}/duplicate` | `duplicate_template` | DuplicateUatInput | uat.library.manage | `backend/app/modules/uat/routes.py:812` |
| POST `/templates/{template_id}/archive` | `archive_template` | See handler | uat.library.manage | `backend/app/modules/uat/routes.py:879` |
| POST `/cycles/{cycle_id}/signoff/request` | `request_signoff` | SignoffRequestInput | uat.signoff.request | `backend/app/modules/uat/routes.py:1283` |
| POST `/cycles/{cycle_id}/signoff/approve` | `approve_signoff` | SignoffDecisionInput | uat.signoff.approve | `backend/app/modules/uat/routes.py:1451` |
| POST `/cycles/{cycle_id}/signoff/reject` | `reject_signoff` | SignoffDecisionInput | uat.signoff.reject | `backend/app/modules/uat/routes.py:1461` |
| POST `/cycles` | `create_cycle` | CycleInput | uat.cycle.manage | `backend/app/modules/uat/routes.py:1545` |
| POST `/cycles/{cycle_id}/activate` | `activate_cycle` | See handler | uat.cycle.manage | `backend/app/modules/uat/routes.py:1714` |
| PUT `/cycles/{cycle_id}` | `update_cycle` | CycleUpdateInput | uat.cycle.manage | `backend/app/modules/uat/routes.py:1731` |
| PUT `/cycles/{cycle_id}/portal-settings` | `update_portal_settings` | PortalSettingsInput | uat.cycle.manage | `backend/app/modules/uat/routes.py:1850` |
| PUT `/cycle-tests/{test_id}/client-tester` | `assign_client_tester` | ClientTesterInput | uat.cycle.manage | `backend/app/modules/uat/routes.py:1971` |
| POST `/cycle-tests/{test_id}/client-unblock` | `unblock_client_test` | See handler | uat.cycle.manage | `backend/app/modules/uat/routes.py:2020` |
| POST `/cycles/{cycle_id}/bulk-tests` | `bulk_update_tests` | BulkTestsInput | uat.cycle.manage | `backend/app/modules/uat/routes.py:2044` |
| POST `/cycles/{cycle_id}/tests` | `add_cycle_tests` | AddTestsInput | uat.cycle.manage | `backend/app/modules/uat/routes.py:2110` |
| PUT `/cycles/{cycle_id}/test-order` | `update_cycle_test_order` | TestOrderInput | uat.cycle.manage | `backend/app/modules/uat/routes.py:2208` |
| POST `/cycle-tests/{test_id}/attempts` | `execute_test` | ExecuteInput | uat.test.execute | `backend/app/modules/uat/routes.py:2272` |
| POST `/cycle-tests/{test_id}/unblock` | `unblock_test` | See handler | uat.cycle.manage | `backend/app/modules/uat/routes.py:2409` |
| PUT `/cycle-tests/{test_id}/workflow` | `move_test_workflow` | WorkflowMoveInput | uat.test.execute | `backend/app/modules/uat/routes.py:2430` |
| POST `/cycle-tests/{test_id}/defect-ticket` | `create_defect_ticket` | DefectTicketInput | uat.test.execute | `backend/app/modules/uat/routes.py:2548` |
| POST `/implementation-progress` | `create_progress` | ProgressCreate | uat.progress.manage | `backend/app/modules/uat/routes.py:2642` |
| PUT `/implementation-progress/{task_id}` | `update_progress` | ProgressInput | uat.progress.manage | `backend/app/modules/uat/routes.py:2672` |
| POST `/onboard-client` | `delivery_onboard_client` | dict | project_handover.client.create | `backend/app/modules/project_handovers/routes.py:114` |
| POST `/clients/{client_id}/contacts` | `delivery_create_contact` | ContactCreate | project_handover.contact.create | `backend/app/modules/project_handovers/routes.py:135` |
| POST `/clients/{client_id}/access` | `delivery_create_access` | ClientAccessCreate | project_handover.client_access.create | `backend/app/modules/project_handovers/routes.py:145` |
| POST `/project-managers` | `create_project_manager` | ProjectManagerWrite | project_handover.manage, project_handover.manage | `backend/app/modules/project_handovers/routes.py:237` |
| PATCH `/{handover_id}` | `update_pending_handover` | HandoverUpdate | project_handover.edit_pending | `backend/app/modules/project_handovers/routes.py:275` |
| POST `/{handover_id}/comments` | `comment` | CommentCreate | project_handover.manage, project_handover.manage | `backend/app/modules/project_handovers/routes.py:328` |
| POST `/{handover_id}/documents` | `upload_doc` | See handler | project_handover.manage, project_handover.view | `backend/app/modules/project_handovers/routes.py:335` |
| PUT `/contracts/notification-settings` | `update_contract_notification_settings` | ContractExpirationNotificationSettings | contract.notification_rules.manage | `backend/app/modules/contracts/routes.py:246` |
| POST `/contract-template-types` | `create_contract_template_type` | ContractTemplateTypeWrite | contract.template.manage | `backend/app/modules/contracts/routes.py:528` |
| PATCH `/contract-template-types/{type_id}` | `update_contract_template_type` | ContractTemplateTypeWrite | contract.template.manage | `backend/app/modules/contracts/routes.py:554` |
| DELETE `/contract-template-types/{type_id}` | `delete_contract_template_type` | See handler | contract.template.manage | `backend/app/modules/contracts/routes.py:582` |
| POST `/contract-templates` | `create_contract_template` | ContractTemplateWrite | contract.template.manage | `backend/app/modules/contracts/routes.py:623` |
| PATCH `/contract-templates/{template_id}` | `update_contract_template` | ContractTemplateWrite | contract.template.manage | `backend/app/modules/contracts/routes.py:666` |
| POST `/contract-templates/{template_id}/make-default` | `make_default_contract_template` | See handler | contract.template.manage | `backend/app/modules/contracts/routes.py:775` |
| POST `/contract-templates/{template_id}/preview` | `preview_contract_template` | See handler | contract.template.view | `backend/app/modules/contracts/routes.py:800` |
| POST `/contract-types` | `create_contract_type` | ContractTypeWrite | contract.manage | `backend/app/modules/contracts/routes.py:875` |
| PUT `/contract-types/{type_id}` | `update_contract_type` | ContractTypeWrite | contract.manage | `backend/app/modules/contracts/routes.py:908` |
| POST `/sla-policies` | `create_sla_policy` | SlaPolicyWrite | contract.manage | `backend/app/modules/contracts/routes.py:1074` |
| POST `/sla-policies/presets/l1-l4` | `create_l1_l4_sla_preset` | SlaPresetWrite | contract.manage | `backend/app/modules/contracts/routes.py:1125` |
| PUT `/sla-policies/{policy_id}` | `update_sla_policy` | SlaPolicyWrite | contract.manage | `backend/app/modules/contracts/routes.py:1185` |
| DELETE `/sla-policies/{policy_id}` | `delete_sla_policy` | See handler | contract.manage | `backend/app/modules/contracts/routes.py:1223` |
| POST `/sla-policies/{policy_id}/targets` | `save_policy_target` | SlaTargetWrite | contract.manage | `backend/app/modules/contracts/routes.py:1257` |
| DELETE `/sla-policies/{policy_id}/targets/{target_id}` | `delete_policy_target` | See handler | contract.manage | `backend/app/modules/contracts/routes.py:1298` |
| POST `/contracts/renewals/notify` | `notify_upcoming_contract_renewals` | See handler | contract.manage | `backend/app/modules/contracts/routes.py:1663` |
| POST `/contracts` | `create_contract` | ContractCreate | contract.manage | `backend/app/modules/contracts/routes.py:1713` |
| POST `/clients/onboard` | `onboard_client` | ClientOnboardingWrite | client.manage | `backend/app/modules/contracts/routes.py:1881` |
| POST `/contracts/{contract_id}/template-preview` | `preview_template_for_contract` | See handler | contract.template.view | `backend/app/modules/contracts/routes.py:2097` |
| POST `/contracts/{contract_id}/apply-template` | `apply_template_to_contract` | ContractTemplateApplyWrite | contract.template.apply | `backend/app/modules/contracts/routes.py:2112` |
| POST `/contracts/{contract_id}/client-selection/apply` | `apply_contract_client_selection` | ContractClientSelection | contract.manage | `backend/app/modules/contracts/routes.py:2368` |
| PATCH `/contracts/{contract_id}` | `update_contract` | ContractUpdate | contract.manage | `backend/app/modules/contracts/routes.py:2407` |
| DELETE `/contracts/{contract_id}` | `delete_contract` | See handler | contract.delete | `backend/app/modules/contracts/routes.py:2474` |
| DELETE `/contracts/{contract_id}/coverage/{coverage_id}` | `delete_contract_coverage` | See handler | contract.manage | `backend/app/modules/contracts/routes.py:2903` |
| POST `/contracts/{contract_id}/coverage/retire-batch` | `retire_contract_coverage_batch` | ContractCoverageRetireBatch | contract.manage | `backend/app/modules/contracts/routes.py:2921` |
| POST `/contracts/{contract_id}/lifecycle-transition` | `transition_contract_lifecycle` | ContractLifecycleTransition | contract.manage | `backend/app/modules/contracts/routes.py:3301` |
| DELETE `/contracts/{contract_id}/documents/{document_id}` | `delete_contract_document` | See handler | contract.manage | `backend/app/modules/contracts/routes.py:3457` |
| PUT `/business-calendars/{calendar_id}/schedule` | `update_calendar_schedule` | CalendarScheduleWrite | contract.manage | `backend/app/modules/contracts/routes.py:3623` |
| PUT `/contracts/{contract_id}/sla` | `save_contract_sla` | ContractSlaWrite | contract.manage | `backend/app/modules/contracts/routes.py:3742` |
| DELETE `/contracts/{contract_id}/sla` | `unlink_contract_sla` | See handler | contract.manage | `backend/app/modules/contracts/routes.py:3807` |
| POST `/contracts/{contract_id}/sla/targets` | `add_sla_target` | SlaTargetWrite | contract.manage | `backend/app/modules/contracts/routes.py:3829` |
| DELETE `/contracts/{contract_id}/sla/targets/{target_id}` | `delete_sla_target` | See handler | contract.manage | `backend/app/modules/contracts/routes.py:4018` |
| PUT `/project-tasks/{task_id}/owner` | `change_task_owner` | TaskOwnerWrite | implementation.task.assign | `backend/app/modules/projects/execution_routes.py:471` |
| POST `/projects/{project_id}/delivery-submission` | `submit_delivery` | DeliverySubmissionWrite | implementation.task.review | `backend/app/modules/projects/execution_routes.py:581` |
| POST `/projects/{project_id}/tasks` | `create_planned_task` | TaskCreate | implementation.task.manage | `backend/app/modules/projects/execution_routes.py:644` |
| POST `/projects/{project_id}/unplanned-work` | `create_unplanned_task` | UnplannedTaskCreate | implementation.unplanned.create | `backend/app/modules/projects/execution_routes.py:654` |
| POST `/project-tasks/{task_id}/approve-unplanned` | `approve_unplanned` | ApprovalWrite | implementation.unplanned.approve | `backend/app/modules/projects/execution_routes.py:664` |
| POST `/project-tasks/{task_id}/actions/{action}` | `task_action` | TaskActionWrite | implementation.task.execute | `backend/app/modules/projects/execution_routes.py:696` |
| POST `/project-tasks/{task_id}/work-logs` | `add_work_log` | WorkLogWrite | implementation.task.worklog | `backend/app/modules/projects/execution_routes.py:760` |
| POST `/project-tasks/{task_id}/timer/start` | `start_timer` | See handler | implementation.task.worklog | `backend/app/modules/projects/execution_routes.py:791` |
| POST `/project-tasks/{task_id}/timer/stop` | `stop_timer` | See handler | implementation.task.worklog | `backend/app/modules/projects/execution_routes.py:825` |
| POST `/project-tasks/{task_id}/blockers` | `add_blocker` | BlockerWrite | implementation.task.blocker.manage | `backend/app/modules/projects/execution_routes.py:858` |
| POST `/project-task-blockers/{blocker_id}/resolve` | `resolve_blocker` | See handler | implementation.task.blocker.manage | `backend/app/modules/projects/execution_routes.py:877` |
| POST `/project-tasks/{task_id}/evidence` | `add_evidence` | EvidenceWrite | implementation.task.evidence.create | `backend/app/modules/projects/execution_routes.py:908` |
| POST `/project-tasks/{task_id}/reviews` | `review_task` | ReviewWrite | implementation.task.review | `backend/app/modules/projects/execution_routes.py:933` |
| PUT `/wizard-draft` | `save_wizard_draft` | ProjectWizardCheckpointWrite | project.create | `backend/app/modules/projects/routes.py:89` |
| DELETE `/wizard-draft` | `delete_wizard_draft` | See handler | project.create | `backend/app/modules/projects/routes.py:115` |
| POST `/wizard/coverage` | `wizard_coverage` | ProjectCoverageCheck | project.create | `backend/app/modules/projects/routes.py:302` |
| POST `/wizard` | `create_project_from_wizard` | ProjectWizardCreate | project.create | `backend/app/modules/projects/routes.py:342` |
| PATCH `/{project_id}` | `update_project` | ProjectUpdate | Resolve dependency or handler | `backend/app/modules/projects/routes.py:730` |
| POST `/{project_id}/transition` | `transition_project_status` | ProjectTransitionWrite | project.manage | `backend/app/modules/projects/routes.py:765` |
| POST `/{project_id}/hold` | `hold_project` | ProjectHoldWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:798` |
| POST `/{project_id}/resume` | `resume_project` | ProjectResumeWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:820` |
| POST `/{project_id}/phases` | `add_phase` | PhaseWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:919` |
| POST `/{project_id}/milestones` | `add_milestone` | MilestoneWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:935` |
| PATCH `/{project_id}/milestones/{milestone_id}/schedule` | `update_milestone_schedule` | MilestoneScheduleWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:957` |
| POST `/{project_id}/milestones/{milestone_id}/revisions` | `request_milestone_revision` | MilestoneRevisionWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:1099` |
| POST `/{project_id}/tasks/{task_id}/revisions` | `request_task_revision` | TaskRevisionWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:1123` |
| POST `/{project_id}/milestone-revisions/{revision_id}/decision` | `decide_milestone_revision` | MilestoneRevisionDecision | project.manage | `backend/app/modules/projects/routes.py:1158` |
| POST `/{project_id}/register` | `create_project_register_entry` | ProjectRegisterWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:1251` |
| POST `/{project_id}/register/{entry_id}/decision` | `decide_project_register_entry` | ProjectRegisterDecision | project.manage | `backend/app/modules/projects/routes.py:1266` |
| POST `/{project_id}/schedule-baseline` | `capture_schedule_baseline` | See handler | Resolve dependency or handler | `backend/app/modules/projects/routes.py:1332` |
| PATCH `/{project_id}/tasks/{task_id}/schedule` | `update_task_schedule` | TaskScheduleWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:1366` |
| PUT `/{project_id}/tasks/{task_id}/dependencies` | `replace_task_dependencies` | TaskDependenciesWrite | Resolve dependency or handler | `backend/app/modules/projects/routes.py:1432` |
| POST `/{project_id}/request-implementation` | `request_implementation` | AssignmentRequestWrite | project.assignment.request | `backend/app/modules/projects/routes.py:1511` |
| POST `/{project_id}/assignment-requests/{request_id}/resubmit` | `resubmit_assignment` | AssignmentResubmitWrite | project.assignment.request | `backend/app/modules/projects/routes.py:1540` |
| POST `/assignment-requests/{request_id}/respond` | `respond_assignment` | AssignmentResponseWrite | project.assignment.respond | `backend/app/modules/projects/routes.py:1632` |
| PUT `/projects/{project_id}/handover-routing` | `set_handover_routing` | HandoverRoutingWrite | handover.prepare | `backend/app/modules/projects/handover_routes.py:181` |
| POST `/projects/{project_id}/handover/initialize` | `initialize` | See handler | handover.prepare | `backend/app/modules/projects/handover_routes.py:244` |
| PATCH `/handover-items/{item_id}` | `update_item` | HandoverItemUpdate | handover.prepare | `backend/app/modules/projects/handover_routes.py:346` |
| POST `/projects/{project_id}/handover/submit` | `submit` | See handler | handover.submit | `backend/app/modules/projects/handover_routes.py:387` |
| POST `/projects/{project_id}/handover/support-decision` | `support_decision` | HandoverDecisionWrite | handover.review | `backend/app/modules/projects/handover_routes.py:441` |
| PUT `/projects/{project_id}/handover/stabilization` | `put_stabilization` | StabilizationPlanWrite | handover.prepare | `backend/app/modules/projects/handover_routes.py:497` |
| POST `/projects/{project_id}/handover/residual-items` | `add_residual` | ResidualItemWrite | handover.prepare | `backend/app/modules/projects/handover_routes.py:524` |
| POST `/handover/residual-items/{item_id}/close` | `close_residual_item` | ResidualCloseWrite | handover.prepare | `backend/app/modules/projects/handover_routes.py:548` |
| POST `/projects/{project_id}/handover/activate-support` | `activate_support` | See handler | handover.activate_support | `backend/app/modules/projects/handover_routes.py:577` |
| POST `/projects/{project_id}/handover/complete-stabilization` | `complete_stabilization` | StabilizationCompleteWrite | handover.activate_support | `backend/app/modules/projects/handover_routes.py:641` |
| POST `/projects/{project_id}/collaboration-requests` | `create_request` | CollaborationRequestCreate | cross_department.request.create | `backend/app/modules/projects/collaboration_routes.py:156` |
| POST `/collaboration-requests/{request_id}/respond` | `respond_request` | CollaborationRequestResponse | cross_department.request.respond | `backend/app/modules/projects/collaboration_routes.py:209` |
| POST `/projects/{project_id}/events` | `create_event` | CollaborationEventCreate | cross_department.event.publish | `backend/app/modules/projects/collaboration_routes.py:291` |
| POST `/projects/{project_id}/ticket-links` | `link_ticket` | TicketProjectLinkCreate | cross_department.ticket_link.manage | `backend/app/modules/projects/collaboration_routes.py:333` |

