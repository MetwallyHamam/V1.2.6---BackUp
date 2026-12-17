import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { api } from "../api/client";
import { PersonalNotesButton, PersonalNotesPreview } from "../components/PersonalNotes";

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({ user: { id: 3, user_type: "EMPLOYEE" } }),
}));
vi.mock("../api/client", () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
  apiErrorMessage: () => "Could not save",
}));

const pinnedNote = {
  id: 9, title: "Call Alfa Scan", body: "Ask which pricelist was affected.",
  pinned: true, archived_at: null, related_type: "TICKET", related_id: 42,
  updated_at: "2026-12-17T12:00:00+02:00", version: 1,
};

beforeEach(() => {
  vi.resetAllMocks();
});

function renderNotes() {
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={["/my-workspace"]}>
      <PersonalNotesButton />
      <PersonalNotesPreview />
    </MemoryRouter>
  </QueryClientProvider>);
}

it("autosaves a new note in the drawer and refreshes the workspace preview", async () => {
  const notes: object[] = [];
  vi.mocked(api.get).mockImplementation(async () => ({ data: notes.slice() }));
  vi.mocked(api.post).mockImplementation(async (_url, data) => {
    const note = { ...pinnedNote, ...(data as object), pinned: false };
    notes.push(note);
    return { data: note };
  });
  renderNotes();
  fireEvent.click(screen.getByRole("button", { name: "New note" }));

  const drawer = await screen.findByRole("dialog", { name: "My Notes" });
  fireEvent.change(within(drawer).getByRole("textbox", { name: "Note" }), { target: { value: "Check the installation" } });

  await waitFor(() => expect(within(drawer).getByRole("status")).toHaveTextContent("Saved"), { timeout: 3000 });
  expect(api.post).toHaveBeenCalledTimes(1);
  expect(api.post).toHaveBeenCalledWith("/personal-notes", {
    title: "", body: "Check the installation", related_type: null, related_id: null, color: "sun", priority: "normal",
    request_key: expect.any(String),
  });
  expect(await screen.findByText("Check the installation", { selector: "p" })).toBeInTheDocument();
});

it("prefills the to-do title and ticket from a workspace note", async () => {
  vi.mocked(api.get).mockResolvedValue({ data: [pinnedNote] });
  renderNotes();
  expect(await screen.findByText("Call Alfa Scan")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search active notes" }), { target: { value: "Alfa" } });
  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/personal-notes", {
    params: expect.objectContaining({ search: "Alfa" }),
  }));
  fireEvent.click(screen.getByRole("button", { name: "Create to-do" }));
  expect(screen.getByDisplayValue("Call Alfa Scan")).toBeInTheDocument();
  expect(screen.getByDisplayValue("42")).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();
});

