import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useEffect } from "react";
import { Link, MemoryRouter, useLocation, useSearchParams } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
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
  vi.mocked(api.get).mockImplementation(async (url) => ({
    data: url === "/tickets/42"
      ? { id: 42, ticket_number: "INC-42", subject: "Copy Pricelist delay" }
      : url === "/tickets" ? [] : [pinnedNote],
  }));
  renderNotes();
  expect(await screen.findByText("Call Alfa Scan")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox", { name: "Search active notes" }), { target: { value: "Alfa" } });
  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/personal-notes", {
    params: expect.objectContaining({ search: "Alfa" }),
  }));
  fireEvent.click(screen.getByRole("button", { name: "Create to-do" }));
  expect(screen.getByDisplayValue("Call Alfa Scan")).toBeInTheDocument();
  expect(await screen.findByDisplayValue("INC-42 · Copy Pricelist delay")).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();
});



afterEach(() => vi.unstubAllGlobals());

it("dismisses the desktop sidebar on outside click after saving a pending draft", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width:1200px"),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  vi.mocked(api.get).mockResolvedValue({ data: [] });
  let finishSave: ((response: { data: object }) => void) | undefined;
  vi.mocked(api.post).mockImplementation(() => new Promise((resolve) => { finishSave = resolve; }));
  renderNotes();
  fireEvent.click(screen.getByRole("button", { name: "New note" }));

  const sidebar = await screen.findByRole("complementary", { name: "My Notes" });
  const textbox = within(sidebar).getByRole("textbox", { name: "Note" });
  fireEvent.change(textbox, { target: { value: "Keep this draft" } });
  fireEvent.click(textbox);
  expect(sidebar).toBeVisible();
  await waitFor(() => expect(finishSave).toBeDefined(), { timeout: 3000 });
  fireEvent.click(document.body);
  expect(sidebar).toBeVisible();
  finishSave?.({ data: { ...pinnedNote, title: "", body: "Keep this draft", related_type: null, related_id: null, color: "sun", priority: "normal" } });
  await waitFor(() => expect(sidebar).not.toBeVisible(), { timeout: 3000 });
});

function CurrentRoute({ onRewrite }: { onRewrite: (rewrite: () => void) => void }) {
  const location = useLocation();
  const [, setSearchParams] = useSearchParams();
  useEffect(() => {
    onRewrite(() => setSearchParams({ priority: "high" }));
  }, [onRewrite, setSearchParams]);
  return <span>{location.pathname + location.search}</span>;
}

it("keeps the current note open when navigating away from My Workspace", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width:1200px"),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  vi.mocked(api.get).mockResolvedValue({ data: pinnedNote });
  let rewriteFilters: () => void = () => { throw new Error("Router is not ready"); };
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={["/my-workspace?notes=9"]}>
      <PersonalNotesButton />
      <Link to="/tickets?priority=medium">Tickets</Link>
      <CurrentRoute onRewrite={(rewrite) => { rewriteFilters = rewrite; }} />
    </MemoryRouter>
  </QueryClientProvider>);

  const editor = await screen.findByRole("textbox", { name: "Note" });
  fireEvent.click(screen.getByRole("link", { name: "Tickets" }));
  expect(await screen.findByText("/tickets?priority=medium&notes=9")).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Note" })).toBe(editor);

  act(() => rewriteFilters());
  expect(await screen.findByText("/tickets?priority=high&notes=9")).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Note" })).toBe(editor);

  fireEvent.click(document.body);
  expect(await screen.findByText("/tickets?priority=high")).toBeInTheDocument();
  await waitFor(() => expect(editor).not.toBeVisible());
});