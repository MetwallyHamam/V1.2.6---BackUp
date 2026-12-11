import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { useState, type ReactNode } from "react";
import { projectStage, projectStages, type WorkspaceProject } from "../pages/projectTeamQueue";

const pageSize = 6;

export function ProjectTeamBoard<T extends WorkspaceProject>({ projects, managers, groupBy, renderProject, showEmptyStages = true }: {
  projects: T[];
  managers: ReadonlyMap<number, string>;
  groupBy: "stage" | "manager";
  renderProject: (project: T) => ReactNode;
  showEmptyStages?: boolean;
}) {
  const groupKey = (project: WorkspaceProject) =>
    groupBy === "manager" ? project.project_manager_user_id : projectStage(project);
  const groups = new Map<string | number, T[]>();
  for (const project of projects) {
    const key = groupKey(project);
    const group = groups.get(key);
    if (group) group.push(project);
    else groups.set(key, [project]);
  }
  const columns = groupBy === "manager"
    ? [...groups.keys()].map((key) => ({
      key,
      label: managers.get(Number(key)) ?? `Manager #${key}`,
      color: "primary.main",
    })).sort((left, right) => left.label.localeCompare(right.label))
    : [...projectStages.filter(({ label }) => showEmptyStages || groups.has(label)).map(({ label, color }) => ({ key: label, label, color })),
      ...(groups.has("Other") ? [{ key: "Other", label: "Other", color: "text.secondary" }] : [])];

  return <ProjectBoardColumns label="Project board" renderCard={renderProject}
    columns={columns.map((column) => ({ ...column, items: groups.get(column.key) ?? [] }))} />;
}

export function ProjectBoardColumns<T>({ label, columns, renderCard }: {
  label: string;
  columns: { key: string | number; label: string; color: string; items: T[] }[];
  renderCard: (item: T) => ReactNode;
}) {
  return (
    <Box role="region" tabIndex={0} aria-label={label} data-project-board
      sx={{ maxWidth: "100%", overflowX: "auto", bgcolor: "action.hover",
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: -2 } }}>
      <Box sx={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: { xs: "min(82vw, 304px)", sm: "minmax(284px, 320px)" },
        width: "max-content", minWidth: "100%", gap: 1.5, p: 2, alignItems: "start" }}>
        {columns.map(({ key, label: heading, color, items }) => (
          <BoardColumn key={key} label={heading} color={color} items={items} renderCard={renderCard} />
        ))}
      </Box>
    </Box>
  );
}

function BoardColumn<T>({ label, color, items, renderCard }: {
  label: string;
  color: string;
  items: T[];
  renderCard: (item: T) => ReactNode;
}) {
  const [limit, setLimit] = useState(pageSize);
  return (
    <Box component="section" aria-label={label} data-project-board-lane sx={{ minWidth: 0, p: 1.25, borderTop: 3,
      bgcolor: "background.default", borderRadius: 2, borderInline: 1, borderBottom: 1, borderColor: "divider",
      borderTopColor: color }}>
      <Stack direction="row" gap={1} justifyContent="space-between" alignItems="center" sx={{ px: 0.5, pb: 1.25 }}>
        <Typography component="h4" variant="subtitle2" fontWeight={800} sx={{ overflowWrap: "anywhere" }}>{label}</Typography>
        <Chip size="small" label={items.length} />
      </Stack>
      <Stack gap={1}>
        {items.slice(0, limit).map(renderCard)}
        {!items.length && <Typography variant="body2" color="text.secondary" sx={{ p: 1 }}>No items</Typography>}
        {items.length > limit && (
          <Button size="small" onClick={() => setLimit((current) => current + pageSize)}>
            Show more ({items.length - limit})
          </Button>
        )}
      </Stack>
    </Box>
  );
}
