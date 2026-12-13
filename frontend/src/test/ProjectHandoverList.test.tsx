import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import "../i18n/config";
import { ProjectHandoverList } from "../pages/ProjectHandoverList";
import type { Handover } from "../pages/ProjectHandoversPage";
import { handoverDates } from "../pages/projectHandoverDates";

test("filters historical delivery dates before paginating and returns to the first page", () => {
  const rows: Handover[] = Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    project_number: `PRJ-${index + 1}`,
    project_name: `Rollout ${index + 1}`,
    client_id: 1,
    client_name: index === 10 ? "MILLENSYS TEST" : "Gold Clinic",
    delivered_by_name: "Project Owner",
    created_at: "2026-12-12T14:00:00Z",
    current_status: index === 10 ? "DELIVERED" : "READY",
    acceptance_date: index === 10 ? "2025-01-20" : undefined,
    notes: index === 10 ? "Original delivery date: 2025-01-20" : "",
    products: [],
    source_templates: [],
    structured_pending_points: [],
    recipients: [],
    comments: [],
  }));
  const onEdit = vi.fn();
  render(<ProjectHandoverList handovers={rows} onOpen={() => {}} canEdit={() => true} onEdit={onEdit} />);
  expect(screen.getByText("Rollout 1")).toBeVisible();
  expect(screen.queryByText("Rollout 11")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(screen.getByText("Rollout 11")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Date filters" }));
  fireEvent.change(screen.getByLabelText("Delivery from"), { target: { value: "2025-01-20" } });
  fireEvent.change(screen.getByLabelText("Delivery to"), { target: { value: "2025-01-20" } });
  expect(screen.getByText("1 project")).toBeVisible();
  expect(screen.getByText("Rollout 11")).toBeVisible();
  expect(screen.queryByText("Rollout 12")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(screen.getByText("Rollout 1")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Needs attention" }));
  expect(screen.getByText("Temporary client")).toBeVisible();
  expect(screen.queryByText("Rollout 1")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Edit project PRJ-11" }));
  expect(onEdit).toHaveBeenCalledWith(rows[10]);
});

test("keeps creation, acceptance, delivery, and warranty expiry distinct for imported projects", () => {
  const row = {
    created_at: "2026-12-12T23:00:00Z",
    acceptance_date: "2024-02-29",
    warranty_start_date: "2024-02-29",
    warranty_months: 12,
    notes: "Original delivery date: 2024-03-01\nSource warranty expiry: 2/28/2025",
    products: [],
  };
  expect(handoverDates(row)).toEqual({
    delivery: "2024-03-01",
    acceptance: "2024-02-29",
    warrantyEnd: "2025-02-28",
    creation: "2026-12-13",
  });
  expect(handoverDates({ ...row, warranty_months: 0 }).warrantyEnd).toBeNull();
  const notes = "Source spreadsheet created date: 2024-03-03";
  expect(handoverDates({ ...row, notes, current_status: "DELIVERED" }).delivery).toBe("2024-03-03");
  expect(handoverDates({ ...row, notes, current_status: "DRAFT" }).delivery).toBeNull();
  expect(handoverDates({
    ...row, products: [
      { delivery_status: "DELIVERED", delivery_date: "2024-03-05" },
      { delivery_status: "PENDING", delivery_date: "2024-03-10" },
    ],
  }).delivery).toBe("2024-03-05");
});
