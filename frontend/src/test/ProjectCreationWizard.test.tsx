import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ProjectCreationWizard } from "../components/ProjectCreationWizard";
import { api } from "../api/client";

const storage = vi.hoisted(() => ({ draft: null as { version: number; checkpoint: unknown } | null }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => ({
  user: { id: 99 }, hasPermission: () => true,
}) }));
vi.mock("../api/client", () => ({
  api: {
    get: vi.fn(async (path: string) => ({ data: path === "/projects/options"
      ? {
        accounts: [], organizations: [], clients: [{ id: 41, name: "Primary clinic" }], teams: [],
        managers: [{ id: 21, name: "Portfolio manager", department_id: 9 },
          { id: 22, name: "Delivery engineer", department_id: 3 },
          { id: 23, name: "Support engineer", department_id: 7 }],
        departments: [{ id: 9, name: "Project Manger" }, { id: 3, name: "Implementation" }, { id: 7, name: "Support" }],
        delivery_scope_clients: [{ id: 42, name: "Additional clinic" }],
        products: [{ id: 1, name: "ERP" }, { id: 2, name: "HIS" }],
        modules: [{ id: 11, product_id: 1, name: "Inventory" }, { id: 12, product_id: 1, name: "Payroll" }],
      }
      : path === "/projects/wizard-draft" ? storage.draft
      : path === "/projects/wizard/contract-options" ? [{
        id: 70, name: "Clinic warranty", number: "W-070", status: "DRAFT",
        start_date: "2026-12-01", end_date: "2027-11-30",
      }]
      : path === "/contract-types" ? [{ id: 3, name: "Warranty" }]
      : path === "/business-calendars" ? [{ id: 4, name: "Standard hours" }]
      : path === "/clients/41/branches" ? [{ id: 17, name: "New branch" }] : [] })),
    post: vi.fn(),
    put: vi.fn(async (_path: string, body: { checkpoint: unknown }) => {
      storage.draft = { version: 1, checkpoint: body.checkpoint };
      return { data: { version: 1 } };
    }),
    delete: vi.fn(async () => { storage.draft = null; }),
  },
  apiErrorMessage: String,
}));

it("saves an incomplete checkpoint and blocks publishing until its checklist passes", async () => {
  storage.draft = null;
  const close = vi.fn();
  const wrapper = (resumeSavedDraft = false) => (
    <QueryClientProvider client={new QueryClient()}>
      <ProjectCreationWizard open resumeSavedDraft={resumeSavedDraft} onClose={close} onCreated={vi.fn()} />
    </QueryClientProvider>
  );
  const first = render(wrapper());
  const save = screen.getByRole("button", { name: "Save and exit" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.mouseDown(await screen.findByRole("combobox", { name: "Additional delivery customers" }));
  fireEvent.click(await screen.findByRole("option", { name: "Additional clinic" }));
  fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
  fireEvent.click(save);
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(storage.draft).toMatchObject({ checkpoint: { step: 0, form: { client_id: "", additional_client_ids: [42] } } });
  first.unmount();
  const saved = JSON.parse(JSON.stringify(storage.draft)) as { version: number; checkpoint: Record<string, unknown> };
  storage.draft = { ...saved, checkpoint: { ...saved.checkpoint, step: 1 } };
  const products = render(wrapper());
  fireEvent.click(await screen.findByRole("button", { name: "Resume draft" }));
  fireEvent.click(await screen.findByRole("button", { name: /^ERP/ }));
  expect(screen.getByRole("checkbox", { name: "Inventory" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Payroll" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
  fireEvent.click(screen.getByRole("button", { name: /^HIS/ }));
  fireEvent.click(screen.getByRole("button", { name: /^ERP/ }));
  expect(screen.getByRole("checkbox", { name: "Inventory" })).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Select all" }));
  expect(screen.getByRole("checkbox", { name: "Inventory" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Payroll" })).toBeChecked();
  products.unmount();
  storage.draft = { ...saved, checkpoint: {
    ...saved.checkpoint, step: 4,
    form: { ...(saved.checkpoint.form as object), product_ids: [1], module_ids: [11, 12] },
    phases: [{
      name: "Installation", planned_start_at: "2026-12-01T09:00", planned_end_at: "2026-12-01T11:00", product_ids: [1], module_ids: [11],
      tasks: [{ task_number: "", title: "Configure ERP", product_id: "", product_module_id: "", owner_user_id: "",
        planned_start_at: "2026-12-01T09:00", planned_end_at: "2026-12-01T10:00", estimate_minutes: "60" }],
    }],
  } };
  const planning = render(wrapper(true));
  expect(await screen.findByRole("combobox", { name: "Product" })).toHaveTextContent("ERP");
  const taskModule = screen.getByRole("combobox", { name: "Module (optional)" });
  expect(taskModule).toHaveTextContent("Inventory");
  fireEvent.mouseDown(taskModule);
  fireEvent.click(await screen.findByRole("option", { name: "Payroll" }));
  expect(taskModule).toHaveTextContent("Payroll");
  expect(screen.getByRole("checkbox", { name: "Payroll" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Save as template" }));
  const templateDialog = within(screen.getByRole("dialog", { name: "Save as template" }));
  fireEvent.change(templateDialog.getByRole("textbox", { name: "Template name" }), { target: { value: "ERP rollout" } });
  fireEvent.click(templateDialog.getByRole("button", { name: "Save template" }));
  expect(await templateDialog.findByText(/ERP rollout.*ready to reuse/)).toBeVisible();
  expect(api.post).toHaveBeenCalledWith("/project-templates", expect.objectContaining({ name: "ERP rollout", publish: true }));
  fireEvent.click(templateDialog.getByRole("button", { name: "Close" }));
  expect(await screen.findByRole("textbox", { name: "Task title" })).toHaveValue("Configure ERP");
  planning.unmount();
  // Simulate a resumed review after an earlier section became incomplete.
  storage.draft = { ...saved, checkpoint: { ...saved.checkpoint, step: 6 } };
  render(wrapper());
  fireEvent.click(await screen.findByRole("button", { name: "Resume draft" }));
  expect(screen.getByRole("heading", { name: "Publish readiness" })).toBeInTheDocument();
  expect(screen.getByText("Additional delivery customers: Additional clinic")).toBeVisible();
  expect(screen.getByRole("button", { name: "Publish to Implementation" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Review Customer" }));
  fireEvent.click(screen.getByRole("button", { name: "Discard saved draft" }));
  await waitFor(() => expect(storage.draft).toBeNull());
});

it.each(["existing", "draft"])("publishes a branch contract assignment in %s mode", async (mode) => {
  storage.draft = {
    version: 7,
    checkpoint: {
      step: 6,
      form: {
        kind: "CUSTOMER", account_id: "4", organization_id: "5", client_id: "41",
        additional_client_ids: [], branch_ids: [17], product_ids: [1], module_ids: [],
        project_number: "", name: "Clinic delivery", description: "", priority: "NORMAL",
        owning_department_id: "9", requested_department_id: "3", requested_team_id: "",
        project_manager_user_id: "21", intake_owner_user_id: "",
        planned_start_date: "2026-12-01", planned_end_date: "2026-12-02",
      },
      phases: [{
        name: "Delivery", planned_start_at: "2026-12-01T09:00", planned_end_at: "2026-12-01T12:00",
        product_ids: [1], module_ids: [],
        tasks: [{
          task_number: "", title: "Install ERP", product_id: "1", product_module_id: "",
          owner_user_id: "22", planned_start_at: "2026-12-01T09:00", planned_end_at: "2026-12-01T10:00",
          estimate_minutes: "60",
        }],
      }],
      documents: [], sourceVersionId: null, appliedTemplate: "",
    },
  };
  vi.mocked(api.post).mockImplementation(async (path) => ({
    data: path === "/projects/wizard/coverage" ? [] : { project_id: 100 },
  }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProjectCreationWizard open resumeSavedDraft onClose={vi.fn()} onCreated={vi.fn()} />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(api.get).toHaveBeenCalledWith("/clients/41/branches"));
  fireEvent.click(await screen.findByRole("button", { name: "Add contract assignment" }));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Coverage branch" }));
  fireEvent.click(await screen.findByRole("option", { name: "New branch" }));
  const publish = screen.getByRole("button", { name: "Publish to Implementation" });
  expect(publish).toBeDisabled();
  const draft = {
    contract_number: "W-071", name: "New warranty", contract_type_id: 3, calendar_id: 4,
    start_date: "2026-12-01", end_date: "2027-11-30",
  };
  if (mode === "draft") {
    fireEvent.click(screen.getByRole("button", { name: "Create draft contract" }));
    fireEvent.change(screen.getByLabelText("Contract number"), { target: { value: draft.contract_number } });
    fireEvent.change(screen.getByLabelText("Contract name"), { target: { value: draft.name } });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Contract type" }));
    fireEvent.click(await screen.findByRole("option", { name: "Warranty" }));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Business calendar" }));
    fireEvent.click(await screen.findByRole("option", { name: "Standard hours" }));
    fireEvent.change(screen.getByLabelText("Contract start"), { target: { value: draft.start_date } });
    expect(publish).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Contract end"), { target: { value: draft.end_date } });
  } else {
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Delivery contract" }));
    fireEvent.click(await screen.findByRole("option", { name: /W-070/ }));
  }
  expect(publish).toBeEnabled();
  fireEvent.click(publish);
  await waitFor(() => expect(api.post).toHaveBeenCalledWith("/projects/wizard", expect.objectContaining({
    publish: true,
    contract_assignments: [{
      client_id: 41, branch_id: 17, product_id: 1, product_module_id: null,
      ...(mode === "draft" ? { contract_id: null, draft } : { contract_id: 70 }),
    }],
  })));
});

it("defaults Internal ownership and delivery departments and preserves a resumed override", async () => {
  storage.draft = null;
  const close = vi.fn();
  const wrapper = () => (
    <QueryClientProvider client={new QueryClient()}>
      <ProjectCreationWizard open onClose={close} onCreated={vi.fn()} />
    </QueryClientProvider>
  );
  const first = render(wrapper());
  const save = screen.getByRole("button", { name: "Save and exit" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Project type" }));
  fireEvent.click(await screen.findByRole("option", { name: "Internal" }));
  expect(screen.queryByRole("combobox", { name: "Client" })).not.toBeInTheDocument();
  fireEvent.click(save);
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(storage.draft).toMatchObject({
    checkpoint: { form: { kind: "INTERNAL", client_id: "", additional_client_ids: [], branch_ids: [],
      owning_department_id: "9", requested_department_id: "3", project_manager_user_id: "" } },
  });
  first.unmount();
  const saved = vi.mocked(api.put).mock.calls.at(-1)?.[1] as { checkpoint: { form: object } };
  storage.draft = { version: 1, checkpoint: { ...saved.checkpoint, step: 2,
    form: { ...saved.checkpoint.form, requested_department_id: "7" },
  } };
  render(wrapper());
  fireEvent.click(await screen.findByRole("button", { name: "Resume draft" }));
  expect(await screen.findByRole("combobox", { name: "Requested delivery department" })).toHaveTextContent("Support");
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Project Manager" }));
  expect(await screen.findByRole("option", { name: "Portfolio manager" })).toBeVisible();
  expect(screen.queryByRole("option", { name: /engineer/i })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("option", { name: "Portfolio manager" }));
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Intake engineer (optional)" }));
  expect(await screen.findByRole("option", { name: "Support engineer" })).toBeVisible();
  expect(screen.queryByRole("option", { name: "Delivery engineer" })).not.toBeInTheDocument();
});

it("keeps navigation visible on step five and lets save and exit replace an existing checkpoint", async () => {
  storage.draft = {
    version: 4,
    checkpoint: {
      step: 0,
      form: { kind: "CUSTOMER", additional_client_ids: [] },
      phases: [],
      documents: [],
      sourceVersionId: null,
      appliedTemplate: "",
    },
  };
  vi.mocked(api.put).mockImplementationOnce(async (_path, data) => {
    const body = data as { expected_version: number; checkpoint: unknown };
    expect(body.expected_version).toBe(4);
    storage.draft = { version: 5, checkpoint: body.checkpoint };
    return { data: { version: 5 } } as Awaited<ReturnType<typeof api.put>>;
  });
  const close = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProjectCreationWizard open onClose={close} onCreated={vi.fn()} />
    </QueryClientProvider>,
  );

  const save = screen.getByRole("button", { name: "Save and exit" });
  await waitFor(() => expect(save).toBeEnabled());
  fireEvent.click(save);
  await waitFor(() => expect(close).toHaveBeenCalledOnce());

  storage.draft = {
    version: 5,
    checkpoint: {
      ...(storage.draft?.checkpoint as object),
      step: 4,
      phases: [{ name: "", planned_start_at: "", planned_end_at: "", product_ids: [], module_ids: [], tasks: [] }],
    },
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProjectCreationWizard open onClose={vi.fn()} onCreated={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole("button", { name: "Resume draft" }));
  expect(screen.getByRole("button", { name: "Next" })).toBeVisible();
  expect(screen.getByText(/To continue: Check phase dates and scope/)).toBeVisible();
});
