import { Add, Close, PushPinOutlined, StickyNote2Outlined } from "@mui/icons-material";
import { Alert, Box, Button, Card, Chip, ClickAwayListener, Drawer, IconButton, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography, useMediaQuery, useTheme } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { isSupportAssistantAppPath, supportAssistantAppPath } from "../auth/supportAssistantApp";
import { randomUuid } from "../utils/randomUuid";
import { TodoEditor, todoContextFromPath, type TodoContext } from "./PersonalTodos";

import { CardAppearanceFields, CardSearch, PersonalCardIcon, PriorityChip, cardStyle, useCardSearch, type PersonalColor, type PersonalPriority } from "./PersonalCardAppearance";

const endpoint = "/personal-notes";
const queryKey = (ownerId?: number) => ["personal-notes", ownerId];
const pageSize = 15;
export const personalNotesWidth = 400;

export function isPersonalNotesOpen(view: string | null): boolean {
  return view === "all" || view === "new" || (Number.isSafeInteger(Number(view)) && Number(view) > 0);
}

type NoteContents = {
  title: string;
  body: string;
  color: PersonalColor;
  priority: PersonalPriority;
  related_type: TodoContext["type"] | null;
  related_id: number | null;
};

type Note = NoteContents & {
  id: number;
  pinned: boolean;
  archived_at: string | null;
  updated_at: string;
  version: number;
};

type NoteAction = "pin" | "unpin" | "archive" | "restore";

function noteContents(note?: Note): NoteContents {
  return {
    title: note?.title ?? "",
    body: note?.body ?? "",
    color: note?.color ?? "sun",
    priority: note?.priority ?? "normal",
    related_type: note?.related_type ?? null,
    related_id: note?.related_id ?? null,
  };
}

export function useNotesNavigation() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  return {
    view: params.get("notes"),
    navigate: (view: string | null) => {
      const next = new URLSearchParams(params);
      if (view === null) next.delete("notes");
      else next.set("notes", view);
      navigate({ search: next.toString(), hash: location.hash }, { replace: true, state: location.state });
    },
  };
}

function linkContext(note: NoteContents): TodoContext | undefined {
  return note.related_type && note.related_id ? { type: note.related_type, id: note.related_id } : undefined;
}

function NoteCard({ note, onOpen }: { note: Note; onOpen: (id: number) => void }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [createTodo, setCreateTodo] = useState(false);
  const mutation = useMutation({
    mutationFn: (action: NoteAction) => api.post(
      endpoint + "/" + note.id + "/state",
      { action, version: note.version },
    ),
    onSettled: () => cache.invalidateQueries({ queryKey: queryKey(user?.id) }),
  });

  return (
    <Card variant="outlined" sx={(theme) => cardStyle(note.color, theme)}>
      <Stack gap={1.25} height="100%">
        <Stack direction="row" gap={1.25} alignItems="flex-start">
          <PersonalCardIcon><StickyNote2Outlined /></PersonalCardIcon>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography fontWeight={800} sx={{ overflowWrap: "anywhere" }}>{note.title || "Untitled note"}</Typography>
            <Stack direction="row" gap={0.75} mt={0.75} flexWrap="wrap">
              <PriorityChip value={note.priority} />
              {note.pinned && <Chip label="Pinned" size="small" variant="outlined" icon={<PushPinOutlined />} />}
            </Stack>
          </Box>
        </Stack>
        {note.body && <Typography variant="body2" sx={{
          whiteSpace: "pre-wrap", overflowWrap: "anywhere", display: "-webkit-box",
          WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden",
        }}>{note.body}</Typography>}
        <Box sx={{ flexGrow: 1 }} />
        {mutation.isError && <Alert severity="error">{apiErrorMessage(mutation.error)}</Alert>}
        <Stack direction="row" gap={0.5} flexWrap="wrap">
          <Button size="small" onClick={() => onOpen(note.id)}>{note.archived_at ? "Read" : "Edit"}</Button>
          {note.archived_at ? (
            <Button size="small" disabled={mutation.isPending} onClick={() => mutation.mutate("restore")}>Restore</Button>
          ) : (
            <>
              <Button size="small" disabled={mutation.isPending} onClick={() => mutation.mutate(note.pinned ? "unpin" : "pin")}>
                {note.pinned ? "Unpin" : "Pin"}
              </Button>
              <Button size="small" disabled={mutation.isPending} onClick={() => mutation.mutate("archive")}>Archive</Button>
              <Button size="small" variant="outlined" onClick={() => setCreateTodo(true)}>Create to-do</Button>
            </>
          )}
        </Stack>
      </Stack>
      {createTodo && <TodoEditor
        initialTitle={(note.title || note.body.trim().split(/\r?\n/, 1)[0]).slice(0, 200)}
        context={linkContext(note)}
        initialColor={note.color}
        initialPriority={note.priority}
        onClose={() => setCreateTodo(false)}
      />}
    </Card>
  );
}

function NoteEditor({ initial, context, onBack, onUnsavedChange }: {
  initial?: Note;
  context?: TodoContext;
  onBack: () => void;
  onUnsavedChange: (unsaved: boolean) => void;
}) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [saved, setSaved] = useState(initial);
  const [requestKey] = useState(randomUuid);
  const [draft, setDraft] = useState(() => noteContents(initial));
  const original = noteContents(saved);
  const hasContent = Boolean(draft.title.trim() || draft.body.trim());
  const changed = draft.title.trim() !== original.title || draft.body !== original.body ||
    draft.color !== original.color || draft.priority !== original.priority ||
    draft.related_type !== original.related_type || draft.related_id !== original.related_id;
  const save = useMutation({
    mutationFn: async (values: NoteContents) => (saved
      ? await api.put<Note>(endpoint + "/" + saved.id, { ...values, version: saved.version })
      : await api.post<Note>(endpoint, { ...values, request_key: requestKey })
    ).data,
    onSuccess: (note) => {
      setSaved(note);
      cache.setQueryData([...queryKey(user?.id), "detail", note.id], note);
      void cache.invalidateQueries({ queryKey: [...queryKey(user?.id), "list"] });
    },
  });
  const { isPending, isError, mutate } = save;
  const archived = Boolean(saved?.archived_at);
  const unsaved = isPending || (changed && Boolean(saved || hasContent));
  useLayoutEffect(() => {
    onUnsavedChange(unsaved);
    return () => onUnsavedChange(false);
  }, [unsaved, onUnsavedChange]);
  useEffect(() => {
    if (archived || !changed || !hasContent || isPending || isError) return;
    const timer = window.setTimeout(() => mutate({ ...draft, title: draft.title.trim() }), 600);
    return () => window.clearTimeout(timer);
  }, [archived, changed, hasContent, isError, isPending, draft, mutate]);

  useEffect(() => {
    if (!changed || (!saved && !hasContent)) return;
    const preventUnsavedExit = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", preventUnsavedExit);
    return () => window.removeEventListener("beforeunload", preventUnsavedExit);
  }, [changed, hasContent, saved]);

  const linked = linkContext(draft);
  const assistant = isSupportAssistantAppPath(useLocation().pathname);
  return (
    <Stack gap={2}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Button onClick={onBack} disabled={unsaved}>Back to notes</Button>
        <Typography variant="caption" role="status">
          {isPending ? "Saving?" : isError ? "Could not save" : changed && hasContent ? "Waiting to save?" : !changed && saved ? "Saved" : ""}
        </Typography>
      </Stack>
      {save.isError && <Alert severity="error" action={
        <Button onClick={() => mutate({ ...draft, title: draft.title.trim() })} disabled={!hasContent}>Retry</Button>
      }>{apiErrorMessage(save.error)}</Alert>}
      <Paper variant="outlined" sx={(theme) => cardStyle(draft.color, theme)}>
        <Stack gap={2}>
          <TextField autoFocus={!archived} label="Title (optional)" value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            slotProps={{ htmlInput: { maxLength: 120 }, input: { readOnly: archived } }} />
          <TextField multiline minRows={8} label="Note" value={draft.body}
            onChange={(event) => setDraft({ ...draft, body: event.target.value })}
            slotProps={{ htmlInput: { maxLength: 8000 }, input: { readOnly: archived } }} />
          {archived ? <PriorityChip value={draft.priority} /> : (
            <CardAppearanceFields value={draft} onChange={(appearance) => setDraft({ ...draft, ...appearance })} />
          )}
        </Stack>
      </Paper>
      <Stack direction="row" flexWrap="wrap" gap={0.5}>
        {linked && <Button component={Link} disabled={changed || isPending} to={linked.type === "TICKET"
          ? `${assistant ? supportAssistantAppPath : ""}/tickets/${linked.id}` : `/clients/${linked.id}/profile`}
          target={assistant && linked.type === "CLIENT" ? "_blank" : undefined} rel="noopener">
          {linked.type === "TICKET" ? "Open linked ticket" : "Open linked client"}
        </Button>}
        {!archived && linked && <Button onClick={() => setDraft({ ...draft, related_type: null, related_id: null })}>Remove link</Button>}
        {!archived && !linked && context && <Button onClick={() => setDraft({
          ...draft, related_type: context.type, related_id: context.id,
        })}>Link current {context.type === "TICKET" ? "ticket" : "client"}</Button>}
        {changed && !isPending && (isError || !hasContent) && Boolean(saved || hasContent) && (
          <Button color="warning" onClick={() => {
            setDraft(original);
            save.reset();
          }}>Discard unsaved changes</Button>
        )}
      </Stack>
    </Stack>
  );
}

function NoteList({ onOpen }: { onOpen: (id: number) => void }) {
  const { user } = useAuth();
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(0);
  const { search, term, changeSearch } = useCardSearch(() => setPage(0));
  const notes = useQuery({
    queryKey: [...queryKey(user?.id), "list", archived, term, page],
    queryFn: async () => (await api.get<Note[]>(endpoint, {
      params: { archived, search: term, offset: page * pageSize, limit: pageSize + 1 },
    })).data,
  });

  return (
    <Stack gap={1.5}>
      <CardSearch label="Search notes" value={search} onChange={changeSearch} />
      <ToggleButtonGroup exclusive size="small" aria-label="Notes view" value={archived ? "archived" : "active"}
        onChange={(_, value: "active" | "archived" | null) => {
          if (value) { setArchived(value === "archived"); setPage(0); }
        }}
      >
        <ToggleButton value="active">Active</ToggleButton>
        <ToggleButton value="archived">Archived</ToggleButton>
      </ToggleButtonGroup>
      {notes.isPending && <Typography color="text.secondary">Loading notes?</Typography>}
      {notes.isError && <Alert severity="error" action={<Button onClick={() => void notes.refetch()}>Retry</Button>}>
        {apiErrorMessage(notes.error)}
      </Alert>}
      {notes.isSuccess && !notes.data.length && <Typography color="text.secondary">
        {term ? "No matching notes." : archived ? "No archived notes." : "No notes yet."}
      </Typography>}
      {notes.data?.slice(0, pageSize).map((note) => <NoteCard key={note.id} note={note} onOpen={onOpen} />)}
      {(page > 0 || (notes.data?.length ?? 0) > pageSize) && (
        <Stack direction="row" justifyContent="space-between">
          <Button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button disabled={(notes.data?.length ?? 0) <= pageSize} onClick={() => setPage(page + 1)}>Next</Button>
        </Stack>
      )}
    </Stack>
  );
}

export function PersonalNotesButton({ overlay = false }: { overlay?: boolean } = {}) {
  const { user } = useAuth();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("lg")) && !overlay;
  const location = useLocation();
  const { view: urlView, navigate } = useNotesNavigation();
  const openView = useRef(urlView);
  const closing = useRef(false);
  // Route-owned query updates can omit the drawer parameter while it is open.
  const view = closing.current ? null : (urlView ?? openView.current);
  useLayoutEffect(() => {
    if (closing.current) {
      if (urlView === null) closing.current = false;
      return;
    }
    if (urlView === null && view !== null) navigate(view);
    else openView.current = urlView;
  }, [navigate, urlView, view]);
  const dismiss = () => {
    closing.current = true;
    openView.current = null;
    navigate(null);
  };
  const noteId = Number(view);
  const viewingNote = Number.isSafeInteger(noteId) && noteId > 0;
  const editing = viewingNote || view === "new";
  const open = user?.user_type === "EMPLOYEE" && isPersonalNotesOpen(view);
  const [unsaved, setUnsaved] = useState(false);
  const [dismissRequested, setDismissRequested] = useState(false);
  useEffect(() => {
    if (!open) setDismissRequested(false);
    else if (dismissRequested && !unsaved) {
      setDismissRequested(false);
      dismiss();
    }
  }, [dismissRequested, dismiss, open, unsaved]);
  const detail = useQuery({
    queryKey: [...queryKey(user?.id), "detail", noteId],
    queryFn: async () => (await api.get<Note>(endpoint + "/" + noteId)).data,
    enabled: user?.user_type === "EMPLOYEE" && viewingNote,
    retry: false,
  });
  if (user?.user_type !== "EMPLOYEE") return null;
  const close = () => {
    if (!open) return;
    if (unsaved) setDismissRequested(true);
    else dismiss();
  };
  return (
    <ClickAwayListener onClickAway={(event) => {
      const navigation = event.target instanceof Element &&
        event.target.closest("a[href], header, nav, [role='menuitem'], [data-open-personal-note]");
      if (desktop && !navigation) close();
    }}>
      <Box>
        <Tooltip title="My Notes"><IconButton color="inherit" aria-label="Open My Notes"
          aria-expanded={open} onClick={() => { if (open) close(); else navigate("all"); }}>
          <StickyNote2Outlined />
        </IconButton></Tooltip>
        <Drawer
          anchor={theme.direction === "rtl" ? "left" : "right"}
          variant={desktop ? "persistent" : "temporary"}
          open={open}
          onClose={close}
          slotProps={{ paper: {
            role: desktop ? "complementary" : "dialog",
            "aria-label": "My Notes",
            sx: {
              width: { xs: "100%", sm: personalNotesWidth },
              ...(desktop && { top: 64, height: "calc(100% - 64px)" }),
            },
          } }}
        >
          <Stack gap={2} sx={{ p: 2 }}>
            <Stack direction="row" gap={1} alignItems="center">
              <Box sx={{ p: 0.85, borderRadius: 2.5, bgcolor: "action.selected", color: "primary.main", display: "grid" }}>
                <StickyNote2Outlined />
              </Box>
              <Typography variant="h6" component="h2" fontWeight={800} sx={{ flexGrow: 1 }}>My Notes</Typography>
              {!editing && <Button size="small" startIcon={<Add />} variant="contained" onClick={() => navigate("new")}>New note</Button>}
              <IconButton aria-label="Close My Notes" onClick={close}><Close /></IconButton>
            </Stack>
            {view === "all" && <NoteList onOpen={(id) => navigate(String(id))} />}
            {viewingNote && detail.isPending && <Typography color="text.secondary">Loading note?</Typography>}
            {viewingNote && detail.isError && <Alert severity="error" action={<Button onClick={() => navigate("all")}>Back</Button>}>
              {apiErrorMessage(detail.error)}
            </Alert>}
            {(view === "new" || (viewingNote && detail.data)) && (
              <NoteEditor key={view} initial={viewingNote ? detail.data : undefined}
                context={todoContextFromPath(location.pathname)} onBack={() => navigate("all")}
                onUnsavedChange={setUnsaved} />
            )}
          </Stack>
        </Drawer>
      </Box>
    </ClickAwayListener>
  );
}

export function PersonalNotesPreview() {
  const { user } = useAuth();
  const { navigate } = useNotesNavigation();
  const [page, setPage] = useState(0);
  const { search, term, changeSearch } = useCardSearch(() => setPage(0));
  const limit = term ? 6 : 3;
  const notes = useQuery({
    queryKey: [...queryKey(user?.id), "list", "workspace-preview", term, page],
    enabled: user?.user_type === "EMPLOYEE",
    queryFn: async () => (await api.get<Note[]>(endpoint, {
      params: { search: term, offset: page * limit, limit: term ? limit + 1 : limit },
    })).data,
  });
  if (user?.user_type !== "EMPLOYEE") return null;
  return (
    <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2.25 }, borderRadius: 4 }}>
      <Stack gap={2}>
        <Stack direction="row" alignItems="center" gap={1.25} flexWrap="wrap">
          <Box sx={{ p: 1, borderRadius: 2.5, bgcolor: "action.selected", color: "primary.main", display: "grid" }}>
            <StickyNote2Outlined />
          </Box>
          <Typography variant="h6" component="h2" fontWeight={800} sx={{ flexGrow: 1 }}>My Notes</Typography>
          <Button onClick={() => navigate("all")}>Open all notes</Button>
          <Button startIcon={<Add />} variant="contained" onClick={() => navigate("new")}>New note</Button>
        </Stack>
        <CardSearch label="Search active notes" value={search} onChange={changeSearch} />
        {notes.isPending && <Typography color="text.secondary">Loading notes\u2026</Typography>}
        {notes.isError && <Alert severity="error" action={<Button onClick={() => void notes.refetch()}>Retry</Button>}>
          {apiErrorMessage(notes.error)}
        </Alert>}
        {notes.isSuccess && !notes.data.length && <Typography color="text.secondary">
          {term ? "No matching notes." : "No notes yet."}
        </Typography>}
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: 1.5 }}>
          {notes.data?.slice(0, limit).map((note) => <NoteCard key={note.id} note={note} onOpen={(id) => navigate(String(id))} />)}
        </Box>
        {term && (page > 0 || (notes.data?.length ?? 0) > limit) && (
          <Stack direction="row" justifyContent="space-between">
            <Button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button disabled={(notes.data?.length ?? 0) <= limit} onClick={() => setPage(page + 1)}>Next</Button>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
