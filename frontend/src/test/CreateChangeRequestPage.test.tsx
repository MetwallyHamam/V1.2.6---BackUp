import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, test, vi } from "vitest";
import { CreateChangeRequestPage } from "../pages/CreateChangeRequestPage";
import "../i18n/config";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api/client", () => ({ api, apiErrorMessage: () => "Could not create request" }));

test("portal wizard preserves edits and submits a structured request without an effort estimate", async () => {
  api.get.mockImplementation(async (url: string) => ({
    data: url === "/ticket-types"
      ? [{ id: 7, code: "CHANGE_REQUEST", name: "Change Request" }]
      : {
          clients: [{ id: 4, name: "Alfa Scan" }], products: [{ id: 10, name: "Portal" }],
          modules: [{ id: 11, product_id: 10, name: "Reports" }],
          services: [{ id: 9, code: "10027", name: "General - Software Development (CR)", module_ids: [11] }],
        },
  }));
  api.post.mockResolvedValueOnce({ data: { id: 42 } })
    .mockRejectedValueOnce(new Error("Upload failed"))
    .mockResolvedValueOnce({ data: {} });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/portal/change-requests/create"]}>
        <Routes>
          <Route path="/portal/change-requests/create" element={<CreateChangeRequestPage portal />} />
          <Route path="/portal/change-requests/42" element={<p>Request created</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  expect(await screen.findByText("General - Software Development (CR)")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  fireEvent.mouseDown(screen.getByRole("combobox", { name: /product/i }));
  fireEvent.click(screen.getByRole("option", { name: "Portal" }));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: /module/i }));
  fireEvent.click(screen.getByRole("option", { name: "Reports" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toBeEnabled());
  expect(screen.queryByLabelText("Estimated effort (minutes)")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Exact screen or menu path"), { target: { value: "Reports / Scheduler" } });
  fireEvent.change(screen.getByLabelText("Screen URL"), { target: { value: "https://example.com/scheduler" } });
  click("Next");
  expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  const field = (name: string) => screen.getByRole("textbox", { name: (label) => label.startsWith(name) });
  const fill = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
  fill("Request title", "Improve scheduled reports");
  fill("Why is this change needed?", "Reduce manual work.");
  fill("What needs to change?", "Schedule the monthly report.");
  fill("Business impact", "Save time on reporting.");
  click("Next");
  fill("How will we know the change is successful?", "The report arrives on the first day of each month.");
  click("Back");
  expect(field("Request title")).toHaveValue("Improve scheduled reports");
  click("Next");
  click("Next");
  expect(screen.getByText("The report arrives on the first day of each month.")).toBeInTheDocument();
  expect(screen.getByText("Reports / Scheduler")).toBeInTheDocument();
  expect(screen.getByText("https://example.com/scheduler")).toBeInTheDocument();
  const file = new File(["screenshot"], "scheduler.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Add attachments"), { target: { files: [file] } });
  expect(screen.getByText("scheduler.png")).toBeInTheDocument();
  click("Create Change Request");
  expect(await screen.findByText(/The request was created/)).toBeInTheDocument();
  click("Retry attachments");

  expect(await screen.findByText("Request created")).toBeInTheDocument();
  const [url, payload] = api.post.mock.calls[0];
  expect(url).toBe("/portal/tickets");
  expect(payload).toMatchObject({
    ticket_type_id: 7, client_id: 4, service_id: 9, product_id: 10, product_module_id: 11,
    change_request: { purpose: "Reduce manual work.", expected_result: "The report arrives on the first day of each month." },
  });
  expect(payload.change_request.detailed_description).toContain("Screen or menu path: Reports / Scheduler");
  expect(payload.change_request.detailed_description).toContain("Screen URL: https://example.com/scheduler");
  expect(payload).not.toHaveProperty("estimated_effort_minutes");
  expect(api.post.mock.calls.map(([endpoint]) => endpoint)).toEqual([
    "/portal/tickets", "/tickets/42/attachments", "/tickets/42/attachments",
  ]);
  expect(api.post.mock.calls[2][1].get("file")).toBe(file);
});
