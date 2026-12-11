import { Box, Skeleton, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

export function ProjectViewLoading({ label }: { label: string }) {
  return (
    <Stack role="status" aria-label={label} gap={1.25} sx={{ p: 2 }}>
      <Skeleton aria-hidden variant="rounded" width="26%" height={18} />
      {[0, 1, 2].map((index) => <Skeleton aria-hidden key={index} variant="rounded" width={index === 2 ? "80%" : "100%"} height={32} />)}
    </Stack>
  );
}

export function ProjectViewEmpty({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return (
    <Box sx={{ py: 4, px: 2, textAlign: "center" }}>
      <Typography variant="subtitle2" fontWeight={750}>{title}</Typography>
      {detail && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{detail}</Typography>}
      {action && <Box sx={{ mt: 1 }}>{action}</Box>}
    </Box>
  );
}
