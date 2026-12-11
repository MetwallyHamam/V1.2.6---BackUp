import { useDeferredValue, useState } from "react";
import { Alert, Autocomplete, Button, Chip, LinearProgress, Paper, Stack, TextField, Typography } from "@mui/material";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";

type Client = { id: number; name: string; code: string };
type Coverage = {
  id: number;
  branch: string | null;
  product: string | null;
  module: string | null;
  environment: string | null;
  service: string | null;
  ticket_type: string | null;
  covered: boolean;
  effective_from: string | null;
  effective_until: string | null;
};
type Term = {
  id: number;
  number: string;
  name: string;
  type: string | null;
  status: string;
  start_date: string;
  end_date: string;
  snapshot_date: string;
  has_sla: boolean;
  sla: string | null;
  uses_contract_level: boolean;
  coverage: Coverage[];
  renewal_stage: string | null;
  renewal_outcome: string | null;
  renewal_owner: string | null;
  successor_id: number | null;
  successor_ids?: number[];
  warranty_follow_up_due?: boolean;
  warranty_outstanding_scopes?: string[];
  warranty_service_gaps?: { scope: string; start_date: string; end_date: string; service_start_date: string }[];
};

export function ContractClientCoveragePage() {
  const [client, setClient] = useState<Client | null>(null);
  const [input, setInput] = useState("");
  const search = useDeferredValue(input.trim().slice(0, 100));
  const clients = useQuery({
    queryKey: ["contracts", "client-coverage-options", search],
    queryFn: async ({ signal }) => (await api.get<{ items: Client[] }>("/clients/search-page", {
      params: { search, active_only: false, limit: 30 }, signal,
    })).data.items,
  });
  const terms = useInfiniteQuery({
    queryKey: ["contracts", "client-coverage", client?.id],
    enabled: client !== null,
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => (await api.get<{ items: Term[]; next_offset: number | null }>(
      "/contracts/client-coverage", { params: { client_id: client?.id, offset: pageParam }, signal },
    )).data,
    getNextPageParam: (page) => page.next_offset ?? undefined,
  });
  const rows = terms.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <Stack gap={2}>
      <Autocomplete
        sx={{ maxWidth: 460 }}
        options={clients.data ?? []}
        value={client}
        onChange={(_, value) => setClient(value)}
        inputValue={input}
        onInputChange={(_, value) => setInput(value)}
        filterOptions={(options) => options}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        getOptionLabel={(option) => option.code ? `${option.name} · ${option.code}` : option.name}
        loading={clients.isFetching}
        renderInput={(params) => <TextField {...params} label="Find a client" />}
      />
      {clients.isError && <Alert severity="error">{apiErrorMessage(clients.error, "Clients could not be loaded.")}</Alert>}
      {client && terms.isPending && <LinearProgress aria-label="Loading client coverage" />}
      {terms.isError && <Alert severity="error" action={
        <Button color="inherit" onClick={() => void terms.refetch()}>Retry</Button>
      }>{apiErrorMessage(terms.error, "Client coverage could not be loaded.")}</Alert>}
      {terms.isSuccess && rows.length === 0 && <Typography color="text.secondary">No contracts found for this client.</Typography>}
      {rows.map((term) => {
        const successors = term.successor_ids ?? (term.successor_id === null ? [] : [term.successor_id]);
        return (
        <Paper key={term.id} variant="outlined" sx={{ p: 2 }}>
          <Stack gap={1}>
            <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
              <Typography component="h2" variant="h6">{term.number} · {term.name}</Typography>
              <Chip size="small" label={term.status} />
              {term.type && <Chip size="small" variant="outlined" label={term.type} />}
              {term.warranty_follow_up_due && <Chip size="small" color="warning" label="Warranty follow-up overdue" />}
            </Stack>
            <Typography variant="body2">
              {term.start_date} to {term.end_date} · {term.has_sla ? term.sla ?? "SLA pending" : "No SLA"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {term.renewal_owner ? `Renewal owner ${term.renewal_owner}` : "Renewal owner unassigned"}
              {term.renewal_stage && ` · ${(term.renewal_outcome ?? term.renewal_stage).replaceAll("_", " ")}`}
            </Typography>
            {!!term.warranty_outstanding_scopes?.length && (
              <Alert severity="warning">
                <Typography variant="body2">No confirmed gap-free Service successor at warranty expiry</Typography>
                <ul style={{ marginBlock: 4, paddingInlineStart: 20 }}>
                  {term.warranty_outstanding_scopes.map((scope) => {
                    const gap = term.warranty_service_gaps?.find((item) => item.scope === scope);
                    return <li key={scope}>
                      {scope}
                      {gap && ` · Gap in linked Service term: ${gap.start_date} to ${gap.end_date}. Service starts ${gap.service_start_date}.`}
                    </li>;
                  })}
                </ul>
              </Alert>
            )}
            <Typography variant="body2" color="text.secondary">Coverage rules on {term.snapshot_date}</Typography>
            {term.uses_contract_level && <Typography variant="body2">Contract-level coverage validation</Typography>}
            {!term.coverage.length && !term.uses_contract_level && (
              <Typography variant="body2">No matching coverage rules for this date.</Typography>
            )}
            {term.coverage.map((rule) => (
              <Stack key={rule.id} direction="row" gap={1} alignItems="center" flexWrap="wrap">
                <Chip size="small" color={rule.covered ? "success" : "default"} label={rule.covered ? "Included" : "Excluded"} />
                <Typography variant="body2">
                  {[rule.branch, rule.product, rule.module, rule.environment, rule.service, rule.ticket_type]
                    .filter(Boolean).join(" · ") || "Client-wide"}
                </Typography>
                {(rule.effective_from || rule.effective_until) && (
                  <Typography variant="body2" color="text.secondary">
                    {rule.effective_from ?? term.start_date} to {rule.effective_until ?? term.end_date}
                  </Typography>
                )}
              </Stack>
            ))}
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Button component={Link} to={`/contracts?contract_id=${term.id}&tab=coverage`}>Open coverage</Button>
              <Button component={Link} to={`/contracts?contract_id=${term.id}&tab=renewals`}>
                {term.warranty_follow_up_due ? "Review warranty follow-up" : "Open renewal"}
              </Button>
              {successors.map((id) => <Button key={id} component={Link} to={`/contracts?contract_id=${id}`}>
                {successors.length === 1 ? "Open successor" : `Open successor #${id}`}
              </Button>)}
            </Stack>
          </Stack>
        </Paper>
        );
      })}
      {terms.hasNextPage && <Button sx={{ alignSelf: "flex-start" }} disabled={terms.isFetching}
        onClick={() => void terms.fetchNextPage()}>Load more contracts</Button>}
    </Stack>
  );
}
