import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { api } from "../api/client";
import { ContractRenewalsPanel } from "../pages/ContractRenewalsPanel";

const renewal = {
  id: 3,
  stage: "IDENTIFIED",
  owner_user_id: 5,
  target_close_date: "2026-12-20",
  reason: "Prepare the Service term",
  version: 1,
  lines: [{ id: 7, coverage_id: 10, outcome: "PENDING" }, { id: 8, coverage_id: 11, outcome: "PENDING" }],
};

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(async (path: string) => ({
      data: path.endsWith("/renewal-opportunities") ? [renewal]
        : path.endsWith("/renewal-owners") ? [{ id: 5, full_name: "Renewal owner" }] : [],
    })),
    post: vi.fn(async () => ({ data: {} })),
  },
  apiErrorMessage: String,
}));

it("starts the next Service term with the selected warranty branch", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ContractRenewalsPanel contractId={2} canManage warrantyEnd="2026-12-31" coverage={[
          { id: 10, label: "North branch", is_covered: true },
          { id: 11, label: "South branch", is_covered: true },
        ]} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Create Service contract draft" }));
  const dialog = within(screen.getByRole("dialog", { name: "Create Service contract draft" }));
  expect(dialog.getByLabelText("Service start date")).toHaveValue("2027-01-01");
  fireEvent.click(dialog.getByRole("checkbox", { name: "South branch" }));
  fireEvent.change(dialog.getByLabelText("Service contract number"), { target: { value: "SERVICE-NORTH" } });
  fireEvent.change(dialog.getByLabelText("Service contract name"), { target: { value: "North Service" } });
  fireEvent.change(dialog.getByLabelText("Service end date"), { target: { value: "2027-12-31" } });
  fireEvent.click(dialog.getByRole("button", { name: "Create and link draft" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/contracts/2/renewal-opportunities/3/service-draft", {
    contract_number: "SERVICE-NORTH", name: "North Service",
    start_date: "2027-01-01", end_date: "2027-12-31", coverage_ids: [10], version: 1,
  }));
});
