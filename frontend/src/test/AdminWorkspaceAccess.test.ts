import { expect, test } from "vitest";
import { isAdminWorkspaceRoute } from "../auth/adminWorkspaceAccess";

test("administration route selection requires the matching grant and excludes operational routes", () => {
  const grants = new Set(["user.manage", "client.manage", "data_migration.manage", "dashboard.manage_widgets"]);
  const has = (permission: string) => grants.has(permission);
  for (const path of ["/admin", "/users/42/edit", "/crm", "/imports", "/dashboard-admin"]) {
    expect(isAdminWorkspaceRoute(path, has)).toBe(true);
  }
  expect(isAdminWorkspaceRoute("/ticket-form-settings", has)).toBe(false);
  grants.add("configuration.manage");
  expect(isAdminWorkspaceRoute("/ticket-form-settings", has)).toBe(true);
  for (const path of ["/tickets/42", "/home", "/projects", "/implementation-workspace", "/dashboard", "/profiles", "/clients"]) {
    expect(isAdminWorkspaceRoute(path, has)).toBe(false);
  }
});
