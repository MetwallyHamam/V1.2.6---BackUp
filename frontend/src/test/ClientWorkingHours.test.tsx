import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test, vi } from "vitest";
import { ClientWorkingHours } from "../components/ClientWorkingHours";

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../api/client", () => ({ api, apiErrorMessage: () => "Unable to save" }));

test("portal category drilldown keeps the report dates and links to the contributing ticket", async () => {
  const totals = {
    total_minutes: 62,
    categories: { SUPPORT: 0, MEETINGS: 0, CUSTOMIZATION: 0, IMPLEMENTATION: 0, DEVELOPMENT: 62 },
    historical: false,
  };
  api.get.mockImplementation(async (_path: string, options: { params: { category?: string } }) => ({
    data: options.params.category ? {
      ...totals,
      entries: [{
        source: "TICKET_WORKLOGS", minutes: 62, work_date: "2026-12-10",
        reference: "INC-2026-033989", ticket_id: 189, description: null,
      }],
    } : totals,
  }));

  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ClientWorkingHours clientId={17} portal dateFrom="2026-12-10" dateTo="2026-12-10" />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  fireEvent.click(await screen.findByRole("button", { name: /View Development working hours details/ }));
  const dialog = screen.getByRole("dialog", { name: "Development working hours" });
  expect(await within(dialog).findByRole("link", { name: "INC-2026-033989" })).toHaveAttribute("href", "/portal/tickets/189");
  expect(api.get).toHaveBeenLastCalledWith("/portal/client-profile/working-hours", expect.objectContaining({
    params: { client_id: 17, date_from: "2026-12-10", date_to: "2026-12-10", category: "DEVELOPMENT" },
  }));
});

test("staff can select Investigation when adding a manual activity", async () => {
  api.get.mockResolvedValue({
    data: { total_minutes: 0, categories: {}, historical: false },
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ClientWorkingHours clientId={17} canRecord dateFrom="2026-12-10" dateTo="2026-12-10" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Add activity" }));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Category" }));
  fireEvent.click(await screen.findByRole("option", { name: "Investigation" }));
  expect(screen.getByRole("combobox", { name: "Category" })).toHaveTextContent("Investigation");
});
