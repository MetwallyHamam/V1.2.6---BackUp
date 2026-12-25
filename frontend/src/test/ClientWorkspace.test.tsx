import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { expect, test, vi } from "vitest";
import "../i18n/config";
import { ClientWorkspace } from "../pages/ClientWorkspace";

vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({ hasPermission: () => false }) }));
vi.mock("../api/client", () => ({
  api: { get: async () => ({ data: { work_plan: [] } }) },
  apiErrorMessage: () => "Unable to load workspace",
}));

function CurrentSearch() {
  return <output aria-label="Current URL search">{useLocation().search}</output>;
}

test("Overview groups client reporting sections and preserves the date parameters when switching tabs", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/clients/17/profile?date_from=2026-12-01"]}>
        <ClientWorkspace clientId={17} lifecycle={<p>Lifecycle cards</p>} activity={<p>SLA cards</p>}
          workingHours={<p>Hours summary</p>} reportingFilters={<p>Reporting dates</p>} />
        <CurrentSearch />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const overview = screen.getByRole("tabpanel", { name: "Overview" });
  expect(within(overview).getByText("Lifecycle cards")).toBeVisible();
  expect(within(overview).getByText("SLA cards")).toBeVisible();
  expect(within(overview).getByText("Hours summary")).toBeVisible();
  expect(within(overview).getByText("Reporting dates")).toBeVisible();
  expect(within(overview).getByRole("link", { name: "Working Hours" })).toHaveAttribute("href", "#client-working-hours");
  expect(screen.queryByRole("tab", { name: "Reports & Sharing" })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("tab", { name: "Work Plan & Agenda" }));
  const plan = screen.getByRole("tabpanel", { name: "Work Plan & Agenda" });
  expect(await within(plan).findByText("No work plan items yet.")).toBeVisible();
  expect(screen.queryByText("Lifecycle cards")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Current URL search")).toHaveTextContent("?date_from=2026-12-01&workspace=plan");
});
