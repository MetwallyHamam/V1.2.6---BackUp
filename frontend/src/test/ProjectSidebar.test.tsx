import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { isProjectNavigationPath, ProjectSidebar } from "../components/ProjectSidebar";

it("switches to project navigation only on project management routes", () => {
  expect(isProjectNavigationPath("/project-analytics")).toBe(true);
  expect(isProjectNavigationPath("/projects/42/schedule")).toBe(true);
  expect(isProjectNavigationPath("/projects/")).toBe(true);
  expect(isProjectNavigationPath("/clients/42")).toBe(false);
  expect(isProjectNavigationPath("/project-handovers/42")).toBe(false);
});

it("keeps project shortcuts in context and searches only links the role can see", () => {
  const onShowAll = vi.fn();
  const onNavigate = vi.fn();
  function Navigation() {
    const [search, setSearch] = useState("");
    return <ProjectSidebar pathname="/projects/42/work-packages" compact={false}
      search={search} setSearch={setSearch} onNavigate={onNavigate} onShowAll={onShowAll} rtl={false}
      items={[
        { path: "/project-workspace", label: "Project Workspace", icon: null, visible: true },
        { path: "/projects", label: "Project Portfolio", icon: null, visible: true },
        { path: "/project-analytics", label: "Project Analytics", icon: null, visible: true },
        { path: "/support-handover-inbox", label: "Support Handover Inbox", icon: null, visible: false },
        { path: "/clients", label: "Clients", icon: null, visible: true },
      ]} />;
  }
  render(<MemoryRouter><Navigation /></MemoryRouter>);
  const nav = within(screen.getByRole("navigation", { name: "Project Management navigation" }));
  expect(nav.getByRole("link", { name: "Work packages" })).toHaveAttribute("aria-current", "page");
  expect(nav.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/projects/42");
  expect(nav.queryByRole("link", { name: /handover|clients/i })).not.toBeInTheDocument();
  fireEvent.change(nav.getByRole("textbox", { name: "Find a project view" }), { target: { value: "analytics" } });
  expect(nav.queryByRole("link", { name: "Overview" })).not.toBeInTheDocument();
  fireEvent.click(nav.getByRole("link", { name: "Project Analytics" }));
  expect(onNavigate).toHaveBeenCalledOnce();
  fireEvent.click(nav.getByRole("button", { name: "All navigation" }));
  expect(onShowAll).toHaveBeenCalledOnce();
});
