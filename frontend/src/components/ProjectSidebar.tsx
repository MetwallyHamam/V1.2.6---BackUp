import { AppsOutlined, AssignmentOutlined, DashboardOutlined, FolderOutlined, Search, ViewSidebarOutlined } from "@mui/icons-material";
import { Box, Button, Divider, InputAdornment, List, ListItemButton, ListItemIcon, ListItemText, Stack, TextField, Tooltip, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { projectMyWorkPath, projectWorkspacePath } from "../auth/projectWorkspaceAccess";

const projectPaths = [projectWorkspacePath, projectMyWorkPath, "/projects", "/project-analytics", "/project-templates"];
const relatedPaths = ["/implementation-workspace", "/implementation-intake", "/implementation-analytics",
  "/support-handover-inbox", "/support-readiness", "/project-handovers"];

export function currentProjectPath(pathname: string) {
  return pathname.match(/^\/projects\/\d+(?=\/|$)/)?.[0];
}

export function isProjectNavigationPath(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  return projectPaths.includes(path) || relatedPaths.includes(path) || Boolean(currentProjectPath(path));
}

type NavItem = { path: string; label: string; icon: ReactNode; visible: boolean };

export function ProjectSidebar({ pathname, items, compact, search, setSearch, onNavigate, onShowAll, rtl }: {
  pathname: string;
  items: NavItem[];
  compact: boolean;
  search: string;
  setSearch: (value: string) => void;
  onNavigate: () => void;
  onShowAll: () => void;
  rtl: boolean;
}) {
  const visible = new Map(items.filter((item) => item.visible).map((item) => [item.path, item]));
  const current = currentProjectPath(pathname);
  const term = compact ? "" : search.trim().toLocaleLowerCase();
  const projectShortcuts = current && visible.has("/projects") ? [
    { path: current, label: "Overview", icon: <DashboardOutlined />, visible: true },
    { path: `${current}/work-packages`, label: "Work packages", icon: <AssignmentOutlined />, visible: true },
  ] : [];
  const groups = [
    { name: "Project Management", entries: projectPaths.flatMap((path) => visible.get(path) ?? []) },
    { name: "Current project", entries: projectShortcuts },
    { name: "Related workspaces", entries: relatedPaths.flatMap((path) => visible.get(path) ?? []) },
  ].map((group) => ({ ...group, entries: group.entries.filter((item) => item.label.toLocaleLowerCase().includes(term)) }))
    .filter((group) => group.entries.length);
  const activePath = pathname.replace(/\/$/, "");
  const placement = rtl ? "left" : "right";

  return (
    <Stack component="nav" aria-label="Project Management navigation" gap={1} sx={{ overflowY: "auto", pb: 2 }}>
      {!compact && (
        <>
          <Stack direction="row" alignItems="center" gap={1.25} sx={{ mx: 1.5, mb: 0.5, p: 1.25, borderRadius: 2, bgcolor: "action.selected" }}>
            <Box sx={{ display: "flex", color: "primary.main" }}><FolderOutlined fontSize="small" /></Box>
            <Typography variant="subtitle2" fontWeight={800}>Project Management</Typography>
          </Stack>
          <TextField size="small" label="Find a project view" value={search} onChange={(event) => setSearch(event.target.value)}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }}
            sx={{ mx: 1.5, my: 0.5 }} />
        </>
      )}
      {groups.map(({ name, entries }, index) => (
        <Box key={name}>
          {index > 0 && <Divider sx={{ mx: 1.5, mb: 0.75 }} />}
          {!compact && index > 0 && <Typography component="h2" variant="caption" color="text.secondary"
            sx={{ display: "block", px: 2.5, py: 0.5, fontWeight: 750 }}>{name}</Typography>}
          <List component="div" role="group" dense disablePadding aria-label={name}>
            {entries.map(({ path, label, icon }) => {
              const exact = activePath === path;
              const selected = exact || (path === "/projects" && Boolean(current) && !projectShortcuts.some((item) => item.path === activePath));
              return (
                <Tooltip key={path} title={compact ? label : ""} placement={placement}>
                  <ListItemButton component={Link} to={path} selected={selected} aria-label={label}
                    aria-current={exact ? "page" : undefined} onClick={onNavigate}
                    sx={{ mx: 1, my: 0.25, px: 1.5, borderRadius: 2, minHeight: 42, color: "text.secondary",
                      justifyContent: compact ? "center" : "flex-start",
                      "&.Mui-selected": { color: "primary.main", bgcolor: "action.selected" },
                      "&.Mui-selected .MuiListItemText-primary": { fontWeight: 800 } }}>
                    <ListItemIcon sx={{ minWidth: compact ? 0 : 32, color: "inherit" }}>{icon}</ListItemIcon>
                    {!compact && <ListItemText primary={label} />}
                  </ListItemButton>
                </Tooltip>
              );
            })}
          </List>
        </Box>
      ))}
      {!!term && groups.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ mx: 2 }}>No matching views.</Typography>}
      <Divider sx={{ mx: 1.5 }} />
      <Tooltip title={compact ? "All navigation" : ""} placement={placement}>
        <Button aria-label="All navigation" startIcon={compact ? undefined : <AppsOutlined />} onClick={onShowAll}
          sx={{ mx: 1, justifyContent: compact ? "center" : "flex-start", textTransform: "none" }}>
          {compact ? <ViewSidebarOutlined /> : "All navigation"}
        </Button>
      </Tooltip>
    </Stack>
  );
}
