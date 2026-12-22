import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import "../i18n/config";
import { BulkTicketResolutionGrid } from "../components/BulkTicketResolutionGrid";
import type { TicketResolutionFields } from "../components/SupportTicketResolutionDialog";

vi.mock("../api/client", () => ({
  api: { get: vi.fn(async () => ({ data: [] })) },
}));

const tickets = [
  { id: 1, version: 1, ticket_number: "SR-1", subject: "Report issue", resolution_summary: "Fixed the report." },
  { id: 2, version: 1, ticket_number: "SR-2", subject: "Network issue", resolution_summary: "Fixed the connection." },
];
const cause = { id: 10, name: "Configuration" };

function Grid() {
  const [drafts, setDrafts] = useState<Record<number, TicketResolutionFields>>({});
  return <BulkTicketResolutionGrid
    tickets={tickets}
    drafts={drafts}
    causes={[cause]}
    issues={{}}
    failures={{}}
    onRefresh={() => {}}
    changeRequest={() => false}
    onApplyCause={(root_cause_ids) => setDrafts(Object.fromEntries(tickets.map((ticket) => [
      ticket.id, { ...drafts[ticket.id] ?? ticket, root_cause_ids },
    ])))}
    onUpdate={(id, draft) => setDrafts((current) => ({ ...current, [id]: draft }))}
    pending={false}
  />;
}

test("applies a shared root cause and then edits one ticket summary in a second dialog", async () => {
  render(<QueryClientProvider client={new QueryClient()}><Grid /></QueryClientProvider>);
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Root causes to apply" }));
  fireEvent.click(await screen.findByRole("option", { name: cause.name }));
  fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
  fireEvent.click(await screen.findByRole("button", { name: "Apply to all tickets" }));

  const report = within(screen.getByText("SR-1").closest("tr")!);
  const network = within(screen.getByText("SR-2").closest("tr")!);
  expect(report.getByRole("combobox", { name: "Root causes" })).toHaveTextContent(cause.name);
  expect(network.getByRole("combobox", { name: "Root causes" })).toHaveTextContent(cause.name);
  fireEvent.click(report.getByRole("button", { name: "Edit" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText("Report issue")).toBeInTheDocument();
  fireEvent.change(dialog.getByRole("textbox", { name: "Resolution" }), {
    target: { value: "Restored the report configuration." },
  });
  fireEvent.click(dialog.getByRole("button", { name: "Save" }));

  expect(report.getByRole("textbox", { name: "Resolution" })).toHaveValue("Restored the report configuration.");
  expect(network.getByRole("textbox", { name: "Resolution" })).toHaveValue("Fixed the connection.");
});
