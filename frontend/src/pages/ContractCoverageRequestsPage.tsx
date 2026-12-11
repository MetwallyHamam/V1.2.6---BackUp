import {
  Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress,
  MenuItem, Paper, Stack, TextField, Typography,
} from "@mui/material";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";

type Status = "PENDING" | "APPROVED" | "REJECTED";
type QueueFilter = Status | "UNASSIGNED";
type Request = {
  id: number;
  contract_id: number;
  contract_number: string;
  project_id: number;
  project_name: string;
  client_name: string;
  branch_name: string | null;
  product_name: string | null;
  module_name: string | null;
  environment_name: string | null;
  reason: string;
  review_note: string | null;
  requested_effective_from: string;
  applied_effective_from: string | null;
};
type UnassignedScope = Pick<Request,
  "id" | "project_id" | "project_name" | "client_name" | "branch_name" |
  "product_name" | "module_name" | "environment_name"
>;

export function ContractCoverageRequestsPage() {
  const cache = useQueryClient();
  const [status, setStatus] = useState<QueueFilter>("PENDING");
  const showUnassigned = status === "UNASSIGNED";
  const [review, setReview] = useState<{ request: Request; decision: Exclude<Status, "PENDING"> } | null>(null);
  const [note, setNote] = useState("");
  const pageSize = 25;
  const requests = useInfiniteQuery({
    queryKey: ["contract-delivery-coverage-requests", status],
    initialPageParam: undefined as number | undefined,
    enabled: !showUnassigned,
    queryFn: async ({ pageParam, signal }) => (await api.get<Request[]>("/contracts/delivery-coverage-requests", {
      params: { request_status: status, before_id: pageParam, limit: pageSize }, signal,
    })).data,
    getNextPageParam: (page) => page.length === pageSize ? page.at(-1)?.id : undefined,
  });
  const unassigned = useInfiniteQuery({
    queryKey: ["contract-unassigned-delivery-scopes"],
    initialPageParam: undefined as number | undefined,
    enabled: showUnassigned,
    queryFn: async ({ pageParam, signal }) => (await api.get<UnassignedScope[]>("/contracts/unassigned-delivery-scopes", {
      params: { before_id: pageParam, limit: pageSize }, signal,
    })).data,
    getNextPageParam: (page) => page.length === pageSize ? page.at(-1)?.id : undefined,
  });
  const overlap = useQuery({
    queryKey: ["contract-delivery-coverage-overlap", review?.request.id],
    queryFn: async ({ signal }) => (await api.get<{
      effective_from: string;
      contract_numbers: string[];
    }>(`/contracts/delivery-coverage-requests/${review?.request.id}/overlap`, { signal })).data,
    enabled: review?.decision === "APPROVED",
  });
  const decide = useMutation({
    mutationFn: ({ request, decision }: NonNullable<typeof review>) => api.post(
      `/contracts/delivery-coverage-requests/${request.id}/decision`, { decision, note: note.trim() },
    ),
    onSuccess: async () => {
      setReview(null);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["contract-delivery-coverage-requests"] }),
        cache.invalidateQueries({ queryKey: ["contract-unassigned-delivery-scopes"] }),
        cache.invalidateQueries({ queryKey: ["project-delivery-coverage-requests"] }),
        cache.invalidateQueries({ queryKey: ["project-delivery-scopes"] }),
        cache.invalidateQueries({ queryKey: ["project-delivery-contract-options"] }),
        cache.invalidateQueries({ queryKey: ["project-wizard-contract-options"] }),
        cache.invalidateQueries({ queryKey: ["contract-delivery-coverage-overlap"] }),
        cache.invalidateQueries({ queryKey: ["contracts"] }),
        cache.invalidateQueries({ queryKey: ["contract-coverage"] }),
      ]);
    },
  });
  const openReview = (request: Request, decision: Exclude<Status, "PENDING">) => {
    decide.reset();
    setNote("");
    setReview({ request, decision });
  };
  const rows = showUnassigned ? [] : requests.data?.pages.flat() ?? [];
  const unassignedRows = unassigned.data?.pages.flat() ?? [];
  return (
    <Stack gap={2}>
      <TextField sx={{ maxWidth: 240 }} select label="Request status" value={status}
        onChange={(event) => setStatus(event.target.value as QueueFilter)}>
        <MenuItem value="PENDING">Pending</MenuItem>
        <MenuItem value="APPROVED">Approved</MenuItem>
        <MenuItem value="REJECTED">Rejected</MenuItem>
        <MenuItem value="UNASSIGNED">Contract unassigned</MenuItem>
      </TextField>
      {showUnassigned && <>
        {unassigned.isPending && <LinearProgress aria-label="Loading unassigned delivery scopes" />}
        {unassigned.isError && <Alert severity="error" action={
          <Button color="inherit" onClick={() => void unassigned.refetch()}>Retry</Button>
        }>{apiErrorMessage(unassigned.error, "Unassigned delivery scopes could not be loaded.")}</Alert>}
        {unassigned.isSuccess && !unassignedRows.length && <Typography color="text.secondary">No unassigned delivery scopes.</Typography>}
        {unassignedRows.map((scope) => (
          <Paper key={scope.id} variant="outlined" sx={{ p: 2 }}>
            <Stack gap={1} alignItems="flex-start">
              <Typography component="h2" variant="h6">{scope.project_name} · {scope.client_name}</Typography>
              <Typography variant="body2">
                {[scope.branch_name, scope.product_name, scope.module_name, scope.environment_name]
                  .filter(Boolean).join(" · ") || "Client-wide"}
              </Typography>
              <Button component={Link} to={`/projects/${scope.project_id}`}>Open project</Button>
            </Stack>
          </Paper>
        ))}
        {unassigned.hasNextPage && <Button sx={{ alignSelf: "flex-start" }} disabled={unassigned.isFetching}
          onClick={() => void unassigned.fetchNextPage()}>Load more scopes</Button>}
      </>}
      {!showUnassigned && requests.isPending && <LinearProgress aria-label="Loading coverage requests" />}
      {!showUnassigned && requests.isError && <Alert severity="error" action={
        <Button color="inherit" onClick={() => void requests.refetch()}>Retry</Button>
      }>{apiErrorMessage(requests.error, "Coverage requests could not be loaded.")}</Alert>}
      {!showUnassigned && requests.isSuccess && !rows.length && <Typography color="text.secondary">No {status.toLowerCase()} requests.</Typography>}
      {rows.map((request) => (
        <Paper key={request.id} variant="outlined" sx={{ p: 2 }}>
          <Stack gap={1}>
            <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
              <Typography component="h2" variant="h6">{request.contract_number} · {request.client_name}</Typography>
              <Chip size="small" label={status} />
            </Stack>
            <Typography variant="body2">
              {[request.branch_name, request.product_name, request.module_name, request.environment_name]
                .filter(Boolean).join(" · ") || "Client-wide"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Requested from {request.requested_effective_from}
              {request.applied_effective_from && ` · Approved from ${request.applied_effective_from}`}
            </Typography>
            <Typography variant="body2">{request.reason}</Typography>
            {request.review_note && <Typography variant="body2" color="text.secondary">{request.review_note}</Typography>}
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Button component={Link} to={`/projects/${request.project_id}`}>{request.project_name}</Button>
              <Button component={Link} to={`/contracts?contract_id=${request.contract_id}&tab=coverage`}>Open contract coverage</Button>
              {status === "PENDING" && <>
                <Button variant="contained" onClick={() => openReview(request, "APPROVED")}>Approve coverage</Button>
                <Button color="error" onClick={() => openReview(request, "REJECTED")}>Reject</Button>
              </>}
            </Stack>
          </Stack>
        </Paper>
      ))}
      {!showUnassigned && requests.hasNextPage && <Button sx={{ alignSelf: "flex-start" }} disabled={requests.isFetching}
        onClick={() => void requests.fetchNextPage()}>Load more requests</Button>}
      {review && <Dialog open onClose={decide.isPending ? undefined : () => setReview(null)} fullWidth maxWidth="sm">
        <DialogTitle>{review.decision === "APPROVED" ? "Approve delivery coverage" : "Reject delivery coverage"}</DialogTitle>
        <DialogContent>
          <Stack gap={2} pt={1}>
            {review.decision === "APPROVED" && <Typography variant="body2">
              Approval adds coverage and links the contract if the scope has no assignment. If the requested date has passed, coverage starts today.
            </Typography>}
            {review.decision === "APPROVED" && overlap.isPending && <LinearProgress aria-label="Checking overlapping coverage" />}
            {review.decision === "APPROVED" && overlap.isError && <Alert severity="warning" action={
              <Button color="inherit" onClick={() => void overlap.refetch()}>Retry</Button>
            }>Overlapping coverage could not be checked.</Alert>}
            {review.decision === "APPROVED" && Boolean(overlap.data?.contract_numbers?.length) && <Alert severity="warning">
              Existing coverage on {overlap.data?.effective_from} overlaps this request
              ({overlap.data?.contract_numbers.join(", ")}).
            </Alert>}
            {decide.isError && <Alert severity="error" action={
              <Button color="inherit" component={Link} to={`/contracts?contract_id=${review.request.contract_id}&tab=coverage`}>
                Open coverage
              </Button>
            }>{apiErrorMessage(decide.error, "The request could not be reviewed.")}</Alert>}
            <TextField multiline minRows={2} label="Review note" value={note} disabled={decide.isPending}
              slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={(event) => setNote(event.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReview(null)} disabled={decide.isPending}>Cancel</Button>
          <Button variant="contained" color={review.decision === "REJECTED" ? "error" : "primary"}
            onClick={() => decide.mutate(review)} disabled={decide.isPending || note.trim().length < 5}>
            {review.decision === "APPROVED" ? "Confirm approval" : "Confirm rejection"}
          </Button>
        </DialogActions>
      </Dialog>}
    </Stack>
  );
}
