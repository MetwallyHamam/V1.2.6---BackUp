import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { LoginPage, implementationLoginDestination, loginDestination, supportAssistantLoginDestination } from "../pages/LoginPage";
import "../i18n/config";
import { appReturnPath, assistantLoginContext, initializeAppWindow, isSupportAssistantAppPath, isSupportAssistantWindow, navigationManifest, updateNavigationAppMetadata } from "../auth/supportAssistantApp";

test("renders login page", () => {
  render(
    <MemoryRouter>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </MemoryRouter>,
  );
  expect(screen.getByLabelText(/username or email/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  expect(screen.queryByText("MIHUB")).not.toBeInTheDocument();
  expect(screen.queryByText("Unified platform")).not.toBeInTheDocument();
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

test("uses the configured Create Ticket landing in MIHUB and the dedicated Assistant landing in the app", () => {
  const agent = {
    require_password_change: false,
    default_page: "ticket-create",
    user_type: "EMPLOYEE" as const,
    permissions: ["support_assistant.call_center.access", "ticket.create"],
  };
  expect(loginDestination(agent, { from: { pathname: "/" } }, "/tickets/42", "/support-workspace")).toBe("/tickets/create");
  expect(loginDestination(agent, { manualLogout: true }, null, "/support-workspace")).toBe("/tickets/create");
  expect(loginDestination(agent, { from: { pathname: "/tickets/42" } }, null)).toBe("/tickets/42");
  expect(loginDestination(agent, { from: { pathname: "/support-workspace", search: "?tab=mine" } }, null)).toBe("/support-workspace?tab=mine");
  expect(supportAssistantLoginDestination(agent, { from: { pathname: "/support-assistant-app" } }))
    .toBe("/support-assistant-app");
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

test("keeps the Assistant entry independent of global default pages and normalizes saved IIS URLs", () => {
  const engineer = { user_type: "EMPLOYEE", require_password_change: false, default_page: "dashboard" };
  expect(supportAssistantLoginDestination(engineer, null)).toBe("/support-assistant-app");
  expect(supportAssistantLoginDestination(engineer, { from: { pathname: "/support-assistant-app", search: "?tab=mine" } }))
    .toBe("/support-assistant-app?tab=mine");
  const saved = appReturnPath("/MILLENSYS/MIHUB/support-assistant-app?tab=mine", "/MILLENSYS/MIHUB/");
  expect(saved).toBe("/support-assistant-app?tab=mine");
  expect(appReturnPath("/MILLENSYS/MIHUB//other.example", "/MILLENSYS/MIHUB/")).toBeNull();
  expect(isSupportAssistantAppPath("/Support-Assistant-App/Login")).toBe(true);
  expect(isSupportAssistantWindow("support-assistant")).toBe(true);
  expect(isSupportAssistantWindow("support-hub")).toBe(false);
  expect(navigationManifest("/support-workspace")).toBe("mihub.webmanifest");
  expect(navigationManifest("/support-assistant-app/login")).toBe("manifest.webmanifest");
  expect(navigationManifest("/home")).toBe("mihub.webmanifest");
});

test("switches the installed Assistant identity and restores MIHUB metadata", () => {
  const originalNodes = new Set(document.head.children);
  const title = document.title;
  const base = "/MILLENSYS/MIHUB/";
  document.head.insertAdjacentHTML("beforeend", '<link rel="manifest" /><link rel="icon" /><link rel="apple-touch-icon" /><meta name="theme-color" />');
  try {
    updateNavigationAppMetadata("/support-assistant-app/login", base);
    expect(document.title).toBe("MIHUB Support Assistant");
    expect(document.querySelector('link[rel="manifest"]')?.getAttribute("href")).toBe(`${base}manifest.webmanifest`);
    expect(document.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe(`${base}support-assistant-icon-32.png`);
    expect(document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href")).toBe(`${base}support-assistant-icon-180.png`);
    updateNavigationAppMetadata("/home", base);
    expect(document.title).toBe("MIHUB");
    expect(document.querySelector('link[rel="manifest"]')?.getAttribute("href")).toBe(`${base}mihub.webmanifest`);
    expect(document.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe(`${base}mihub-brand-icon-32.png`);
    expect(document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href")).toBe(`${base}mihub-brand-icon-180.png`);
  } finally {
    for (const node of Array.from(document.head.children)) {
      if (!originalNodes.has(node) && node.matches('link[rel="manifest"],link[rel="icon"],link[rel="apple-touch-icon"],meta[name="theme-color"]')) node.remove();
    }
    document.title = title;
  }
});


test("keeps the Assistant login compact and independent of a global sign-in redirect", () => {
  expect(assistantLoginContext("/login", "support-assistant", "/home")).toBe(true);
  expect(assistantLoginContext("/login", "", "/support-assistant-app")).toBe(true);
  expect(assistantLoginContext("/login", "support-hub", "/home")).toBe(false);
  expect(supportAssistantLoginDestination({ require_password_change: false, default_page: "home" }, { from: { pathname: "/home" } })).toBe("/support-assistant-app");
  expect(supportAssistantLoginDestination({ require_password_change: false, default_page: "home" }, { from: { pathname: "/support-assistant-app/login" } })).toBe("/support-assistant-app");
  render(<MemoryRouter initialEntries={["/support-assistant-app/login"]}><AuthProvider><LoginPage /></AuthProvider></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "Support Assistant sign-in" })).toBeVisible();
  expect(screen.getByRole("img", { name: "MIHUB Support Assistant" })).toBeVisible();
  expect(screen.getByRole("button", { name: /sign in/i })).toBeVisible();
  expect(screen.queryByRole("link", { name: "Implementation sign-in" })).not.toBeInTheDocument();
});


test("routes an older installed MIHUB root shortcut into Support Assistant", () => {
  const previousName = window.name;
  const originalMatchMedia = window.matchMedia;
  try {
    window.name = "";
    window.matchMedia = vi.fn().mockReturnValue({ matches: true });
    initializeAppWindow("/");
    expect(window.name).toBe("support-assistant");

    window.name = "";
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    initializeAppWindow("/");
    expect(window.name).toBe("");
  } finally {
    window.name = previousName;
    window.matchMedia = originalMatchMedia;
  }
});
