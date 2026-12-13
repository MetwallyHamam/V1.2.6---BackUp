import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import "../i18n/config";
import { ProjectHandoversPage } from "../pages/ProjectHandoversPage";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock("../api/client", () => ({ api, apiErrorMessage: () => "Save failed" }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({ hasPermission: () => true }) }));
vi.mock("../pages/QuickCreateClientDialog", () => ({ QuickCreateClientDialog: () => null }));

async function choose(label: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(await screen.findByRole("option", { name: option }));
}

test("changes the client from a delivered handover's row edit action", async () => {
  const handover = {
    id: 52, project_number: "PRJ-52", project_name: "Imported Delivery",
    client_id: 1, client_name: "MILLENSYS TEST", current_status: "DELIVERED",
    created_at: "2026-12-12T12:00:00Z", recipients: [], products: [],
    structured_pending_points: [], source_templates: [], comments: [],
  };
  const responses: Record<string, unknown> = {
    "/project-handovers": [handover],
    "/project-handovers/options/clients": [{ id: 1, name: "MILLENSYS TEST" }, { id: 2, name: "Gold Clinic" }],
    "/project-handovers/options/engineers": [],
    "/project-handovers/options/project-managers": [],
    "/project-handovers/options/products": [],
    "/project-handovers/options/scope-catalog": { modules: [], services: [], templates: [] },
  };
  api.get.mockImplementation(async (path: string) => ({ data: responses[path] }));
  api.patch.mockResolvedValue({ data: { ...handover, client_id: 2, client_name: "Gold Clinic" } });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProjectHandoversPage />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Edit project PRJ-52" }));
  const edit = screen.getByRole("dialog", { name: "Edit project handover" });
  fireEvent.mouseDown(within(edit).getByRole("combobox", { name: /client|customer/i }));
  fireEvent.click(await screen.findByRole("option", { name: "Gold Clinic" }));
  for (let step = 0; step < 5; step++) {
    fireEvent.click(within(edit).getByRole("button", { name: "Next" }));
  }
  fireEvent.click(within(edit).getByRole("button", { name: "Save changes" }));
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/project-handovers/52", expect.objectContaining({
    client_id: 2, current_status: "DELIVERED",
  })));
});

test("delivers multiple modules with separate pending-point scope and preserved customization details", async () => {
  const responses: Record<string, unknown> = {
    "/project-handovers": [],
    "/project-handovers/options/clients": [{ id: 1, name: "North Clinic" }],
    "/project-handovers/options/engineers": [{ id: 2, full_name: "Support Engineer" }],
    "/project-handovers/options/project-managers": [{ id: 3, full_name: "Project Owner" }],
    "/project-handovers/options/warranty-terms": [{
      id: 21, number: "W-21", start_date: "2028-01-30", end_date: "2028-02-27",
    }],
    "/project-handovers/options/products": [{ id: 4, name: "Care Platform" }],
    "/project-handovers/options/scope-catalog": {
      modules: [
        { id: 5, product_id: 4, name: "Patient Registry" },
        { id: 6, product_id: 4, name: "Audit Reports" },
        { id: 7, product_id: 8, name: "Unrelated Module" },
      ],
      services: [],
      templates: [],
    },
  };
  api.get.mockImplementation(async (path: string, config?: { params?: { search?: string } }) => ({
    data: path === "/project-handovers/options/clients" && config?.params?.search === "millensys"
      ? [{ id: 201, name: "Millensys Test", code: "MT" }, { id: 202, name: "Millensys Project", code: "MP" }]
      : responses[path],
  }));
  api.post.mockResolvedValue({
    data: {
      id: 1, project_name: "Clinic Rollout", project_number: "PRJ-1", client_name: "North Clinic",
      current_status: "DRAFT", recipients: [], products: [], structured_pending_points: [], comments: [],
    },
  });

  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProjectHandoversPage />
    </QueryClientProvider>,
  );
  const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
  fireEvent.click(screen.getByRole("button", { name: "New handover" }));
  const projectName = screen.getByRole("textbox", { name: /project name/i });
  fireEvent.change(projectName, { target: { value: "Clinic Rollout" } });
  fireEvent.change(screen.getByLabelText("Linked company project number (optional)"), {
    target: { value: "CO-001" },
  });
  const clientSearch = screen.getByRole("combobox", { name: /client|customer/i });
  act(() => clientSearch.focus());
  fireEvent.change(clientSearch, { target: { value: "millensys" } });
  await waitFor(() => expect(api.get).toHaveBeenCalledWith(
    "/project-handovers/options/clients",
    expect.objectContaining({ params: expect.objectContaining({ search: "millensys" }) }),
  ));
  expect(await screen.findByRole("option", { name: /Millensys Test/ })).toBeVisible();
  fireEvent.click(screen.getByRole("option", { name: /Millensys Project/ }));
  next();

  fireEvent.mouseDown(screen.getByRole("combobox", { name: /project manager/i }));
  expect(screen.queryByRole("option", { name: "Support Engineer" })).toBeNull();
  fireEvent.click(await screen.findByRole("option", { name: "Project Owner" }));
  expect(screen.queryByRole("textbox", { name: /pm email/i })).toBeNull();
  next();

  await choose("Product", "Care Platform");
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Modules (optional)" }));
  expect(screen.queryByRole("option", { name: "Unrelated Module" })).toBeNull();
  fireEvent.click(await screen.findByRole("option", { name: "Patient Registry" }));
  fireEvent.click(screen.getByRole("option", { name: "Audit Reports" }));
  fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
  next();

  fireEvent.change(screen.getByRole("textbox", { name: "Integrations" }), {
    target: { value: "ERP interface" },
  });
  next();
  fireEvent.change(screen.getByLabelText("Warranty months"), { target: { value: "1" } });
  fireEvent.change(screen.getByLabelText("Acceptance date"), { target: { value: "2028-01-31" } });
  fireEvent.click(screen.getByRole("button", { name: /add pending point/i }));
  await choose("Product", "Care Platform / Audit Reports");
  fireEvent.change(screen.getByRole("textbox", { name: /pending point description/i }), {
    target: { value: "Confirm access" },
  });
  next();

  const wizard = screen.getByRole("dialog");
  expect(within(wizard).getByRole("heading", { name: "Review" })).toBeVisible();
  fireEvent.click(within(wizard).getByRole("button", { name: "Back" }));
  next();
  expect(within(wizard).getByText(/Estimated last covered day.*2028-02-28/)).toBeVisible();
  expect(await within(wizard).findByText(/Review the handover dates.*W-21/)).toBeVisible();
  fireEvent.click(within(wizard).getByRole("button", { name: "Submit for review" }));
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(within(wizard).getByRole("checkbox", { name: /confirm the acceptance date/i }));
  fireEvent.click(within(wizard).getByRole("button", { name: "Submit for review" }));

  await waitFor(() => expect(api.post).toHaveBeenCalledWith(
    "/project-handovers",
    expect.objectContaining({
      project_name: "Clinic Rollout",
      current_status: "READY",
      client_id: 202,
      project_manager_user_id: 3,
      company_project_number: "CO-001",
      warranty_months: 1,
      warranty_start_date: "2028-01-31",
      customizations: expect.objectContaining({ integrations: "ERP interface" }),
      products: [
        expect.objectContaining({ product_id: 4, product_module_id: 5 }),
        expect.objectContaining({ product_id: 4, product_module_id: 6 }),
      ],
      structured_pending_points: [
        expect.objectContaining({ product_module_id: 6, description: "Confirm access" }),
      ],
    }),
  ));
}, 20_000);
