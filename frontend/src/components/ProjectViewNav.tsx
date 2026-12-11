import { Button, Paper, Stack } from "@mui/material";
import type { ReactElement } from "react";
import { Link, useLocation } from "react-router-dom";

type ViewLink = { path: string; label: string; icon: ReactElement };

export function ProjectViewLinks({ label, views }: { label: string; views: ViewLink[] }) {
  const { pathname } = useLocation();
  const activePath = pathname.replace(/\/$/, "");
  return (
    <Paper component="nav" aria-label={label} data-project-view-links variant="outlined" sx={{ borderRadius: 2.5, minWidth: 0, overflowX: "auto" }}>
      <Stack direction="row" sx={{ px: { xs: 0.5, sm: 1 }, width: "max-content", minWidth: "100%" }}>
        {views.map(({ path, label: name, icon }) => (
          <Button key={path} component={Link} to={path} startIcon={icon} aria-current={path === activePath ? "page" : undefined}
            sx={{ minHeight: 46, px: 1.5, whiteSpace: "nowrap", textTransform: "none", borderRadius: 0,
              borderBottom: 2, borderColor: "transparent", color: "text.secondary",
              "&[aria-current=page]": { color: "primary.main", borderColor: "primary.main", fontWeight: 750 } }}>
            {name}
          </Button>
        ))}
      </Stack>
    </Paper>
  );
}

