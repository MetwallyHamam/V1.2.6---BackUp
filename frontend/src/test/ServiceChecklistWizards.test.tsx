import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ServiceChecklistsPage } from "../pages/ServiceChecklistsPage";
import { ServiceChecklistSchedulePanel } from "../pages/ServiceChecklistSchedulePanel";
import { SimpleChecklistWorkspace } from "../pages/SimpleChecklistWorkspace";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock("../api/client", () => ({ api, apiErrorMessage: () => "Request failed" }));
vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({ hasPermission: () => true, user: { id: 1 } }),
}));

function renderPage(page: React.ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{page}</QueryClientProvider>);
}

beforeEach(() => {
  const entries = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  });
  api.get.mockReset().mockResolvedValue({ data: [] });
  api.post.mockReset().mockResolvedValue({ data: {} });
  api.put.mockReset().mockImplementation(async (_url: string, draft: object) => ({
    data: { ...draft, version: 5, saved_at: "2026-12-14T10:00:00Z" },
  }));
});
afterEach(() => vi.unstubAllGlobals());

it("reviews a checklist template before saving it", async () => {
  renderPage(<ServiceChecklistsPage />);
  fireEvent.click(screen.getByRole("button", { name: "Set up checklist" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText(/Code/), { target: { value: "BACKUP" } });
  fireEvent.change(dialog.getByLabelText(/Template name/), { target: { value: "Backup verification" } });
  fireEvent.click(dialog.getByRole("button", { name: "Next" }));
  fireEvent.change(dialog.getByLabelText(/^Task/), { target: { value: "Check last backup" } });
  fireEvent.click(dialog.getByRole("button", { name: "Next" }));
  expect(dialog.getByText(/Check last backup/)).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole("button", { name: "Save template" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(
    "/service-checklists/templates",
    expect.objectContaining({ code: "BACKUP", items: [expect.objectContaining({ title: "Check last backup" })] }),
  ));
});

it("requires task evidence and a client summary before completing a checklist", async () => {
  const due = "2026-12-20T10:00:00Z";
  api.get.mockImplementation(async (url: string) => ({
    data: url.endsWith("/schedules") ? [{
      id: 1, client_id: 2, client_name: "Example Client", template_name: "Backup verification",
      is_active: true, is_paused: false, interval_days: 7, next_generate_at: due,
      last_occurrence_id: 77, last_status: "SCHEDULED", last_due_at: due,
      last_required_complete: 0, last_required_total: 2, last_evidence_gaps: 0,
    }] : {
      id: 77, occurrence_number: "CHK-77", client_name: "Example Client",
      template_name: "Backup verification", status: "SCHEDULED", due_at: due, version: 4,
      items: [{ id: 10, title: "Verify backup", instructions: "Confirm the latest backup.",
        state: "PENDING", is_required: true, responsibility: "MILLENSYS", evidence_type: "LINK", evidence_required: true },
        { id: 11, title: "Verify logs", instructions: "Confirm log cleanup.", resource_type: "CUSTOM", state: "PENDING", is_required: true, responsibility: "MILLENSYS", evidence_type: "LINK", evidence_required: true }],
    },
  }));
  renderPage(<SimpleChecklistWorkspace />);
  fireEvent.click(await screen.findByRole("button", { name: "Open checklist" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(await dialog.findByText("Confirm the latest backup.")).toBeInTheDocument();
  expect(dialog.getByText("Confirm log cleanup.")).toBeInTheDocument();
  expect(dialog.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  fireEvent.click(dialog.getByRole("button", { name: "Save progress" }));
  await dialog.findByText(/^Saved /);
  expect(api.put).toHaveBeenCalledWith(
    "/service-checklists/occurrences/77/execution-draft",
    expect.objectContaining({ version: 4, items: [expect.objectContaining({ state: "PENDING" }), expect.objectContaining({ state: "PENDING" })] }),
  );
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.mouseDown(dialog.getAllByRole("combobox", { name: "Result" })[0]);
  fireEvent.click(await screen.findByRole("option", { name: "Complete" }));
  fireEvent.click(dialog.getByRole("button", { name: "Complete checklist" }));
  expect(dialog.getByText(/Enter the verified path or URL/)).toBeInTheDocument();
  fireEvent.change(dialog.getByLabelText(/Verified backup path or URL/), { target: { value: "backups/latest" } });
  fireEvent.mouseDown(dialog.getAllByRole("combobox", { name: "Result" })[1]);
  fireEvent.click(await screen.findByRole("option", { name: "Complete" }));
  fireEvent.change(dialog.getByLabelText(/Verified resource path or URL/), { target: { value: "logs/cleanup" } });
  fireEvent.click(await dialog.findByRole("button", { name: "Complete checklist" }));
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.change(dialog.getByLabelText(/Client-visible completion summary/), { target: { value: "Latest backup verified." } });
  fireEvent.click(dialog.getByRole("button", { name: "Complete checklist" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(
    "/service-checklists/occurrences/77/quick-complete",
    expect.objectContaining({ version: 5, complete: true, items: [expect.objectContaining({ item_id: 10, choice: "DONE" }), expect.objectContaining({ item_id: 11, choice: "DONE" })] }),
  ));
});

it("keeps the assignment while reviewing a recurring schedule", async () => {
  api.get.mockImplementation(async (url: string) => ({
    data: url === "/clients" ? [{ id: 2, name: "Example Client" }]
      : url.endsWith("/assignees") ? [{ id: 1, full_name: "Example Engineer" }] : [],
  }));
  renderPage(<ServiceChecklistSchedulePanel templates={[
    { id: 3, name: "Backup verification", publication_status: "PUBLISHED", schedule_mode: "SCHEDULED" },
  ]} />);
  fireEvent.click(screen.getByRole("button", { name: "New schedule" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByLabelText(/Schedule name/), { target: { value: "Weekly backup" } });
  fireEvent.mouseDown(dialog.getByRole("combobox", { name: /Published scheduled template/ }));
  fireEvent.click(await screen.findByRole("option", { name: "Backup verification" }));
  fireEvent.mouseDown(dialog.getByRole("combobox", { name: /Client/ }));
  fireEvent.click(await screen.findByRole("option", { name: "Example Client" }));
  fireEvent.click(dialog.getByRole("button", { name: "Next" }));
  fireEvent.change(dialog.getByLabelText(/First occurrence/), { target: { value: "2026-12-20T10:00" } });
  fireEvent.click(dialog.getByRole("button", { name: "Next" }));
  expect(dialog.getByText("Client — Example Client")).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByRole("button", { name: "Activate schedule" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith(
    "/service-checklists/schedules",
    expect.objectContaining({ template_id: 3, client_id: 2, starts_at: "2026-12-20T10:00", interval_days: 7 }),
  ));
});
