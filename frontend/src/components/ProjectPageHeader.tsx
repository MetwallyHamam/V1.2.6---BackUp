import { Box, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

export function ProjectPageHeader({ title, description, actions }: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <Stack component="header" direction={{ xs: "column", sm: "row" }}
      justifyContent="space-between" alignItems={{ sm: "center" }} gap={2}>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h1" variant="h4" sx={{ overflowWrap: "anywhere" }}>{title}</Typography>
        {description && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{description}</Typography>}
      </Box>
      {actions && <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center" sx={{ flexShrink: 0 }}>{actions}</Stack>}
    </Stack>
  );
}
