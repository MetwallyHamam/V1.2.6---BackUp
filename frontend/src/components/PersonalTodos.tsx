import { Add, AlarmOutlined, CalendarTodayOutlined, ChecklistOutlined, CheckCircleOutline, ModeEditOutline } from "@mui/icons-material";
import { Alert, Autocomplete, Box, Button, Card, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { serverDateInput, serverDateTimeInput } from "../utils/serverTime";

import { CardAppearanceFields, CardSearch, PersonalCardIcon, PriorityChip, cardStyle, useCardSearch, type PersonalColor, type PersonalPriority } from "./PersonalCardAppearance";

const endpoint = "/personal-todos";
const pageSize = 20;
const queryKey = (ownerId?: number) => ["personal-todos", ownerId];

type RelatedType = "TICKET" | "CLIENT";
export type TodoContext = { type: RelatedType; id: number };
type Todo = {
  id: number;
  title: string;
  color?: PersonalColor;
  priority?: PersonalPriority;
  due_at: string | null;
  reminder_at: string | null;
  email_reminder: boolean;
  related_type: RelatedType | null;
  related_id: number | null;
  completed_at: string | null;
  reminder_queued_at: string | null;
  version: number;
};

export function todoContextFromPath(path: string): TodoContext | undefined {
  const ticket = path.match(/^\/tickets\/(\d+)(?:\/|$)/);
  if (ticket) return { type: "TICKET", id: Number(ticket[1]) };
  const client = path.match(/^\/clients\/(\d+)\/(?:profile|edit)(?:\/|$)/);
  if (client) return { type: "CLIENT", id: Number(client[1]) };
  return undefined;
}

type LinkOption = { id: number; label: string };
type TicketOption = { id: number; ticket_number: string; subject: string };
type ClientOption = { id: number; name: string };

const toTicketOption = (ticket: TicketOption): LinkOption => ({
  id: ticket.id,
  label: `${ticket.ticket_number} · ${ticket.subject}`,
});
const toClientOption = (client: ClientOption): LinkOption => ({ id: client.id, label: client.name });

function TodoLinkPicker({ type, id, onChange }: {
  type: RelatedType;
  id: number | null;
  onChange: (id: number | null) => void;
}) {
  const [input, setInput] = useState("");
  const [selection, setSelection] = useState<LinkOption | null>(null);
  const search = useDeferredValue(input.trim());
  const ticket = type === "TICKET";
  const label = ticket ? "Ticket" : "Client";
  const options = useQuery({
    queryKey: ["personal-todo-link-options", type, search],
    queryFn: async ({ signal }) => {
      const params = { search: search || undefined, limit: 20 };
      if (ticket) return (await api.get<TicketOption[]>("/tickets", { signal, params })).data.map(toTicketOption);
      const { data } = await api.get<{ items: ClientOption[] }>("/clients/search-page", {
        signal, params: { ...params, active_only: false },
      });
      return data.items.map(toClientOption);
    },
  });
  const existing = useQuery({
    queryKey: ["personal-todo-link", type, id],
    enabled: id !== null && selection?.id !== id,
    retry: false,
    queryFn: async ({ signal }) => ticket
      ? toTicketOption((await api.get<TicketOption>(`/tickets/${id}`, { signal })).data)
      : toClientOption((await api.get<ClientOption>(`/clients/${id}`, { signal })).data),
  });
  const value = useMemo(() => id === null ? null : selection ?? existing.data ?? {
    id, label: existing.isError ? `${label} details unavailable` : `Loading ${label.toLowerCase()}…`,
  }, [id, selection, existing.data, existing.isError, label]);

  return (
    <Autocomplete
      value={value}
      options={search === input.trim() ? options.data ?? [] : []}
      loading={options.isFetching || search !== input.trim()}
      filterOptions={(results) => results}
      getOptionKey={(option) => option.id}
      isOptionEqualToValue={(option, selected) => option.id === selected.id}
      onInputChange={(_, text, reason) => setInput(reason === "input" ? text : "")}
      onChange={(_, option) => {
        setSelection(option);
        onChange(option?.id ?? null);
      }}
      renderInput={(params) => (
        <TextField {...params} label={`Search ${label.toLowerCase()}s`}
          error={options.isError}
          helperText={options.isError ? `Could not load ${label.toLowerCase()}s.` : ticket ? "Search by ticket number or subject." : "Search by client name."}
          inputProps={{ ...params.inputProps, maxLength: 100 }} />
      )}
    />
  );
}

export function TodoEditor({ todo, context, initialTitle, initialColor, initialPriority, onClose }: {
  todo?: Todo;
  context?: TodoContext;
  initialTitle?: string;
  initialColor?: PersonalColor;
  initialPriority?: PersonalPriority;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [title, setTitle] = useState(todo?.title ?? initialTitle ?? "");
  const [appearance, setAppearance] = useState({
    color: todo?.color ?? initialColor ?? "neutral",
    priority: todo?.priority ?? initialPriority ?? "normal",
  });
  const [dueAt, setDueAt] = useState(todo?.due_at ? serverDateTimeInput(todo.due_at) : "");
  const originalReminder = todo?.reminder_at ? serverDateTimeInput(todo.reminder_at) : "";
  const [reminderAt, setReminderAt] = useState(originalReminder);
  const [email, setEmail] = useState(todo?.email_reminder ?? false);
  const [relatedType, setRelatedType] = useState<RelatedType | "">(todo?.related_type ?? context?.type ?? "");
  const [relatedId, setRelatedId] = useState<number | null>(todo?.related_id ?? context?.id ?? null);
  const validLink = !relatedType || relatedId !== null;
  const save = useMutation({
    mutationFn: async () => {
      const data = {
        title: title.trim(),
        ...appearance,
        due_at: dueAt || null,
        reminder_at: reminderAt === originalReminder ? (todo?.reminder_at ?? null) : (reminderAt || null),
        email_reminder: Boolean(reminderAt) && email,
        related_type: relatedType || null,
        related_id: relatedType ? relatedId : null,
      };
      return todo ? api.put(`${endpoint}/${todo.id}`, { ...data, version: todo.version }) : api.post(endpoint, data);
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: queryKey(user?.id) });
      onClose();
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (title.trim() && validLink && !save.isPending) save.mutate();
  }

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={save.isPending ? undefined : onClose}>
      <Box component="form" onSubmit={submit}>
        <DialogTitle sx={{ display: "flex", gap: 1, alignItems: "center", fontWeight: 800 }}>
          <ChecklistOutlined color="primary" />{todo ? "Edit to-do" : "Add to-do"}
        </DialogTitle>
        <DialogContent dividers>
          <Stack gap={2}>
            {save.isError && <Alert severity="error">{apiErrorMessage(save.error)}</Alert>}
            <TextField autoFocus required label="Title" value={title}
              onChange={(event) => setTitle(event.target.value)} slotProps={{ htmlInput: { maxLength: 200 } }} />
            <CardAppearanceFields value={appearance} onChange={setAppearance} />
            <TextField type="datetime-local" label="Due date and time" value={dueAt}
              onChange={(event) => setDueAt(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField type="datetime-local" label="Reminder date and time" value={reminderAt}
              helperText="Times use the MIHUB server time zone."
              onChange={(event) => setReminderAt(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            <FormControlLabel label="Email me as well" control={
              <Checkbox checked={Boolean(reminderAt) && email} disabled={!reminderAt}
                onChange={(event) => setEmail(event.target.checked)} />
            } />
            <TextField select label="Link to" value={relatedType}
              onChange={(event) => {
                setRelatedType(event.target.value as RelatedType | "");
                setRelatedId(null);
              }}>
              <MenuItem value="">No link</MenuItem>
              <MenuItem value="TICKET">Ticket</MenuItem>
              <MenuItem value="CLIENT">Client</MenuItem>
            </TextField>
            {relatedType && <TodoLinkPicker key={relatedType} type={relatedType} id={relatedId} onChange={setRelatedId} />}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={save.isPending} onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!title.trim() || !validLink || save.isPending}>Save</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function bucket(todo: Todo): string {
  if (!todo.due_at) return "No due date";
  const due = new Date(todo.due_at);
  if (due.getTime() < Date.now()) return "Overdue";
  return serverDateInput(due) === serverDateInput() ? "Today" : "Upcoming";
}

function TodoCard({ todo, onEdit }: { todo: Todo; onEdit: (todo: Todo) => void }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const action = useMutation({
    mutationFn: async (command: "complete" | "reopen" | 15 | 60 | 1440) => {
      const operation = typeof command === "number" ? "snooze" : command;
      await api.post(`${endpoint}/${todo.id}/${operation}`, {
        version: todo.version,
        ...(typeof command === "number" ? { minutes: command } : {}),
      });
    },
    onSettled: () => cache.invalidateQueries({ queryKey: queryKey(user?.id) }),
  });
  const status = todo.completed_at ? "Completed" : bucket(todo);
  const relatedPath = todo.related_type === "TICKET"
    ? `/tickets/${todo.related_id}`
    : `/clients/${todo.related_id}/profile`;
  return (
    <Card variant="outlined" id={`todo-${todo.id}`} sx={(theme) => cardStyle(todo.color, theme)}>
      <Stack gap={1.25} height="100%">
        <Stack direction="row" gap={1.25} alignItems="flex-start">
          <PersonalCardIcon>{todo.completed_at ? <CheckCircleOutline /> : <ChecklistOutlined />}</PersonalCardIcon>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography fontWeight={800} sx={{ overflowWrap: "anywhere" }}>{todo.title}</Typography>
            <Stack direction="row" gap={0.75} mt={0.75} flexWrap="wrap">
              <PriorityChip value={todo.priority} />
              <Chip size="small" color={status === "Overdue" ? "warning" : status === "Completed" ? "success" : "default"}
                label={status} variant="outlined" />
            </Stack>
          </Box>
        </Stack>
        {todo.due_at && <Stack direction="row" gap={0.75} alignItems="center">
          <CalendarTodayOutlined sx={{ fontSize: 15, color: "text.secondary" }} />
          <Typography variant="body2">Due {new Date(todo.due_at).toLocaleString()}</Typography>
        </Stack>}
        {todo.reminder_at && !todo.completed_at && (
          <Stack direction="row" gap={0.75} alignItems="center">
            <AlarmOutlined sx={{ fontSize: 16, color: "text.secondary" }} />
            <Typography variant="body2" color="text.secondary">
              {todo.reminder_queued_at ? "Reminder queued" : "Reminder"} {new Date(todo.reminder_at).toLocaleString()}
              {todo.email_reminder ? " \u00b7 Email enabled" : ""}
            </Typography>
          </Stack>
        )}
        {action.isError && <Alert severity="error">{apiErrorMessage(action.error)}</Alert>}
        <Box sx={{ flexGrow: 1 }} />
        <Stack direction="row" gap={0.75} flexWrap="wrap" alignItems="center">
          {!todo.completed_at && <Button size="small" startIcon={<ModeEditOutline />} disabled={action.isPending} onClick={() => onEdit(todo)}>Edit</Button>}
          {todo.related_id && <Button size="small" component={Link} to={relatedPath}>
            {todo.related_type === "TICKET" ? "Open ticket" : "Open client"}
          </Button>}
          {!todo.completed_at && <TextField
            select size="small" label="Snooze" value="" disabled={action.isPending}
            onChange={(event) => action.mutate(Number(event.target.value) as 15 | 60 | 1440)}
            sx={{ minWidth: 112 }}
          >
            <MenuItem value={15}>15 minutes</MenuItem>
            <MenuItem value={60}>1 hour</MenuItem>
            <MenuItem value={1440}>24 hours</MenuItem>
          </TextField>}
          <Button size="small" variant="contained" startIcon={<CheckCircleOutline />} disabled={action.isPending}
            onClick={() => action.mutate(todo.completed_at ? "reopen" : "complete")}>
            {todo.completed_at ? "Reopen" : "Complete"}
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
}

export function PersonalTodos({ followLink = false }: { followLink?: boolean }) {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const todoId = Number(followLink ? params.get("todo") : null);
  const linked = Number.isSafeInteger(todoId) && todoId > 0;
  const [editing, setEditing] = useState<Todo | "new" | null>(null);
  const [completed, setCompleted] = useState(false);
  const [page, setPage] = useState(0);
  const { search, term, changeSearch } = useCardSearch(() => setPage(0));
  const list = useQuery({
    queryKey: [...queryKey(user?.id), completed, term, page],
    enabled: user?.user_type === "EMPLOYEE",
    queryFn: async () => (await api.get<Todo[]>(endpoint, {
      params: { completed, search: term, offset: page * pageSize, limit: pageSize + 1 },
    })).data,
  });
  const linkedTodo = useQuery({
    queryKey: [...queryKey(user?.id), "linked", todoId],
    queryFn: async () => (await api.get<Todo>(`${endpoint}/${todoId}`)).data,
    enabled: user?.user_type === "EMPLOYEE" && linked,
    retry: false,
  });
  if (user?.user_type !== "EMPLOYEE") return null;
  const rows = list.data?.slice(0, pageSize) ?? [];

  return (
    <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2.25 }, borderRadius: 4 }}>
      <Stack gap={2}>
        <Stack direction="row" alignItems="center" gap={1.25} flexWrap="wrap">
          <Box sx={{ p: 1, borderRadius: 2.5, bgcolor: "action.selected", color: "primary.main", display: "grid" }}>
            <ChecklistOutlined />
          </Box>
          <Typography variant="h6" component="h2" fontWeight={800} sx={{ flexGrow: 1 }}>My To-Do</Typography>
          <Button startIcon={<Add />} variant="contained" onClick={() => setEditing("new")}>Add to-do</Button>
        </Stack>
        <Stack direction={{ xs: "column", sm: "row" }} gap={1.25}>
          <CardSearch label="Search to-dos" value={search} onChange={changeSearch} />
          <ToggleButtonGroup exclusive size="small" aria-label="To-do view" value={completed ? "completed" : "open"}
            onChange={(_, value: "open" | "completed" | null) => {
              if (value) { setCompleted(value === "completed"); setPage(0); }
            }}
          >
            <ToggleButton value="open">Open</ToggleButton>
            <ToggleButton value="completed">Completed</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
        {linked && (
          <Box>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography fontWeight={700}>Linked to-do</Typography>
              <Button size="small" onClick={() => {
                const next = new URLSearchParams(params);
                next.delete("todo");
                setParams(next, { replace: true });
              }}>Dismiss</Button>
            </Stack>
            {linkedTodo.isError && <Alert severity="error">{apiErrorMessage(linkedTodo.error)}</Alert>}
            {linkedTodo.data && <TodoCard todo={linkedTodo.data} onEdit={setEditing} />}
          </Box>
        )}
        {list.isPending && <Typography color="text.secondary">Loading to-dos?</Typography>}
        {list.isError && <Alert severity="error" action={<Button onClick={() => void list.refetch()}>Retry</Button>}>
          {apiErrorMessage(list.error)}
        </Alert>}
        {list.isSuccess && !rows.length && <Typography color="text.secondary">
          {term ? "No matching to-dos." : completed ? "No completed to-dos." : "No open to-dos."}
        </Typography>}
        <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }}>
          {rows.filter((todo) => !linked || todo.id !== todoId).map((todo) =>
            <TodoCard key={todo.id} todo={todo} onEdit={setEditing} />)}
        </Box>
        {(page > 0 || (list.data?.length ?? 0) > pageSize) && <Stack direction="row" justifyContent="space-between">
          <Button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button disabled={(list.data?.length ?? 0) <= pageSize} onClick={() => setPage(page + 1)}>Next</Button>
        </Stack>}
      </Stack>
      {editing && <TodoEditor todo={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </Paper>
  );
}
