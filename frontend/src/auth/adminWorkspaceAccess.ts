export const adminWorkspacePermission = "workspace.admin.access";
export const adminWorkspacePath = "/admin";

export const adminWorkspaceSections = [
  { path: "/users", label: "Users", permission: "user.manage" },
  { path: "/organization/configure", label: "Hierarchy Configuration", permission: "user.manage" },
  { path: "/profiles", label: "Profiles & Privileges", permission: "profile.manage" },
  { path: "/access-requests", label: "Access Requests", permission: "permission.grant.in_context" },
  { path: "/system", label: "Site Settings", permission: "configuration.manage" },
  { path: "/ticket-form-settings", label: "Ticket Form Settings", permission: "configuration.manage" },
  { path: "/escalations", label: "Escalation Rules", permission: "configuration.manage" },
  { path: "/audit", label: "Audit Trail", permission: "audit.view" },
  { path: "/maintenance", label: "System Maintenance", permission: "maintenance.view" },
  { path: "/dashboard-admin", label: "Dashboard Administration", permission: "dashboard.manage_widgets" },
  { path: "/crm", label: "Master Data", permission: "client.manage" },
  { path: "/customer-structure", label: "Customer Structure", permission: "client.manage" },
  { path: "/imports", label: "Data Imports", permission: "data_migration.manage" },
];

export function isAdminWorkspaceRoute(pathname: string, hasPermission: (permission: string) => boolean) {
  return [adminWorkspacePath, "/notifications", "/unauthorized"].includes(pathname) ||
    adminWorkspaceSections.some(({ path, permission }) =>
      hasPermission(permission) && (pathname === path || pathname.startsWith(`${path}/`)));
}
