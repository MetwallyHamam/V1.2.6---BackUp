import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { api } from "../api/client";
import { PersonalTodos, TodoEditor, todoContextFromPath } from "../components/PersonalTodos";

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({ user: { id: 3, user_type: "EMPLOYEE" } }),
}));
vi.mock("../api/client", () => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
  apiErrorMessage: () => "Request failed",
}));

it("creates a ticket-linked personal to-do with an email reminder from the shared editor", async () => {
  const close = vi.fn();
  vi.mocked(api.post).mockResolvedValue({ data: {} });
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter><TodoEditor context={todoContextFromPath("/tickets/42")} onClose={close} /></MemoryRouter>
  </QueryClientProvider>);

  fireEvent.change(screen.getByLabelText("Title", { exact: false }), { target: { value: "Call the client" } });
  fireEvent.change(screen.getByLabelText("Reminder date and time"), { target: { value: "2099-12-17T10:30" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Email me as well" }));
  fireEvent.click(screen.getByRole("button", { name: "Ocean color" }));
  expect(screen.getByRole("button", { name: "Ocean color" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Priority" }));
  fireEvent.click(screen.getByRole("option", { name: "High" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(api.post).toHaveBeenCalledWith("/personal-todos", {
    title: "Call the client", due_at: null, reminder_at: "2099-12-17T10:30",
    email_reminder: true, related_type: "TICKET", related_id: 42, color: "ocean", priority: "high",
  });
});

it("opens a reminder link and completes the to-do through its card", async () => {
  const todo = {
    id: 9, title: "Check referral", due_at: null, reminder_at: null,
    email_reminder: false, related_type: null, related_id: null, completed_at: null,
    reminder_queued_at: null, version: 1,
  };
  vi.mocked(api.get).mockImplementation(async (url) => ({ data: url.endsWith("/9") ? todo : [todo] }));
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={["/my-workspace?todo=9"]}><PersonalTodos followLink /></MemoryRouter>
  </QueryClientProvider>);

  expect(await screen.findByText("Check referral")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Complete" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/personal-todos/9/complete", { version: 1 }));
});

