import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { LoginPage, implementationLoginDestination, loginDestination, supportAssistantLoginDestination } from "../pages/LoginPage";
import "../i18n/config";

test("renders login page", () => {
  const { container } = render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>,
  );
  expect(screen.getByLabelText(/username or email/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  const animatedBackground = container.querySelector(
    '[data-login-background="grid-drift ambient-glow"]',
  );
  expect(animatedBackground).toBeInTheDocument();
  const orbitWrapper = container.querySelector('[data-login-orbits="true"]');
  expect(orbitWrapper).toBeInTheDocument();
  expect(orbitWrapper).toHaveStyle({ zIndex: "1" });
  expect(
    orbitWrapper?.querySelectorAll(":scope > [data-orbit-ring]") ?? [],
  ).toHaveLength(2);
});

test("manual logout sends the next account to its own default page", () => {
  expect(
    loginDestination(
      { require_password_change: false, default_page: "dashboard" },
      { manualLogout: true, from: { pathname: "/tickets/42" } },
      "/clients/7/profile",
    ),
  ).toBe("/dashboard");
});

test("uses the configured Create Ticket landing for Call Center in both sign-in flows", () => {
  const agent = {
    require_password_change: false,
    default_page: "ticket-create",
    user_type: "EMPLOYEE" as const,
    permissions: ["support_assistant.call_center.access", "ticket.create"],
  };
  expect(loginDestination(agent, { from: { pathname: "/" } }, "/tickets/42", "/support-workspace")).toBe("/tickets/create");
  expect(loginDestination(agent, { manualLogout: true }, null, "/support-workspace")).toBe("/tickets/create");
  expect(loginDestination(agent, { from: { pathname: "/tickets/42" } }, null)).toBe("/tickets/42");
  expect(supportAssistantLoginDestination(agent, { from: { pathname: "/support-assistant-app" } }))
    .toBe("/support-assistant-app/tickets/create");
  expect(supportAssistantLoginDestination(agent, { from: { pathname: "/support-assistant-app/tickets/42" } }))
    .toBe("/support-assistant-app/tickets/42");
  expect(supportAssistantLoginDestination({ ...agent, permissions: ["support_assistant.call_center.access"] }, null))
    .toBe("/support-assistant-app");
});

test("client portal login never restores an employee page", () => {
  expect(
    loginDestination(
      {
        require_password_change: false,
        default_page: "dashboard",
        user_type: "CLIENT_PORTAL",
      },
      { from: { pathname: "/system", search: "?tab=general" } },
      "/tickets/42",
    ),
  ).toBe("/portal");
});

test("renders the Implementation sign-in page with a link to the MIHUB sign-in", () => {
  render(<MemoryRouter><AuthProvider><LoginPage implementation /></AuthProvider></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "Implementation sign-in" })).toBeVisible();
  expect(screen.getByRole("link", { name: "MIHUB sign-in" })).toHaveAttribute("href", "/login");
});

test("keeps Implementation login inside its authorized entry and password flow", () => {
  const user = { user_type: "EMPLOYEE", require_password_change: false, permissions: ["workspace.implementation.access"] };
  expect(implementationLoginDestination(user, { from: { pathname: "/tickets/42" } })).toBe("/implementation");
  expect(implementationLoginDestination(user, { from: { pathname: "/implementation-workspace", search: "?view=capacity" } }))
    .toBe("/implementation-workspace?view=capacity");
  expect(implementationLoginDestination({ ...user, require_password_change: true }, null)).toBe("/implementation/change-password");
  expect(implementationLoginDestination({ ...user, permissions: [] }, null)).toBe("/unauthorized");
  expect(implementationLoginDestination({ ...user, user_type: "CLIENT_PORTAL" }, null)).toBe("/portal");
});
