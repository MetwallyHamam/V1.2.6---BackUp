import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import "../i18n/config";

const state = vi.hoisted(() => ({
  permissions: new Set<string>(),
  userType: undefined as "EMPLOYEE" | undefined,
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
}));
vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 41, user_type: state.userType },
    hasPermission: (permission: string) => state.permissions.has(permission),
  }),
}));
vi.mock("../api/client", () => ({
  api: { get: state.get, post: state.post, put: state.put, patch: state.patch },
  apiErrorMessage: () => "Could not save",
}));

import { SupportWorkspacePage } from "../pages/SupportWorkspacePage";

beforeEach(() => {
  state.permissions = new Set();
  state.userType = undefined;
  state.get.mockReset();
  state.post.mockReset();
  state.put.mockReset();
  state.patch.mockReset();
});

function authMe() {
  return {
    data: { permissions: [...state.permissions] },
    headers: {},
  };
}

function CurrentPath() {
  const location = useLocation();
  return <output aria-label="Current path" data-search={location.search}>{location.pathname}</output>;
}

function renderWorkspace(path = "/support-workspace") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <SupportWorkspacePage />
        <CurrentPath />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

test("saves Ops as the default and restores it on a fresh launch", async () => {
  state.permissions = new Set([
    "support_assistant.queue.view",
    "support_assistant.ops.view",
    "internal_operation.view",
  ]);
  let defaultTab = "queue";
  state.get.mockImplementation(async (url: string) => ({
    data: url === "/tickets/support-assistant/preferences"
      ? { default_tab: defaultTab, pinned_ticket_ids: [], custom_tabs: [] }
      : [],
    headers: { "x-total-count": "0" },
  }));
  state.put.mockImplementation(async (_url, data) => {
    defaultTab = data.default_tab;
    return { data };
  });

  const workspace = renderWorkspace("/support-assistant-app");
  fireEvent.contextMenu(screen.getByRole("tab", { name: "Ops" }));
  const setDefault = screen.getByRole("menuitem", { name: "Set as default tab" });
  await waitFor(() => expect(setDefault).not.toHaveClass("Mui-disabled"));
  fireEvent.click(setDefault);
  await waitFor(() => expect(state.put).toHaveBeenCalledWith(
    "/tickets/support-assistant/preferences",
    expect.objectContaining({ default_tab: "ops" }),
  ));
  workspace.unmount();

  const reopened = renderWorkspace("/support-assistant-app");
  await waitFor(() => expect(screen.getByRole("tab", { name: "Ops" })).toHaveAttribute("aria-selected", "true"));
  reopened.unmount();

  renderWorkspace("/support-assistant-app?tab=queue");
  await screen.findByRole("tab", { name: /Queue/, selected: true });
  expect(screen.getByRole("tab", { name: "Ops" })).toHaveAttribute("aria-selected", "false");
});

test.each([true, false])("closes a resolved ticket in place with existing details: %s", async (hasDetails) => {
  state.permissions = new Set([
    "support_assistant.mine.view",
    "ticket.change.status",
    "ticket.close",
  ]);
  const ticket = {
    id: 21,
    ticket_number: "INC-000021",
    subject: "Report did not load",
    priority: "P2",
    status_id: 4,
    assigned_user_id: 41,
    version: 3,
    created_at: "2026-09-07T09:00:00Z",
    updated_at: "2026-09-07T10:00:00Z",
    resolution_summary: hasDetails ? "Restored the report." : null,
    root_cause_summary: hasDetails ? "A stale configuration." : null,
  };
  state.get.mockImplementation(async (url: string) => ({
    data: url === "/ticket-statuses"
      ? [{ id: 4, code: "RESOLVED", name: "Resolved" }]
      : url === "/tickets/support-assistant/preferences"
        ? { default_tab: "resolved", pinned_ticket_ids: [], custom_tabs: [] }
        : url === "/tickets"
          ? [ticket]
          : url === "/root-causes"
            ? [{ id: 11, name: "Configuration" }]
            : [],
    headers: { "x-total-count": "1" },
  }));
  state.post.mockResolvedValue({ data: { ...ticket, status_id: 5 } });
  renderWorkspace("/support-assistant-app?tab=resolved");
  fireEvent.click(await screen.findByRole("button", { name: "Close ticket" }));

  if (!hasDetails) {
    const dialog = within(await screen.findByRole("dialog"));
    expect(state.post).not.toHaveBeenCalled();
    expect(dialog.getByRole("combobox", { name: /root causes/i })).toBeInTheDocument();
    expect(dialog.queryByRole("textbox", { name: /root cause/i })).not.toBeInTheDocument();
    fireEvent.click(await dialog.findByRole("button", { name: "Enter a custom root cause" }));
    expect(dialog.queryByRole("combobox", { name: /root causes/i })).not.toBeInTheDocument();
    fireEvent.change(dialog.getByRole("textbox", { name: /resolution/i }), {
      target: { value: "Restored the report." },
    });
    fireEvent.change(dialog.getByRole("textbox", { name: /root cause/i }), {
      target: { value: "A stale configuration." },
    });
    fireEvent.click(dialog.getByRole("button", { name: "Close ticket" }));
  }

  await waitFor(() => expect(state.post).toHaveBeenCalledWith(
    "/tickets/21/transition",
    expect.objectContaining({
      to_status_code: "CLOSED",
      version: 3,
      resolution_summary: "Restored the report.",
      root_cause_summary: "A stale configuration.",
    }),
  ));
  expect(screen.getByLabelText("Current path")).toHaveTextContent(/^\/support-assistant-app$/);
});

test.each([true, false])("requires Edit resolution independently of Resolve ticket: %s", async (allowed) => {
  state.permissions = new Set([
    "support_assistant.mine.view",
    allowed ? "ticket.resolution.edit" : "ticket.resolve",
  ]);
  const ticket = {
    id: 24,
    ticket_number: "INC-000024",
    subject: "Report restored",
    assigned_user_id: 41,
    priority: "P2",
    status_id: 4,
    version: 2,
    created_at: "2026-09-07T09:00:00Z",
    updated_at: "2026-09-07T10:00:00Z",
    resolution_summary: "Restarted the service.",
    root_cause_summary: "Connection timeout.",
  };
  state.get.mockImplementation(async (url: string) => ({
    data: url === "/ticket-statuses"
      ? [{ id: 4, code: "RESOLVED", name: "Resolved" }]
      : url === "/tickets/support-assistant/preferences"
        ? { default_tab: "resolved", pinned_ticket_ids: [], custom_tabs: [] }
        : url === "/tickets"
          ? [ticket]
          : [],
    headers: { "x-total-count": "1" },
  }));
  state.patch.mockResolvedValue({ data: { ...ticket, resolution_summary: "Reconfigured the service." } });
  renderWorkspace("/support-assistant-app?tab=resolved");
  await screen.findByText("INC-000024");

  if (!allowed) {
    expect(screen.queryByRole("button", { name: "Edit resolution" })).not.toBeInTheDocument();
    return;
  }
  fireEvent.click(await screen.findByRole("button", { name: "Edit resolution" }));
  const dialog = within(await screen.findByRole("dialog"));
  const summary = dialog.getByRole("textbox", { name: /resolution/i });
  expect(summary).toHaveValue("Restarted the service.");
  fireEvent.change(summary, { target: { value: "Reconfigured the service." } });
  fireEvent.click(dialog.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(state.patch).toHaveBeenCalledWith(
    "/tickets/24/resolution",
    expect.objectContaining({
      version: 2,
      resolution_summary: "Reconfigured the service.",
      root_cause_summary: "Connection timeout.",
    }),
  ));
  expect(state.post).not.toHaveBeenCalled();
});

test("Call Center opens the intake queue without the engineer workspace", async () => {
  state.permissions = new Set([
    "support_assistant.call_center.access",
    "support_assistant.call_center.pre_ticket_queue.view",
    "support_assistant.call_center.created_tickets.view",
    "support_assistant.queue.view",
    "ticket.pre_ticket.queue.view",
    "ticket.create",
    "ticket.view.own",
  ]);
  state.get.mockResolvedValue({ data: [], headers: { "x-total-count": "0" } });
  renderWorkspace();

  expect(screen.getByRole("heading", { name: "Call Center Assistant" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Create ticket" })).toHaveAttribute("href", "/tickets/create");
  expect(screen.getAllByRole("tab")).toHaveLength(2);
  await waitFor(() => expect(state.get).toHaveBeenCalledWith("/pre-tickets/queue", expect.anything()));
  expect(state.get.mock.calls.map(([path]) => path)).not.toContain("/tickets");
  expect(state.get.mock.calls.map(([path]) => path)).not.toContain("/pre-tickets/mine");
  fireEvent.click(screen.getByRole("tab", { name: "Tickets I created" }));
  await waitFor(() => expect(state.get).toHaveBeenCalledWith("/tickets", {
    params: { created_by_user_id: "41", limit: 20 },
  }));
});

test.each([
  { action: "Workflow", search: "?action=status" },
  { action: "Add child ticket", search: "?action=add-child" },
])("standalone Call Center can open $action from its recent-ticket menu", async ({ action, search }) => {
  state.permissions = new Set([
    "support_assistant.call_center.access",
    "support_assistant.call_center.created_tickets.view",
    "ticket.view.own",
    "ticket.change.status",
  ]);
  state.get.mockImplementation((url: string) => Promise.resolve(
    url === "/auth/me" ? authMe() : {
      data: url === "/tickets" ? [
        { id: 7, ticket_number: "INC-000007", subject: "Open intake ticket", assigned_user_id: 41, status_code: "ASSIGNED" },
        { id: 8, ticket_number: "INC-000008", subject: "Closed intake ticket", status_code: "CLOSED" },
      ] : [],
      headers: {},
    },
  ));
  renderWorkspace("/support-assistant-app?cc_view=recent");

  const closed = await screen.findByText("Closed intake ticket");
  fireEvent.contextMenu(closed, { clientX: 30, clientY: 40 });
  expect(screen.getByRole("menuitem", { name: /Add child ticket/ })).toHaveAttribute("aria-disabled", "true");
  fireEvent.contextMenu(screen.getByText("Open intake ticket"), { clientX: 35, clientY: 45 });
  fireEvent.click(screen.getByRole("menuitem", { name: action }));

  expect(screen.getByRole("status", { name: "Current path" })).toHaveTextContent("/support-assistant-app/tickets/7");
  expect(screen.getByRole("status", { name: "Current path" })).toHaveAttribute("data-search", search);
});

test("Call Center tabs require their own display and underlying access permissions", () => {
  state.permissions = new Set([
    "support_assistant.call_center.access",
    "support_assistant.call_center.pre_ticket_queue.view",
    "support_assistant.call_center.own_pre_tickets.view",
    "ticket.pre_ticket.queue.view",
    "ticket.view.own",
  ]);
  state.get.mockImplementation((url: string) =>
    Promise.resolve(url === "/auth/me" ? authMe() : { data: [], headers: {} }),
  );
  renderWorkspace("/support-assistant-app?cc_view=recent");

  expect(screen.getAllByRole("tab")).toHaveLength(1);
  expect(screen.getByRole("tab")).toHaveAttribute("aria-selected", "true");
  expect(screen.queryByRole("tab", { name: "Tickets I created" })).not.toBeInTheDocument();
  expect(state.get.mock.calls.map(([path]) => path)).not.toContain("/pre-tickets/mine");
});

test("Call Center restores its default tab and honors a tab in the URL", () => {
  state.permissions = new Set([
    "support_assistant.call_center.access",
    "support_assistant.call_center.pre_ticket_queue.view",
    "support_assistant.call_center.created_tickets.view",
    "ticket.pre_ticket.queue.view",
    "ticket.view.own",
  ]);
  state.get.mockImplementation((url: string) =>
    Promise.resolve(url === "/auth/me" ? authMe() : { data: [], headers: {} }),
  );
  const storageKey = "mihub:call-center-default-tab:41";
  localStorage.removeItem(storageKey);
  try {
    const workspace = renderWorkspace("/support-assistant-app");
    const queueTab = screen.getByRole("tab", { selected: true }).textContent;
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Default tab" }));
    fireEvent.click(screen.getByRole("option", { name: "Tickets I created" }));
    workspace.unmount();

    const reopened = renderWorkspace("/support-assistant-app");
    expect(screen.getByRole("tab", { name: "Tickets I created", selected: true })).toBeInTheDocument();
    reopened.unmount();

    renderWorkspace("/support-assistant-app?cc_view=queue");
    expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(queueTab ?? "");
  } finally {
    localStorage.removeItem(storageKey);
  }
});

test("standalone Call Center uses the familiar assistant and keeps ticket creation in the app", () => {
  state.permissions = new Set([
    "support_assistant.call_center.access",
    "ticket.create",
    "ticket.view.own",
  ]);
  state.get.mockImplementation((url: string) =>
    Promise.resolve(url === "/auth/me" ? authMe() : { data: [], headers: {} }),
  );
  renderWorkspace("/support-assistant-app");

  expect(screen.getByText("Support Assistant", { exact: true })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Call Center Assistant" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "User profile" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Language" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Create ticket" }));
  expect(screen.getByRole("status", { name: "Current path" })).toHaveTextContent("/support-assistant-app/tickets/create");
});

test("standalone Call Center can close shortcut ticket creation without leaving its tab", async () => {
  state.userType = "EMPLOYEE";
  state.permissions = new Set([
    "support_assistant.call_center.access",
    "ticket.create",
    "ticket.pre_ticket.create",
    "work_assignment.create",
    "visit.field.create.self",
  ]);
  state.get.mockImplementation((url: string) =>
    Promise.resolve(url === "/auth/me" ? authMe() : { data: [], headers: {} }),
  );
  renderWorkspace("/support-assistant-app?cc_view=queue");

  fireEvent.click(screen.getByRole("button", { name: "Quick actions" }));
  expect(screen.getByRole("menuitem", { name: "Add to-do" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Create ticket" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Create Pre-Ticket" })).toBeInTheDocument();
  expect(screen.queryByRole("menuitem", { name: "Add task" })).not.toBeInTheDocument();
  expect(screen.queryByRole("menuitem", { name: "Request field visit" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("menuitem", { name: "Create ticket" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(await within(dialog).findByRole("button", { name: "Back" }));
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(screen.getByRole("status", { name: "Current path" })).toHaveAttribute("data-search", "?cc_view=queue");
});

test("a Pre-Ticket-only user opens the available module without loading tickets", async () => {
  state.permissions = new Set([
    "ticket.pre_ticket.create",
    "ticket.pre_ticket.view.own",
    "support_assistant.pre_ticket.view",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : Promise.resolve({
          data: [
            {
              id: 1,
              pre_ticket_number: "PRE-000001",
              title: "RIS workstation",
              proposed_priority: "P2",
              status: "SUBMITTED",
              submitted_at: "2026-09-06T10:00:00Z",
            },
          ],
          headers: {},
        }),
  );
  renderWorkspace();
  expect(await screen.findByText("PRE-000001")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Create ticket" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Create pre-ticket" }),
  ).not.toBeInTheDocument();
  expect(state.get).toHaveBeenCalledWith(
    "/pre-tickets/mine",
    expect.objectContaining({
      params: expect.objectContaining({ unconverted_only: true }),
    }),
  );
  expect(state.get).not.toHaveBeenCalledWith("/tickets", expect.anything());
});

test("an authorized ticket user receives the compact open queue", async () => {
  state.permissions = new Set([
    "ticket.view.team",
    "ticket.copy",
    "ticket.change.status",
    "ticket.escalate",
    "ticket.create",
    "support_assistant.queue.view",
    "support_assistant.ops.view",
    "internal_operation.view",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [{ id: 1, code: "NEW", name: "New" }],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : url === "/internal-operations"
            ? Promise.resolve({ data: [], headers: {} })
            : url === "/bugs/by-ticket/7"
              ? Promise.resolve({
                  data: { client_id: 1, title: "Payment callback", observed: "The payment callback failed." },
                  headers: {},
                })
            : Promise.resolve({
                data: [
                  {
                    id: 7,
                    ticket_number: "INC-000007",
                    subject: "Payment callback",
                    client_name: "Millensys",
                    priority: "P1",
                    status_id: 1,
                    version: 3,
                    sla_resolution_target_minutes: 60,
                    sla_actual_business_minutes: 15,
                    updated_at: "2026-09-06T10:00:00Z",
                  },
                ],
                headers: { "x-total-count": "1" },
              }),
  );
  renderWorkspace();
  expect(await screen.findByText("INC-000007")).toBeInTheDocument();
  const queueRequests = state.get.mock.calls.filter(([url, config]) =>
    url === "/tickets" && config?.params?.assistant_module === "queue");
  expect(queueRequests.filter(([, config]) => !config?.params?.count_only)).toHaveLength(1);
  expect(queueRequests.some(([, config]) => config?.params?.count_only)).toBe(true);
  const opsTab = screen.getByRole("tab", { name: "Ops" });
  expect(opsTab).not.toHaveAttribute("href");
  fireEvent.click(opsTab);
  expect(await screen.findByText("My operations")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: /Queue/ }));
  fireEvent.contextMenu(screen.getByRole("tab", { name: /Queue/ }));
  const tabMenu = screen.getByRole("menu");
  expect(tabMenu).toHaveTextContent("Set as default tab");
  expect(tabMenu).not.toHaveTextContent("Ops");
  expect(tabMenu).not.toHaveTextContent("Copy to new ticket");
  fireEvent.click(screen.getByRole("menuitem", { name: "Set as default tab" }));
  expect(
    screen.queryByText(
      "A compact operational workspace using your existing MIHUB access.",
    ),
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "About Support Assistant" }),
  );
  expect(
    screen.getByText(
      "A compact operational workspace using your existing MIHUB access.",
    ),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Open MIHUB" }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Assistant width" }));
  expect(
    screen.getByRole("menuitem", { name: "Compact · 480 px" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("menuitem", { name: "Standard · 760 px" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("menuitem", { name: "Wide · 1080 px" }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("menuitem", { name: "Compact · 480 px" }));
  expect(
    screen.getByRole("button", { name: "Expanded mode" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Resize Support Assistant" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Millensys")).toBeInTheDocument();
  expect(screen.getByText("New")).toBeInTheDocument();
  expect(screen.getByText("SLA: 45 min remaining")).toBeInTheDocument();
  expect(
    screen.getByLabelText(
      "INC-000007 draggable ticket card; right-click for actions",
    ),
  ).not.toHaveAttribute("data-sla-alert");
  expect(
    screen.queryByRole("button", { name: "Create ticket" }),
  ).not.toBeInTheDocument();
  fireEvent.contextMenu(
    screen.getByLabelText(
      "INC-000007 draggable ticket card; right-click for actions",
    ),
  );
  expect(
    screen.getByRole("menuitem", { name: "Pin to top" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Copy to new ticket" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Workflow" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Add child ticket" })).not.toHaveAttribute("aria-disabled", "true");
  expect(
    screen.queryByRole("button", { name: "More ticket actions" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Open ticket" }),
  ).not.toBeInTheDocument();
  expect(state.get).toHaveBeenCalledWith(
    "/tickets",
    expect.objectContaining({
      params: expect.objectContaining({
        assistant_module: "queue",
        limit: 12,
        sort_by: "created_at",
        sort_direction: "asc",
      }),
    }),
  );
  expect(state.get).not.toHaveBeenCalledWith(
    "/tickets",
    expect.objectContaining({
      params: expect.objectContaining({ assistant_module: "ops" }),
    }),
  );
  fireEvent.click(screen.getByRole("menuitem", { name: "Report as bug" }));
  const report = await screen.findByText("Report bug", { selector: "h2" });
  expect(report).toBeInTheDocument();
  const dialog = screen.getByRole("dialog");
  expect(await within(dialog).findByRole("textbox", { name: "Title" })).toHaveValue("Payment callback");
  expect(state.get).toHaveBeenCalledWith("/bugs/by-ticket/7", expect.anything());
});

test("shows active SEV1 major incidents without a scheduler", async () => {
  state.permissions = new Set([
    "ticket.view.team",
    "support_assistant.queue.view",
    "major_incident.view",
  ]);
  state.get.mockImplementation((url: string) => {
    if (url === "/auth/me") return Promise.resolve(authMe());
    if (url === "/major-incident-portfolio")
      return Promise.resolve({
        data: [
          {
            id: 9,
            major_incident_number: "MI00000009",
            severity: "SEV1",
            status: "RESPONSE_ACTIVE",
            client_name: "Critical Client",
            subject: "Production outage",
            current_status_summary: "Response active",
          },
        ],
        headers: {},
      });
    if (url === "/ticket-statuses")
      return Promise.resolve({
        data: [{ id: 1, code: "NEW", name: "New" }],
        headers: {},
      });
    if (url === "/tickets/support-assistant/preferences")
      return Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} });
    if (url === "/system/site-settings")
      return Promise.resolve({ data: {}, headers: {} });
    return Promise.resolve({ data: [], headers: { "x-total-count": "0" } });
  });
  renderWorkspace();
  expect(
    await screen.findByText("Active major incidents require attention"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: /MI00000009.*SEV1.*Critical Client/ }),
  ).toBeInTheDocument();
  expect(state.get).toHaveBeenCalledWith("/major-incident-portfolio", {
    params: { limit: 50 },
  });
});

test("opens an engineer's at-risk ticket inside the installed Assistant", async () => {
  state.permissions = new Set([
    "ticket.view.team",
    "support_assistant.queue.view",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [{ id: 1, code: "NEW", name: "New", color: "#2563eb" }],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 8,
                  ticket_number: "INC-000008",
                  subject: "SLA approaching",
                  client_name: "Millensys",
                  priority: "P1",
                  status_id: 1,
                  version: 1,
                  sla_resolution_target_minutes: 60,
                  sla_actual_business_minutes: 31,
                  sla_overrun_minutes: 0,
                  sla_resolution_state: "RUNNING",
                  created_at: "2026-09-07T09:00:00Z",
                  updated_at: "2026-09-07T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "1" },
            }),
  );

  renderWorkspace("/support-assistant-app?tab=queue");

  const card = await screen.findByLabelText(
    "INC-000008 draggable ticket card; right-click for actions",
  );
  expect(card).toHaveAttribute("data-sla-alert", "near-breach");
  fireEvent.click(card);
  fireEvent.click(screen.getAllByRole("button", { name: "Open ticket" })[0]);
  expect(screen.getByLabelText("Current path")).toHaveTextContent("/support-assistant-app/tickets/8");
});

test("marks an overrun ticket as breached without the near-breach state", async () => {
  state.permissions = new Set([
    "ticket.view.team",
    "support_assistant.queue.view",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [{ id: 1, code: "NEW", name: "New", color: "#2563eb" }],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 10,
                  ticket_number: "INC-000010",
                  subject: "SLA breached",
                  client_name: "Millensys",
                  priority: "P1",
                  status_id: 1,
                  version: 1,
                  sla_resolution_target_minutes: 60,
                  sla_actual_business_minutes: 65,
                  sla_overrun_minutes: 5,
                  sla_resolution_state: "RUNNING",
                  created_at: "2026-09-07T09:00:00Z",
                  updated_at: "2026-09-07T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "1" },
            }),
  );

  renderWorkspace();

  expect(
    await screen.findByLabelText(
      "INC-000010 draggable ticket card; right-click for actions",
    ),
  ).toHaveAttribute("data-sla-alert", "breached");
});

test("self assignment calls the existing claim endpoint with optimistic version", async () => {
  state.permissions = new Set([
    "ticket.view.team",
    "ticket.assign.self",
    "support_assistant.queue.view",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [{ id: 1, code: "NEW", name: "New" }],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 9,
                  ticket_number: "INC-000009",
                  subject: "RIS is unavailable",
                  client_name: "Hospital",
                  priority: "P2",
                  status_id: 1,
                  version: 6,
                  updated_at: "2026-09-06T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "1" },
            }),
  );
  state.post.mockResolvedValue({ data: {} });
  renderWorkspace();
  fireEvent.click(await screen.findByRole("button", { name: "Claim ticket" }));
  await waitFor(() =>
    expect(state.post).toHaveBeenCalledWith("/tickets/9/claim", { version: 6 }),
  );
});

test("claim and start sends one atomic claim request", async () => {
  state.permissions = new Set([
    "ticket.assign.self",
    "ticket.change.status",
    "ticket.start.progress",
    "support_assistant.queue.view",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [{ id: 1, code: "NEW", name: "New", color: "#123456" }],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 12,
                  ticket_number: "INC-000012",
                  subject: "Queue work",
                  client_name: "Hospital",
                  priority: "P2",
                  status_id: 1,
                  assigned_user_id: 82,
                  is_shared_assignment: true,
                  version: 4,
                  updated_at: "2026-09-07T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "1" },
            }),
  );
  state.post.mockResolvedValue({ data: { version: 5 } });
  renderWorkspace();
  fireEvent.click(
    await screen.findByRole("button", { name: "Claim and start" }),
  );
  await waitFor(() => {
    expect(state.post).toHaveBeenCalledExactlyOnceWith("/tickets/12/claim", {
      version: 4,
      start_progress: true,
    });
  });
});

test("mine cards expose the operational lifecycle actions", async () => {
  state.permissions = new Set([
    "support_assistant.mine.view",
    "ticket.change.status",
    "ticket.start.progress",
    "ticket.resolve",
    "ticket.escalate",
    "ticket.assign.team",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [
              {
                id: 2,
                code: "IN_PROGRESS",
                name: "In progress",
                color: "#008577",
              },
            ],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 15,
                  ticket_number: "INC-000015",
                  subject: "My work",
                  assigned_user_id: 41,
                  priority: "P3",
                  status_id: 2,
                  version: 7,
                  updated_at: "2026-09-07T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "1" },
            }),
  );
  renderWorkspace();
  expect(
    await screen.findByRole("button", { name: "Resolve" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Pending" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Escalate" })).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Handover" }),
  ).not.toBeInTheDocument();
});

test("assigned Mine cards expose Start Progress", async () => {
  state.permissions = new Set([
    "support_assistant.mine.view",
    "ticket.change.status",
    "ticket.start.progress",
    "ticket.assign.team",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [
              { id: 5, code: "ASSIGNED", name: "Assigned", color: "#1976d2" },
            ],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 18,
                  ticket_number: "INC-000018",
                  subject: "Assigned work",
                  assigned_user_id: 41,
                  priority: "P3",
                  status_id: 5,
                  version: 3,
                  updated_at: "2026-09-07T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "1" },
            }),
  );
  state.post.mockResolvedValue({ data: { version: 4 } });
  renderWorkspace();
  await waitFor(() =>
    expect(state.get).toHaveBeenCalledWith(
      "/tickets",
      expect.objectContaining({
        params: expect.objectContaining({
          assistant_module: "mine",
          sort_by: "updated_at",
          sort_direction: "desc",
        }),
      }),
    ),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Start progress" }),
  );
  expect(screen.getByRole("button", { name: "Handover" })).toBeInTheDocument();
  await waitFor(() =>
    expect(state.post).toHaveBeenCalledWith("/tickets/18/transition", {
      to_status_code: "IN_PROGRESS",
      reason: "Work started from Support Assistant",
      version: 3,
    }),
  );
});

test("dragging Assistant cards saves the personal order", async () => {
  state.permissions = new Set(["support_assistant.mine.view"]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [{ id: 5, code: "ASSIGNED", name: "Assigned" }],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 21,
                  ticket_number: "INC-000021",
                  subject: "First",
                  assigned_user_id: 41,
                  priority: "P3",
                  status_id: 5,
                  version: 1,
                  created_at: "2026-09-07T11:00:00Z",
                  updated_at: "2026-09-07T11:00:00Z",
                },
                {
                  id: 20,
                  ticket_number: "INC-000020",
                  subject: "Second",
                  assigned_user_id: 41,
                  priority: "P3",
                  status_id: 5,
                  version: 1,
                  created_at: "2026-09-07T10:00:00Z",
                  updated_at: "2026-09-07T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "2" },
            }),
  );
  state.put.mockResolvedValue({ data: { pinned_ticket_ids: [20, 21] } });
  renderWorkspace();
  const first = await screen.findByLabelText(
    "INC-000021 draggable ticket card; right-click for actions",
  );
  const second = screen.getByLabelText(
    "INC-000020 draggable ticket card; right-click for actions",
  );
  const dataTransfer = {
    effectAllowed: "none",
    dropEffect: "none",
    setData: vi.fn(),
  };
  fireEvent.dragStart(first, { dataTransfer });
  fireEvent.dragOver(second, { dataTransfer });
  fireEvent.drop(second, { dataTransfer });
  await waitFor(() =>
    expect(state.put).toHaveBeenCalledWith(
      "/tickets/support-assistant/preferences",
      expect.objectContaining({ pinned_ticket_ids: [20, 21] }),
    ),
  );
});

test("resolved queue prioritizes oldest closure and exposes the close action", async () => {
  state.permissions = new Set([
    "support_assistant.mine.view",
    "ticket.change.status",
    "ticket.close",
  ]);
  state.get.mockImplementation(
    (url: string, config?: { params?: Record<string, unknown> }) =>
      url === "/auth/me"
        ? Promise.resolve(authMe())
        : url === "/ticket-statuses"
          ? Promise.resolve({
              data: [{ id: 8, code: "RESOLVED", name: "Resolved" }],
              headers: {},
            })
          : url === "/tickets/support-assistant/preferences"
            ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
            : Promise.resolve({
                data:
                  config?.params?.assistant_module === "resolved" &&
                  config?.params?.limit !== 1
                    ? [
                        {
                          id: 27,
                          ticket_number: "INC-000027",
                          subject: "Ready for closure",
                          assigned_user_id: 41,
                          assigned_user_name: "Ahmed Engineer",
                          priority: "P3",
                          status_id: 8,
                          version: 2,
                          created_at: "2026-09-01T08:00:00Z",
                          updated_at: "2026-09-08T09:00:00Z",
                          resolved_at: "2026-09-08T08:00:00Z",
                        },
                      ]
                    : [],
                headers: { "x-total-count": "1" },
              }),
  );
  renderWorkspace();
  fireEvent.click(
    await screen.findByRole("tab", { name: /Resolved awaiting closure/ }),
  );
  expect(
    await screen.findByRole("button", { name: "Close ticket" }),
  ).toBeInTheDocument();
  expect(screen.getByText(/Awaiting closure since/)).toBeInTheDocument();
  expect(screen.getByText("Closure details required")).toBeInTheDocument();
  expect(screen.getByText("Engineer: Ahmed Engineer")).toBeInTheDocument();
  await waitFor(() =>
    expect(state.get).toHaveBeenCalledWith(
      "/tickets",
      expect.objectContaining({
        params: expect.objectContaining({
          assistant_module: "resolved",
          incomplete_resolution_only: true,
          sort_by: "resolved_at",
          sort_direction: "asc",
        }),
      }),
    ),
  );
});

test("terminal Mine cards hide actions that cannot be performed", async () => {
  state.permissions = new Set([
    "support_assistant.mine.view",
    "ticket.change.status",
    "ticket.start.progress",
    "ticket.escalate",
    "ticket.assign.team",
  ]);
  state.get.mockImplementation((url: string) =>
    url === "/auth/me"
      ? Promise.resolve(authMe())
      : url === "/ticket-statuses"
        ? Promise.resolve({
            data: [
              { id: 3, code: "CLOSED", name: "Closed" },
              { id: 4, code: "RESOLVED", name: "Resolved" },
            ],
            headers: {},
          })
        : url === "/tickets/support-assistant/preferences"
          ? Promise.resolve({ data: { pinned_ticket_ids: [] }, headers: {} })
          : Promise.resolve({
              data: [
                {
                  id: 16,
                  ticket_number: "INC-000016",
                  subject: "Completed work",
                  assigned_user_id: 41,
                  priority: "P3",
                  status_id: 3,
                  version: 8,
                  updated_at: "2026-09-07T10:00:00Z",
                },
                {
                  id: 17,
                  ticket_number: "INC-000017",
                  subject: "Resolved work",
                  assigned_user_id: 41,
                  priority: "P3",
                  status_id: 4,
                  version: 9,
                  updated_at: "2026-09-07T10:00:00Z",
                },
              ],
              headers: { "x-total-count": "2" },
            }),
  );
  renderWorkspace();
  expect(await screen.findByText("INC-000016")).toBeInTheDocument();
  expect(screen.getByText("INC-000017")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Pending" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Escalate" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Handover" }),
  ).not.toBeInTheDocument();
});


test("opens and saves personal notes inside the standalone Assistant", async () => {
  state.userType = "EMPLOYEE";
  state.permissions = new Set(["support_assistant.call_center.access", "ticket.view.own"]);
  state.get.mockImplementation((url: string) =>
    Promise.resolve(url === "/auth/me" ? authMe() : { data: [], headers: {} }),
  );
  state.post.mockImplementation(async (_url: string, data: object) => ({
    data: { ...data, id: 9, version: 1 },
  }));
  const openWindow = vi.spyOn(window, "open").mockImplementation(() => null);

  try {
    renderWorkspace("/support-assistant-app?cc_view=recent");
    fireEvent.click(screen.getByRole("button", { name: "Open My Notes" }));
    const drawer = await screen.findByRole("dialog", { name: "My Notes" });
    fireEvent.click(within(drawer).getByRole("button", { name: "New note" }));
    fireEvent.change(within(drawer).getByRole("textbox", { name: "Note" }), {
      target: { value: "Follow up from the Assistant" },
    });
    await waitFor(() => expect(state.post).toHaveBeenCalledWith(
      "/personal-notes",
      expect.objectContaining({ body: "Follow up from the Assistant" }),
    ));
    await waitFor(() => expect(within(drawer).getByRole("status")).toHaveTextContent("Saved"));
    fireEvent.click(within(drawer).getByRole("button", { name: "Close My Notes" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "My Notes" })).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Quick actions" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Add note" }));
    expect(within(await screen.findByRole("dialog", { name: "My Notes" })).getByRole("textbox", { name: "Note" })).toHaveValue("");
    expect(openWindow).not.toHaveBeenCalled();
  } finally {
    openWindow.mockRestore();
  }
});


test("shows the selected client's active callers and filters as the agent types", async () => {
  state.userType = "EMPLOYEE";
  state.permissions = new Set([
    "support_assistant.call_center.access",
    "support_assistant.call_center.create_pre_ticket.view",
    "ticket.pre_ticket.create",
  ]);
  const client = { id: 15, name: "Client A", is_active: true, ticket_creation_allowed: true, ticket_count: 0 };
  state.get.mockImplementation(async (url: string) => {
    if (url === "/auth/me") return authMe();
    if (url === "/clients/ticket-options") return { data: [client] };
    if (url === "/ticket-contract-catalog") return { data: { products: [], modules: [], services: [] } };
    if (url === "/contacts") return { data: [
      { id: 7, full_name: "Mona Karim", phone_number: "(555) 0199", is_active: true },
      { id: 8, full_name: "Samir Adel", email: "samir@example.test", is_active: true },
      { id: 9, full_name: "Mona Inactive", is_active: false },
    ] };
    return { data: [] };
  });

  renderWorkspace("/support-assistant-app?cc_view=create");
  const clientField = screen.getByRole("combobox", { name: /client/i });
  fireEvent.mouseDown(clientField);
  fireEvent.click(await screen.findByRole("option", { name: /Client A/ }));
  await waitFor(() => expect(state.get).toHaveBeenCalledWith("/contacts", { params: { client_id: 15 } }));

  const caller = screen.getByRole("combobox", { name: /caller/i });
  expect(caller).toHaveAttribute("placeholder", "Name, mobile, or email");
  fireEvent.focus(caller);
  fireEvent.mouseDown(caller);
  expect(await screen.findByRole("option", { name: "Mona Karim" })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: "Samir Adel" })).toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Mona Inactive" })).not.toBeInTheDocument();
  fireEvent.change(caller, { target: { value: "S" } });
  expect(screen.queryByRole("option", { name: "Mona Karim" })).not.toBeInTheDocument();
  expect(screen.getByRole("option", { name: "Samir Adel" })).toBeInTheDocument();
  fireEvent.change(caller, { target: { value: "5550199" } });
  expect(await screen.findByRole("option", { name: "Mona Karim" })).toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Samir Adel" })).not.toBeInTheDocument();
  fireEvent.change(caller, { target: { value: "samir@" } });
  expect(await screen.findByRole("option", { name: "Samir Adel" })).toBeInTheDocument();
  fireEvent.change(caller, { target: { value: "Mona" } });
  expect(await screen.findByRole("option", { name: "Mona Karim" })).toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Mona Inactive" })).not.toBeInTheDocument();
});
