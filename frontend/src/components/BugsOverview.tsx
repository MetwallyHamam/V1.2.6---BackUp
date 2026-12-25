import { Alert, Button, Chip, CircularProgress, Paper, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export const bugLanes = {
  REPORTED: "Reported",
  IN_PROGRESS: "In progress",
  READY_TO_VERIFY: "Ready to verify",
  CLOSED: "Closed",
} as const;

export type BugStatus = keyof typeof bugLanes;
export type BugScope = {
  client_id?: number | null;
  branch_id?: number | null;
  product_id?: number | null;
  product_module_id?: number | null;
};
export type BugRow = BugScope & {
  id: number;
  number: string;
  title: string;
  status: BugStatus;
  priority?: string;
  blocks_release?: boolean;
  assignee_name?: string;
  client_name?: string | null;
  branch_name?: string;
  product_name?: string;
  product_module_name?: string;
};
export type BugList = { items: BugRow[]; counts: Partial<Record<BugStatus, number>> };

export function BugsOverview({ clientId, changeRequestId, portal = false, report = false }: {
  clientId?: number;
  changeRequestId?: number;
  portal?: boolean;
  report?: boolean;
}) {
  const { user } = useAuth();
  const allowed = portal ? user?.user_type === "CLIENT_PORTAL" : user?.user_type === "EMPLOYEE";
  const query = useQuery({
    queryKey: ["bugs", "overview", user?.id, portal, clientId, changeRequestId],
    enabled: allowed,
    queryFn: async ({ signal }) => (await api.get<BugList>(portal ? "/portal/bugs" : "/bugs", {
      signal, params: { client_id: clientId, change_request_id: changeRequestId, limit: 4 },
    })).data,
  });
  if (!allowed) return null;
  const route = portal ? "/portal/bugs" : report ? "/reports/bugs" : "/bugs";
  const filters = new URLSearchParams();
  if (clientId) filters.set("client_id", String(clientId));
  if (changeRequestId) filters.set("change_request_id", String(changeRequestId));
  const href = filters.size ? `${route}?${filters}` : route;
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Stack spacing={1.5}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
          <Typography variant="h6">Bugs</Typography>
          <Button component={Link} to={href}>{report ? "Open bug report" : "View bugs"}</Button>
        </Stack>
        {query.isLoading && <CircularProgress size={20} />}
        {query.isError && <Alert severity="error">Bugs could not be loaded.</Alert>}
        {query.data && <Stack direction="row" gap={1} flexWrap="wrap">
          {(Object.keys(bugLanes) as BugStatus[]).map((status) => (
            <Chip key={status} label={`${bugLanes[status]}: ${query.data.counts[status] ?? 0}`} />
          ))}
        </Stack>}
        {query.data?.items.map((bug) => (
          <Stack key={bug.id} direction="row" alignItems="center" gap={1} flexWrap="wrap">
            {portal ? <Typography>{bug.number} {bug.title}</Typography>
              : <Button component={Link} to={`/bugs/${bug.id}`} sx={{ textAlign: "start" }}>{bug.number} {bug.title}</Button>}
            {bug.blocks_release && bug.status !== "CLOSED" && <Chip size="small" color="warning" label="Blocks release" />}
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}
