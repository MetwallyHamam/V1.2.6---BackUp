import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { api } from "../api/client";
import { TicketShareDialog } from "../components/TicketShareDialog";
import { copyText } from "../utils/clipboard";

vi.mock("../api/client", () => ({ api: { post: vi.fn() }, apiErrorMessage: () => "Could not share" }));
vi.mock("../utils/clipboard", () => ({ copyText: vi.fn() }));

it("copies the ticket details URL and queues an email to the selected employee", async () => {
  vi.mocked(copyText).mockResolvedValue(true);
  vi.mocked(api.post).mockResolvedValue({ data: { status: "queued" } });
  render(<QueryClientProvider client={new QueryClient()}>
    <TicketShareDialog ticket={{ id: 42, ticket_number: "INC-42", assigned_user_id: 7 }} onClose={vi.fn()} />
  </QueryClientProvider>);

  fireEvent.click(screen.getByRole("button", { name: "Copy ticket URL" }));
  const expected = new URL(`tickets/42`, new URL(import.meta.env.BASE_URL, window.location.origin)).href;
  await waitFor(() => expect(copyText).toHaveBeenCalledWith(expected));
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  expect(await screen.findByText("Ticket email queued.")).toBeInTheDocument();
  expect(api.post).toHaveBeenCalledWith("/tickets/42/share-email", {
    request_id: expect.any(String), recipient_email: null,
  });

  fireEvent.click(screen.getByRole("radio", { name: "Another employee" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Employee email" }), { target: { value: "reception@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Send email" }));
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/tickets/42/share-email", {
    request_id: expect.any(String), recipient_email: "reception@example.com",
  }));
});
