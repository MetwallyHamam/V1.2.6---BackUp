import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { api, clearSessionEndState, clearStoredTokens, recordSessionEnd } from "../api/client";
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

test("the profile landing takes precedence over the last chosen workspace", () => {
  expect(loginDestination(
    { require_password_change: false, default_page: "dashboard" },
    "/support-workspace",
  )).toBe("/dashboard");
});

test.each(["manual_logout", "expired", "signed_out_elsewhere", null])(
  "uses the login landing page for session marker %s even with an old route in browser history",
  async (reason) => {
    clearStoredTokens();
    clearSessionEndState();
    if (reason) recordSessionEnd(reason);
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: { access_token: "access", refresh_token: "refresh" } });
    const get = vi.spyOn(api, "get").mockResolvedValue({
      data: { id: 42, default_page: "dashboard", permissions: [], require_password_change: false, user_type: "EMPLOYEE" },
    });
    try {
      render(
        <MemoryRouter initialEntries={[{ pathname: "/login", state: { from: { pathname: "/tickets/42" } } }]}>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/dashboard" element={<h1>Configured landing</h1>} />
              <Route path="/tickets/42" element={<h1>Old ticket</h1>} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>,
      );
      fireEvent.change(screen.getByLabelText(/username or email/i), { target: { value: "agent" } });
      fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "password123" } });
      fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
      expect(await screen.findByRole("heading", { name: "Configured landing" })).toBeVisible();
      expect(screen.queryByRole("heading", { name: "Old ticket" })).not.toBeInTheDocument();
    } finally {
      post.mockRestore();
      get.mockRestore();
      clearStoredTokens();
      clearSessionEndState();
    }
  },
);

test("uses the configured Create Ticket landing in MIHUB and the dedicated Assistant landing in the app", () => {
  const agent = {
    require_password_change: false,
    default_page: "ticket-create",
    user_type: "EMPLOYEE" as const,
    permissions: ["support_assistant.call_center.access", "ticket.create"],
  };
  expect(loginDestination(agent, "/support-workspace")).toBe("/tickets/create");
  expect(supportAssistantLoginDestination(agent)).toBe("/support-assistant-app");
});

test("client portal login never restores an employee page", () => {
  expect(
    loginDestination(
      {
        require_password_change: false,
        default_page: "dashboard",
        user_type: "CLIENT_PORTAL",
      },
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
  expect(implementationLoginDestination(user)).toBe("/implementation");
  expect(implementationLoginDestination({ ...user, require_password_change: true })).toBe("/implementation/change-password");
  expect(implementationLoginDestination({ ...user, permissions: [] })).toBe("/unauthorized");
  expect(implementationLoginDestination({ ...user, user_type: "CLIENT_PORTAL" })).toBe("/portal");
});

test("keeps the Assistant entry independent of global default pages and normalizes saved IIS URLs", () => {
  const engineer = { user_type: "EMPLOYEE", require_password_change: false, default_page: "dashboard" };
  expect(supportAssistantLoginDestination(engineer)).toBe("/support-assistant-app");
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
  expect(supportAssistantLoginDestination({ require_password_change: false })).toBe("/support-assistant-app");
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
