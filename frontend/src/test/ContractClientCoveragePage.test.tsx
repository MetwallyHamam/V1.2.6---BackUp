import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { ContractClientCoveragePage } from "../pages/ContractClientCoveragePage";

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(async (path: string) => ({
      data: path === "/clients/search-page"
        ? { items: [{ id: 41, name: "Primary clinic", code: "PC" }] }
        : { items: [{
          id: 70, number: "W-070", name: "Clinic warranty", type: "Warranty", status: "EXPIRED",
          start_date: "2026-01-01", end_date: "2026-12-01", snapshot_date: "2026-12-01",
          has_sla: true, sla: "Warranty SLA", uses_contract_level: false, renewal_owner: "Contract owner",
          renewal_stage: "PROPOSAL", renewal_outcome: null, successor_id: 71,
          warranty_follow_up_due: true,
          warranty_outstanding_scopes: ["New branch · ERP"],
          warranty_service_gaps: [{
            scope: "New branch · ERP", start_date: "2026-12-02", end_date: "2026-12-03", service_start_date: "2026-12-04",
          }],
          coverage: [{ id: 8, branch: "New branch", product: "ERP", covered: true }],
        }], next_offset: null },
    })),
  },
  apiErrorMessage: String,
}));

it("opens coverage and renewal workflows for an existing client", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><ContractClientCoveragePage /></MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Find a client" }));
  fireEvent.click(await screen.findByRole("option", { name: "Primary clinic · PC" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "No confirmed gap-free Service successor at warranty expiry",
  );
  expect(screen.getByRole("listitem")).toHaveTextContent("New branch · ERP");
  expect(screen.getByRole("listitem")).toHaveTextContent("2026-12-02 to 2026-12-03. Service starts 2026-12-04.");
  expect(screen.getByText(/Contract owner/)).toBeVisible();
  expect(screen.getByText("Warranty follow-up overdue")).toBeVisible();
  expect(screen.getByRole("link", { name: "Review warranty follow-up" })).toHaveAttribute("href", "/contracts?contract_id=70&tab=renewals");
  expect(screen.getByRole("link", { name: "Open successor" })).toHaveAttribute("href", "/contracts?contract_id=71");
});
