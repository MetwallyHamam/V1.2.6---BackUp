import { Add, ApiOutlined, ContentCopy, DescriptionOutlined, DownloadOutlined, KeyOutlined, LinkOutlined, SendOutlined } from "@mui/icons-material";
import {
  Alert, Box, Button, Card, CardContent, Checkbox, Chip, Divider, FormControlLabel,
  MenuItem, Paper, Stack, Tab, Tabs, TextField, Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../api/client";
import { copyText } from "../utils/clipboard";

const endpoint = "/integrations/sync";
const operations = ["client.create", "client.update", "ticket.create", "ticket.update"] as const;
type Operation = typeof operations[number];
type Connector = {
  id: number; name: string; actor_user_id?: number | null; client_id?: number | null;
  operations: Operation[]; mappings: Partial<Record<Operation, Record<string, string>>>;
  key_prefix: string; is_active: boolean; last_used_at?: string;
};
type Draft = Pick<Connector, "name" | "actor_user_id" | "client_id" | "operations" | "mappings">;
type Target = { name: string; method: string; url: string };
type OperationDefinition = { method: string; path: string; sample: Record<string, unknown> };
const definitions: Record<Operation, OperationDefinition> = {
  "client.create": { method: "POST", path: "/clients", sample: {
    event_id: "crm-client-created-101", external_id: "CRM-101",
    data: { name: "Example Clinic", status_code: "ACTIVE", code: "CRM-101", is_active: true, email: "contact@example.com", phone_number: "01000000000", address: "Cairo", country: "Egypt", zone: "Cairo", timezone: "Africa/Cairo", notes: "Imported from CRM" },
  } },
  "client.update": { method: "PATCH", path: "/clients", sample: {
    event_id: "crm-client-updated-102", external_id: "CRM-101",
    data: { name: "Example Clinic", status_code: "ACTIVE", is_active: true, email: "contact@example.com", phone_number: "01000000000", address: "Cairo", country: "Egypt", zone: "Cairo", timezone: "Africa/Cairo", notes: "Updated from CRM" },
  } },
  "ticket.create": { method: "POST", path: "/tickets", sample: {
    event_id: "crm-ticket-created-201", external_id: "EXT-201",
    data: { client_external_id: "CRM-101", client_id: null, ticket_type_code: "INCIDENT", subject: "Service unavailable", description: "The requested service is unavailable.", impact: "MEDIUM", urgency: "MEDIUM", priority: "P3", product_id: null, service_id: null, requester_contact_id: null, request_entitlement_approval: false, entitlement_approval_justification: null },
  } },
  "ticket.update": { method: "PATCH", path: "/tickets", sample: {
    event_id: "crm-ticket-updated-202", external_id: "EXT-201",
    data: { version: 1, reason: "Update from external system", subject: "Service unavailable", description: "The team is investigating the outage.", impact: "MEDIUM", urgency: "MEDIUM", priority: "P3", status_code: "IN_PROGRESS", resolution_summary: null, root_cause_summary: null, sla_reevaluation_reason: null },
  } },
};
const fieldsFor = (operation: Operation) => ["event_id", "external_id", ...Object.keys(definitions[operation].sample.data as object).map(key => `data.${key}`)];
const emptyDraft = (): Draft => ({ name: "", actor_user_id: null, client_id: null, operations: [...operations], mappings: {} });
const json = (value: unknown) => JSON.stringify(value, null, 2);
const apiBase = () => new URL(api.defaults.baseURL ?? "/api/v1", window.location.origin).href.replace(/\/$/, "") + endpoint;
const shellQuote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
function exampleRequest(method: string, url: string, body: unknown, key = true) {
  return `curl -X ${method} ${shellQuote(url)}${key ? ' -H "X-API-Key: YOUR_CONNECTOR_KEY"' : ''}${body == null ? "" : ` -H "Content-Type: application/json" --data-raw ${shellQuote(json(body))}`}`;
}
function parseObject(text: string): Record<string, unknown> {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Enter a JSON object.");
  return value as Record<string, unknown>;
}

function CodeBlock({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [value]);
  return (
    <Paper variant="outlined" sx={{ position: "relative", bgcolor: "#101c2e", color: "#e2e8f0", p: 2, borderRadius: 2 }}>
      <Button size="small" startIcon={<ContentCopy />} sx={{ color: "#a9d6ff", position: "absolute", top: 8, right: 8 }}
        onClick={() => void copyText(value).then(setCopied)}>{copied ? "Copied" : "Copy"}</Button>
      <Box component="pre" sx={{ mt: 3, mb: 0, overflow: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 12 }}>{value}</Box>
    </Paper>
  );
}

export function IntegrationStudio() {
  const cache = useQueryClient();
  const [selected, setSelected] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [tab, setTab] = useState("setup");
  const [operation, setOperation] = useState<Operation>("client.create");
  const [oneTimeKey, setOneTimeKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [customPayload, setCustomPayload] = useState(json(definitions["client.create"].sample));
  const [mapped, setMapped] = useState(false);
  const [result, setResult] = useState<unknown>(null);
  const [targetName, setTargetName] = useState("");
  const [queryText, setQueryText] = useState("{}");
  const [bodyText, setBodyText] = useState("{}");
  const [itemsPath, setItemsPath] = useState("");
  const [upsertClients, setUpsertClients] = useState(false);
  const [linkEntity, setLinkEntity] = useState<"client" | "ticket">("client");
  const [externalId, setExternalId] = useState("");
  const [recordId, setRecordId] = useState("");

  const connectors = useQuery({ queryKey: ["sync-connectors"], queryFn: async () => (await api.get<Connector[]>(`${endpoint}/admin/connectors`)).data });
  const connector = connectors.data?.find(item => item.id === selected);
  const targets = useQuery({ queryKey: ["sync-targets"], queryFn: async () => (await api.get<Target[]>(`${endpoint}/admin/targets`)).data, enabled: tab === "requests" });
  const target = targets.data?.find(item => item.name === targetName);
  const events = useQuery({ queryKey: ["sync-events", selected], queryFn: async () => (await api.get<{ items: Array<{ id: number; event_id: string; operation: string; created_at: string }> }>(`${endpoint}/admin/connectors/${selected}/events`)).data, enabled: selected !== null && tab === "history" });
  const refresh = () => {
    void cache.invalidateQueries({ queryKey: ["sync-connectors"] });
    void cache.invalidateQueries({ queryKey: ["sync-events", selected] });
  };
  const fail = (cause: unknown) => setError(cause instanceof Error && !("response" in cause) ? cause.message : apiErrorMessage(cause));
  const clearMessages = () => { setError(""); setNotice(""); setResult(null); };
  const choose = (item?: Connector) => {
    setSelected(item?.id ?? null); setOneTimeKey(""); clearMessages();
    setDraft(item ? { name: item.name, actor_user_id: item.actor_user_id, client_id: item.client_id, operations: item.operations, mappings: item.mappings } : emptyDraft());
  };

  const save = useMutation({
    mutationFn: async () => {
      const values = { ...draft, mappings: Object.fromEntries(Object.entries(draft.mappings).filter(([key]) => draft.operations.includes(key as Operation))) };
      return selected ? (await api.put<Connector>(`${endpoint}/admin/connectors/${selected}`, values)).data
        : (await api.post<Connector & { api_key: string }>(`${endpoint}/admin/connectors`, values)).data;
    },
    onSuccess: (item) => { choose(item); if ("api_key" in item) setOneTimeKey(String(item.api_key)); setNotice("Connector saved."); refresh(); },
    onError: fail,
  });
  const credential = useMutation({
    mutationFn: async (action: "rotate" | "revoke") => (await api.post<Connector & { api_key?: string }>(`${endpoint}/admin/connectors/${selected}/${action}`)).data,
    onSuccess: (item) => { choose(item); setOneTimeKey(item.api_key ?? ""); setNotice(item.is_active ? "A new key was generated. The previous key is invalid." : "Connector revoked."); refresh(); }, onError: fail,
  });
  const preview = useMutation({
    mutationFn: async () => (await api.post(`${endpoint}/admin/connectors/${selected}/preview/${operation}`, parseObject(customPayload))).data,
    onSuccess: setResult, onError: fail,
  });
  const request = useMutation({
    mutationFn: async (mode: "request" | "preview" | "apply") => {
      const query = parseObject(queryText);
      if (Object.values(query).some(value => typeof value !== "string")) throw new Error("Query parameter values must be strings.");
      const data = { target: targetName, query, body: target?.method === "GET" ? null : parseObject(bodyText) };
      return (await api.post(mode === "request" ? `${endpoint}/admin/request` : `${endpoint}/admin/connectors/${selected}/pull`,
        mode === "request" ? data : { ...data, operation, items_path: itemsPath, upsert_clients: upsertClients && operation.startsWith("client."), apply: mode === "apply" })).data;
    },
    onSuccess: (data) => { setResult(data); refresh(); }, onError: fail,
  });
  const bind = useMutation({
    mutationFn: async () => (await api.post(`${endpoint}/admin/connectors/${selected}/links`, { entity: linkEntity, external_id: externalId.trim(), record_id: Number(recordId) })).data,
    onSuccess: (data) => { setResult(data); setNotice("External record linked."); }, onError: fail,
  });

  const definition = definitions[operation];
  const mapping = draft.mappings[operation] ?? {};
  const setMapping = (field: string, path: string) => setDraft(current => {
    const next = { ...current.mappings[operation] };
    if (path.trim()) next[field] = path.trim();
    else delete next[field];
    return { ...current, mappings: { ...current.mappings, [operation]: next } };
  });
  const sample = (() => { try { return parseObject(customPayload); } catch { return definition.sample; } })();
  const running = save.isPending || credential.isPending || preview.isPending || request.isPending || bind.isPending;
  return (
    <Stack gap={2.5}>
      <Paper sx={{ p: 2.5, color: "white", background: "linear-gradient(110deg,#18354f,#126b77)", borderRadius: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" gap={2} alignItems={{ sm: "center" }}>
          <Box><Typography variant="h4" fontWeight={800}>Integration Studio</Typography>
            <Typography sx={{ opacity: 0.9 }}>Connect external client and ticket systems using scoped API access and reusable field mappings.</Typography></Box>
          <Button component="a" href={apiBase() + "/docs"} target="_blank" rel="noopener noreferrer" variant="contained" startIcon={<ApiOutlined />}>API Swagger</Button>
        </Stack>
      </Paper>
      <Stack direction={{ xs: "column", sm: "row" }} gap={1.5}>
        <TextField select label="Integration connector" value={selected ?? ""} onChange={event => choose(connectors.data?.find(item => item.id === Number(event.target.value)))} sx={{ flex: 1 }}>
          <MenuItem value="">New connector</MenuItem>
          {(connectors.data ?? []).map(item => <MenuItem key={item.id} value={item.id}>{item.name} {item.is_active ? "" : "(Revoked)"}</MenuItem>)}
        </TextField>
        <Button startIcon={<Add />} variant="outlined" onClick={() => { choose(); setTab("setup"); }}>New connector</Button>
        {connector && <Chip label={connector.is_active ? "Active" : "Revoked"} color={connector.is_active ? "success" : "default"} sx={{ alignSelf: "center" }} />}
      </Stack>
      {connectors.isError && <Alert severity="error">Could not load integration connectors.</Alert>}
      {error && <Alert severity="error" onClose={() => setError("")}>{error}</Alert>}
      {notice && <Alert severity="success" onClose={() => setNotice("")}>{notice}</Alert>}
      {oneTimeKey && <Alert severity="warning"><Typography fontWeight={700}>Copy the new key now. It is displayed once.</Typography><CodeBlock value={oneTimeKey} /></Alert>}
      <Paper sx={{ borderRadius: 3, overflow: "hidden" }}>
        <Tabs value={tab} onChange={(_, value) => { setTab(value); clearMessages(); }} variant="scrollable">
          <Tab value="setup" label="Connection" /><Tab value="mapping" label="Field mapping" />
          <Tab value="requests" label="External requests & pull" /><Tab value="history" label="History & links" />
        </Tabs>
        <Divider />
        <Stack p={2.5} gap={2}>
          {tab === "setup" && <>
            <TextField label="Connector name" value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
              <TextField label="Service account user ID" type="number" value={draft.actor_user_id ?? ""} onChange={event => setDraft({ ...draft, actor_user_id: event.target.value ? Number(event.target.value) : null })} helperText="Blank uses your account when creating a connector." />
              <TextField label="Restrict to client ID" type="number" value={draft.client_id ?? ""} onChange={event => setDraft({ ...draft, client_id: event.target.value ? Number(event.target.value) : null })} helperText="Blank allows clients in the service account's scope." />
            </Box>
            <Typography fontWeight={700}>Allowed operations</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 1 }}>
              {operations.map(item => <Card variant="outlined" key={item}><CardContent sx={{ py: 1 }}>
                <FormControlLabel control={<Checkbox checked={draft.operations.includes(item)} onChange={(_, checked) => setDraft(current => ({ ...current, operations: checked ? [...current.operations, item] : current.operations.filter(value => value !== item) }))} />}
                  label={item.replace(".", " · ")} />
              </CardContent></Card>)}
            </Box>
            {draft.client_id && draft.operations.includes("client.create") && <Alert severity="warning">A single-client connector cannot create new clients.</Alert>}
            <Stack direction="row" flexWrap="wrap" gap={1}>
              <Button variant="contained" startIcon={<KeyOutlined />} disabled={running || !draft.name.trim() || !draft.operations.length || Boolean(draft.client_id && draft.operations.includes("client.create"))}
                onClick={() => { clearMessages(); save.mutate(); }}>{selected ? "Save connection" : "Create connection & key"}</Button>
              {selected && <Button disabled={running} onClick={() => { clearMessages(); credential.mutate("rotate"); }}>Rotate key</Button>}
              {connector?.is_active && <Button color="error" disabled={running} onClick={() => { clearMessages(); credential.mutate("revoke"); }}>Revoke key</Button>}
            </Stack>
            {connector && <Typography variant="body2" color="text.secondary">Key prefix {connector.key_prefix} · Last used {connector.last_used_at ?? "Never"}</Typography>}
          </>}
          {tab === "mapping" && <>
            <TextField select label="Operation" value={operation} onChange={event => { const value = event.target.value as Operation; setOperation(value); setCustomPayload(json(definitions[value].sample)); clearMessages(); }}>
              {operations.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}
            </TextField>
            <Typography variant="body2" color="text.secondary">Map third-party JSON paths to MIHUB fields. Leave optional unmapped fields blank.</Typography>
            <Button disabled={!draft.operations.includes(operation)} variant="outlined" sx={{ alignSelf: "flex-start" }} onClick={() => setDraft(current => ({ ...current, mappings: { ...current.mappings, [operation]: Object.fromEntries(fieldsFor(operation).map(field => [field, field])) } }))}>Use canonical field mapping</Button>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" }, gap: 1.25 }}>
              {fieldsFor(operation).map(field => <TextField key={field} label={field} size="small" value={mapping[field] ?? ""} placeholder="external.path"
                onChange={event => setMapping(field, event.target.value)} disabled={!draft.operations.includes(operation)} />)}
            </Box>
            <Button variant="contained" disabled={!selected || running || !draft.operations.includes(operation)} onClick={() => { clearMessages(); save.mutate(); }}>Save mapping</Button>
            <TextField multiline minRows={6} label="Sample JSON" value={customPayload} onChange={event => setCustomPayload(event.target.value)} />
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Button variant="outlined" disabled={!selected || running} onClick={() => { clearMessages(); preview.mutate(); }}>Preview saved mapping</Button>
              <FormControlLabel control={<Checkbox checked={mapped} onChange={(_, value) => setMapped(value)} />} label="Generate mapped endpoint request" />
            </Stack>
            <Typography fontWeight={700}>Request example</Typography>
            <CodeBlock value={exampleRequest(mapped ? "POST" : definition.method, apiBase() + (mapped ? `/mapped/${operation}` : definition.path), mapped ? sample : definition.sample)} />
          </>}
          {tab === "requests" && <>
            <TextField select label="Approved external endpoint" value={targetName} onChange={event => { setTargetName(event.target.value); clearMessages(); }}>
              {(targets.data ?? []).map(item => <MenuItem key={item.name} value={item.name}>{item.name} · {item.method}</MenuItem>)}
            </TextField>
            {!targets.isLoading && !targets.data?.length && <Alert severity="info">Configure approved HTTPS targets on the MIHUB server using INTEGRATION_PULL_TARGETS_JSON. Credentials remain on the server.</Alert>}
            {target && <Typography fontWeight={700}>{target.method} {target.url}</Typography>}
            <TextField multiline minRows={3} label="Query parameters (JSON object of strings)" value={queryText} onChange={event => setQueryText(event.target.value)} />
            {target && target.method !== "GET" && <TextField multiline minRows={4} label="JSON request body" value={bodyText} onChange={event => setBodyText(event.target.value)} />}
            <Button variant="outlined" startIcon={<SendOutlined />} disabled={!target || running} onClick={() => { clearMessages(); request.mutate("request"); }}>Send external request</Button>
            {target && <CodeBlock value={exampleRequest(target.method, target.url, target.method === "GET" ? null : (() => { try { return parseObject(bodyText); } catch { return {}; } })(), false)} />}
            <Divider />
            <Typography fontWeight={800}>Pull and synchronize records</Typography>
            <TextField select label="Apply operation" value={operation} onChange={event => setOperation(event.target.value as Operation)}>
              {operations.map(item => <MenuItem disabled={!draft.operations.includes(item)} key={item} value={item}>{item}</MenuItem>)}
            </TextField>
            {operation.startsWith("client.") && <FormControlLabel control={<Checkbox checked={upsertClients} onChange={(_, value) => setUpsertClients(value)} />} label="Create new clients or update linked clients automatically" />}
            <TextField label="Response items path" placeholder="data.items" value={itemsPath} onChange={event => setItemsPath(event.target.value)} helperText="Leave blank for a root object or array. Up to 100 records per request." />
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Button variant="outlined" disabled={!selected || target?.method !== "GET" || running} onClick={() => { clearMessages(); request.mutate("preview"); }}>Preview pull</Button>
              <Button variant="contained" startIcon={<DownloadOutlined />} disabled={!selected || target?.method !== "GET" || running} onClick={() => { clearMessages(); request.mutate("apply"); }}>Run synchronization</Button>
            </Stack>
          </>}
          {tab === "history" && <>
            <Typography fontWeight={800}>Link an existing MIHUB record</Typography>
            <Stack direction={{ xs: "column", md: "row" }} gap={1.5}>
              <TextField select label="Record type" value={linkEntity} onChange={event => setLinkEntity(event.target.value as "client" | "ticket")} sx={{ minWidth: 120 }}>
                <MenuItem value="client">Client</MenuItem><MenuItem value="ticket">Ticket</MenuItem>
              </TextField>
              <TextField label="External ID" value={externalId} onChange={event => setExternalId(event.target.value)} />
              <TextField label="MIHUB record ID" value={recordId} type="number" onChange={event => setRecordId(event.target.value)} />
              <Button startIcon={<LinkOutlined />} disabled={!selected || !externalId.trim() || !(Number(recordId) > 0) || running} onClick={() => { clearMessages(); bind.mutate(); }}>Link record</Button>
            </Stack>
            <Divider /><Typography fontWeight={700}>Recent accepted events</Typography>
            {events.data?.items.map(item => <Stack key={item.id} direction="row" justifyContent="space-between" flexWrap="wrap" gap={1}><Typography>{item.event_id}</Typography><Chip size="small" label={item.operation} /><Typography variant="caption">{new Date(item.created_at).toLocaleString()}</Typography></Stack>)}
            {!events.data?.items.length && <Typography color="text.secondary">No accepted events to display.</Typography>}
          </>}
          {result !== null && <><Typography fontWeight={700}>Result</Typography><CodeBlock value={json(result)} /></>}
        </Stack>
      </Paper>
      <Button component="a" href={apiBase() + "/openapi.json"} target="_blank" rel="noopener noreferrer" startIcon={<DescriptionOutlined />} sx={{ alignSelf: "flex-start" }}>OpenAPI specification (JSON)</Button>
    </Stack>
  );
}
