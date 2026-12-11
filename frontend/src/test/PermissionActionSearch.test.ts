import { describe, expect, it } from "vitest";
import { actionLabel, searchPermissionActions } from "../auth/permissionActionSearch";

const history = {
  id: 1, code: "cross_department.history.view", module: "collaboration",
  description: "View cross-department history",
};
const assign = {
  id: 2, code: "ticket.assign.team", module: "tickets",
  description: "Assign team tickets",
};
const archive = {
  id: 3, code: "ticket.archive", module: "tickets",
  description: "Archive a ticket",
};
const catalog = [history, assign, archive];

describe("permission action search", () => {
  it("finds the live permission through a shared capability label or an alias", () => {
    expect(actionLabel(history.code)).toBe("View shared implementation history");
    expect(searchPermissionActions(catalog, "view implementation history")).toEqual([history]);
    expect(searchPermissionActions(catalog, "عرض سِجل التنفيذ")).toEqual([history]);
    expect(searchPermissionActions(catalog, "assign a ticket to an engineer")).toEqual([assign]);
  });

  it("uses the catalog description and code for permissions without action metadata", () => {
    expect(searchPermissionActions(catalog, "ticket arch")).toEqual([archive]);
    expect(searchPermissionActions(catalog, "ticket.assign.team")).toEqual([assign]);
  });

  it("indexes reviewed actions that are absent from the raw permission code", () => {
    const report = { id: 4, code: "ticket_report.share.manage", module: "reports", description: "Manage sharing" };
    expect(searchPermissionActions([...catalog, report], "report share links")).toEqual([report]);
  });

  it("only returns permissions present in the supplied catalog and requires all search terms", () => {
    expect(searchPermissionActions([assign, archive], "view implementation history")).toEqual([]);
    expect(searchPermissionActions(catalog, "archive implementation")).toEqual([]);
  });
});
