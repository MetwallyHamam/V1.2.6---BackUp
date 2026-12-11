import { useQuery } from "@tanstack/react-query";
import { reviewedPermissionUsage } from "./reviewedPermissionUsage";

export type PermissionReference = {
  kind: "api" | "control" | "route" | "mention";
  label: string;
  file: string;
  line: number;
};

type Index = Record<string, PermissionReference[]>;
export type PermissionGrantStatus = "available" | "replaced" | "policy_controlled" | "planned";

export function canAddPermission(permission: { grant_status?: PermissionGrantStatus }) {
  return !permission.grant_status || permission.grant_status === "available";
}

export function usePermissionUsageCatalog(enabled: boolean) {
  return useQuery({
    queryKey: ["permission-usage-source-index"],
    queryFn: async () => (await import("./permissionUsage.generated.json")).default as Index,
    enabled,
    staleTime: Infinity,
  });
}

export function permissionReviewState(code: string, references: PermissionReference[]) {
  if (Object.hasOwn(reviewedPermissionUsage, code)) return "reviewed";
  if (references.some(reference => reference.kind !== "mention")) return "sourceFound";
  return references.length ? "indirectFound" : "investigate";
}

export function countPermissionReviewStates(permissions: Array<{ code: string; grant_status?: PermissionGrantStatus }>, index: Index) {
  const counts = { reviewed: 0, sourceFound: 0, indirectFound: 0, investigate: 0, noNewGrants: 0 };
  for (const permission of permissions) {
    const state = canAddPermission(permission)
      ? permissionReviewState(permission.code, index[permission.code] ?? [])
      : "noNewGrants";
    counts[state]++;
  }
  return counts;
}

export const permissionInvestigationNotes: Record<string, string> = {
  "ticket.bulk.delete": "The current bulk delete request endpoint checks ticket.delete.request. No runtime check for ticket.bulk.delete was found.",
  "ticket.reassign": "The current team reassignment flow uses ticket.assign.team. No separate runtime check for ticket.reassign was found.",
  "cross_department.request.manage": "The current collaboration endpoints use separate permissions for creating and responding to requests. No runtime check for cross_department.request.manage was found.",
  "dashboard.customize.profile": "Shared dashboard templates, assignments, and profile dashboard access are currently gated by dashboard.manage_widgets. No separate check for this code was found.",
  "dashboard.customize.user": "The personal dashboard endpoint checks dashboard.customize.own or dashboard.manage_widgets. Shared dashboard assignment uses dashboard.manage_widgets. No runtime check for this code was found.",
  "hr.view": "The HR workflows checked in the current source use specific grants and scope checks. No page or API could be tied to this code.",
  "internal_operation.assign": "Assignees are validated in the operation creation and editing workflows. No separate check for this code was found.",
  "internal_operation.override_conflict": "The current operation reschedule endpoint rejects overlapping operations. No separate permission override for this code was found.",
  "kpi.manage.templates": "The KPI module lists and uses seeded templates. No template-management action gated by this code was found.",
  "news.analytics": "The News module exposes post interaction data through its news endpoints. No analytics page or endpoint checked this code in the reviewed source.",
  "onboarding.hierarchy.view": "The current onboarding hierarchy endpoint checks employee authentication. No separate check for this code was found.",
  "onboarding.item.update.own": "The current personal item endpoint checks plan ownership, version, and workflow. No separate check for this code was found.",
  "onboarding.material.view": "The current onboarding materials endpoint checks authentication and returns active materials. No separate check for this code was found.",
  "service_checklist.waive_item": "The checklist workflow recognizes a Waived state in its result and completion logic. No user action gated by this code was found.",
  "shift.export": "No shift export button or endpoint gated by this code was found. Export permissions in other modules have their own checks.",
};
