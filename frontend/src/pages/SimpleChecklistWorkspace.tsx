import { GridView, Save, ViewKanban } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  LinearProgress,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";

type Schedule = {
  id: number;
  client_id: number;
  assigned_user_id: number | null;
  version: number;
  client_name: string;
  template_name: string;
  assigned_user_name: string | null;
  next_generate_at: string;
  interval_days: number;
  is_active: boolean;
  is_paused: boolean;
  last_occurrence_id: number | null;
  last_occurrence_number: string | null;
  last_status: string | null;
  last_workflow_status: string | null;
  last_due_at: string | null;
  last_completed_at: string | null;
  last_required_complete: number;
  last_required_total: number;
  last_evidence_gaps: number;
};
type Item = {
  id: number;
  title: string;
  instructions?: string | null;
  resource_type: string;
  resource_path: string | null;
  check_date: string | null;
  state: string;
  is_required: boolean;
  responsibility: string;
  evidence_type: string;
  evidence_required: boolean;
  evidence_id?: number | null;
  evidence_reference?: string | null;
  result_note?: string | null;
  client_contact?: string | null;
  follow_up_ticket?: {
    id: number;
    ticket_number: string;
    status: string;
    assigned_user_name: string | null;
    due_at: string | null;
  } | null;
};
type Occurrence = {
  id: number;
  occurrence_number: string;
  client_name: string;
  template_name: string;
  assigned_user_name: string | null;
  due_at: string;
  status: string;
  workflow_status: string;
  version: number;
  required_complete: number;
  required_total: number;
  service_provided?: string | null;
  completion_summary?: string | null;
  items: Item[] | null;
  execution_draft?: ExecutionDraft | null;
};
type DraftItem = Item & {
  resource_path: string;
  check_date: string;
  evidence_file?: File | null;
  create_follow_up_ticket?: boolean;
};
type SavedResult = Pick<DraftItem, "resource_path" | "check_date" | "result_note" | "evidence_id" | "evidence_reference" | "client_contact" | "create_follow_up_ticket" | "state"> & { item_id: number };
type ExecutionDraft = {
  version: number;
  saved_at: string;
  service_provided: string;
  client_summary: string;
  items: SavedResult[];
};
type Filter = "ALL" | "ATTENTION" | "DUE" | "COMPLETED";
type Engineer = { id: number; full_name: string };

const executionSteps = ["Overview", "Record results", "Review and complete"];
const resultLabels: Record<string, string> = {
  PENDING: "Not recorded",
  COMPLETE: "Complete",
  NEED_ATTENTION: "Not completed",
  CLIENT_RESPONSIBILITY: "Customer responsibility",
};

function taskIssue(item: DraftItem) {
  if (item.state === "PENDING") return "Select a result.";
  if (item.state === "COMPLETE" && !item.resource_path.trim()) return "Enter the verified path or URL.";
  if (item.state === "NEED_ATTENTION" && !item.result_note?.trim()) return "Enter the reason this task was not completed.";
  if (item.state === "CLIENT_RESPONSIBILITY" && !item.result_note?.trim()) return "Describe the action the customer needs to take.";
  if ((item.state === "CLIENT_RESPONSIBILITY" ||
    (item.state === "COMPLETE" && item.evidence_required && item.evidence_type === "FILE")) &&
    !item.evidence_file && !item.evidence_id) return "Attach the required evidence.";
  return "";
}

const day = 86_400_000;
const overdueDays = (schedule: Schedule) =>
  Math.max(
    0,
    Math.floor(
      (Date.now() -
        new Date(schedule.last_due_at ?? schedule.next_generate_at).getTime()) /
        day,
    ),
  );
const needsAttention = (schedule: Schedule) =>
  !schedule.is_paused &&
  (schedule.last_status === "BLOCKED" ||
    new Date(schedule.last_due_at ?? schedule.next_generate_at).getTime() <
      Date.now() ||
    schedule.last_workflow_status === "NEED_ATTENTION" ||
    schedule.last_evidence_gaps > 0);
const completedThisWeek = (schedule: Schedule) => {
  if (!schedule.last_completed_at) return false;
  return Date.now() - new Date(schedule.last_completed_at).getTime() <= 7 * day;
};
const dueThisWeek = (schedule: Schedule) =>
  !schedule.is_paused &&
  new Date(schedule.last_due_at ?? schedule.next_generate_at).getTime() >=
    Date.now() &&
  new Date(schedule.last_due_at ?? schedule.next_generate_at).getTime() <=
    Date.now() + 7 * day;

type StatusStyle = { label: string; color: string };
const statusStyles = {
  COMPLETED: { label: "Completed", color: "#2E7D32" },
  NEEDS_ATTENTION: { label: "Needs attention", color: "#D32F2F" },
  OVERDUE: { label: "Overdue", color: "#B71C1C" },
  DUE_THIS_WEEK: { label: "Pending · due this week", color: "#ED6C02" },
  UPCOMING: { label: "Upcoming", color: "#1976D2" },
  NOT_STARTED: { label: "Not started", color: "#757575" },
  PAUSED: { label: "Paused", color: "#616161" },
} satisfies Record<string, StatusStyle>;
const scheduleStatusStyle = (schedule: Schedule): StatusStyle => {
  if (schedule.is_paused) return statusStyles.PAUSED;
  if (needsAttention(schedule)) return statusStyles.NEEDS_ATTENTION;
  if (overdueDays(schedule) > 0) return statusStyles.OVERDUE;
  if (dueThisWeek(schedule)) return statusStyles.DUE_THIS_WEEK;
  if (completedThisWeek(schedule)) return statusStyles.COMPLETED;
  if (schedule.last_occurrence_id) return statusStyles.UPCOMING;
  return statusStyles.NOT_STARTED;
};
const eventStatusStyle = (event: Occurrence): StatusStyle => {
  const status = event.workflow_status || event.status;
  if (status === "COMPLETE" || status === "COMPLETED")
    return statusStyles.COMPLETED;
  if (status === "NEED_ATTENTION" || status === "BLOCKED")
    return statusStyles.NEEDS_ATTENTION;
  if (new Date(event.due_at).getTime() < Date.now())
    return statusStyles.OVERDUE;
  if (status === "PENDING" || status === "IN_PROGRESS")
    return statusStyles.DUE_THIS_WEEK;
  return statusStyles.UPCOMING;
};

export function SimpleChecklistWorkspace({ monitor }: { monitor?: boolean }) {
  const initialParams = new URLSearchParams(window.location.search);
  const requestedFilter = initialParams.get("filter") as Filter | null;
  const requestedClientId = Number(initialParams.get("client_id"));
  const { hasPermission } = useAuth();
  const cache = useQueryClient();
  const [filter, setFilter] = useState<Filter>(
    requestedFilter &&
      ["ALL", "ATTENTION", "DUE", "COMPLETED"].includes(requestedFilter)
      ? requestedFilter
      : monitor
        ? "ATTENTION"
        : "ALL",
  );
  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const layoutKey = `supporthub-checklist-layout-${monitor ? "monitor" : "mine"}`;
  const defaultLayout = (() => {
    try { return JSON.parse(window.localStorage.getItem(layoutKey) || window.localStorage.getItem(`${layoutKey}-default`) || "null") as { layout: "GRID" | "LANES"; groupBy: "STATUS" | "ENGINEER" } | null; } catch { return null; }
  })();
  const [layout, setLayout] = useState<"GRID" | "LANES">(
    monitor ? (defaultLayout?.layout ?? "LANES") : "GRID",
  );
  const [groupBy, setGroupBy] = useState<"STATUS" | "ENGINEER">(defaultLayout?.groupBy ?? "STATUS");
  const [selected, setSelected] = useState<Occurrence | null>(null);
  const [historySchedule, setHistorySchedule] = useState<Schedule | null>(null);
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");
  const [transferUserId, setTransferUserId] = useState("");
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [executionStep, setExecutionStep] = useState(0);
  const [taskIndex, setTaskIndex] = useState(0);
  const [savedDraft, setSavedDraft] = useState<ExecutionDraft | null>(null);
  const [serviceProvided, setServiceProvided] = useState("");
  const [clientSummary, setClientSummary] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [cardMenu, setCardMenu] = useState<{
    schedule: Schedule;
    mouseX: number;
    mouseY: number;
  } | null>(null);
  const schedules = useQuery({
    queryKey: ["service-checklist-schedules", monitor ? "monitor" : "mine"],
    queryFn: async () =>
      (
        await api.get<Schedule[]>("/service-checklists/schedules", {
          params: monitor ? undefined : { scope: "mine" },
        })
      ).data,
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: "always",
  });
  const detail = useQuery({
    queryKey: ["service-checklist-event", selected?.id],
    queryFn: async () =>
      (
        await api.get<Occurrence>(
          `/service-checklists/occurrences/${selected!.id}`,
        )
      ).data,
    enabled: Boolean(selected),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useEffect(() => {
    if (detail.isFetching || !detail.data?.items || !selected) return;
    const editable = !monitor && !["COMPLETED", "CANCELLED"].includes(detail.data.status);
    const serverDraft = editable ? detail.data.execution_draft : null;
    if (serverDraft) {
      const results = new Map(serverDraft.items.map((item) => [item.item_id, item]));
      setDraftItems(detail.data.items.map((item) => ({
        ...item,
        resource_path: item.resource_path ?? "",
        check_date: (item.check_date ?? new Date().toISOString()).slice(0, 10),
        ...results.get(item.id),
        evidence_file: null,
      })));
      setServiceProvided(serverDraft.service_provided);
      setClientSummary(serverDraft.client_summary);
      setSavedDraft(serverDraft);
      return;
    }
    const storageKey = `supporthub-checklist-draft-${selected.id}`;
    try {
      const saved = editable ? JSON.parse(localStorage.getItem(storageKey) || "null") as {
        items?: DraftItem[];
        serviceProvided?: string;
        clientSummary?: string;
      } | null : null;
      if (saved?.items?.length && saved.items.length === detail.data.items.length &&
        detail.data.items.every((item) => saved.items?.some((entry) => entry.id === item.id))) {
        const savedItems = new Map(saved.items.map((item) => [item.id, item]));
        setDraftItems(detail.data.items.map((item) => ({
          ...item, ...savedItems.get(item.id)!, instructions: item.instructions, evidence_file: null,
        })));
        setServiceProvided(saved.serviceProvided || `${selected.template_name} completed`);
        setClientSummary(saved.clientSummary === "Checklist completed with no exceptions." ? "" : saved.clientSummary ?? "");
        return;
      }
    } catch { /* Ignore an invalid local draft. */ }
    setDraftItems(
      detail.data.items.map((item) => ({
        ...item,
        state: ["CLIENT_RESPONSIBILITY", "CLIENT_RESPONSIBLE"].includes(item.state)
          ? "CLIENT_RESPONSIBILITY"
          : item.state === "NEED_ATTENTION"
            ? "NEED_ATTENTION"
            : ["COMPLETE", "COMPLETED"].includes(item.state)
              ? "COMPLETE"
              : "PENDING",
        resource_path: item.resource_path ?? "",
        check_date: (item.check_date ?? new Date().toISOString()).slice(0, 10),
        client_contact: item.client_contact ?? "",
        result_note: item.result_note ?? "",
        evidence_file: null,
        create_follow_up_ticket: item.state === "NEED_ATTENTION",
      })),
    );
    setServiceProvided(detail.data.service_provided || `${selected.template_name} completed`);
    setClientSummary(detail.data.completion_summary ?? "");
  }, [detail.data, detail.isFetching, monitor, selected]);
  useEffect(() => {
    if (!selected || monitor || !detail.data || ["COMPLETED", "CANCELLED"].includes(detail.data.status) || !draftItems.length) return;
    const serializable = draftItems.map(({ evidence_file, ...item }) => {
      void evidence_file;
      return item;
    });
    localStorage.setItem(
      `supporthub-checklist-draft-${selected.id}`,
      JSON.stringify({ items: serializable, serviceProvided, clientSummary }),
    );
  }, [clientSummary, detail.data, draftItems, monitor, selected, serviceProvided]);
  const history = useQuery({
    queryKey: [
      "service-checklist-history",
      historySchedule?.id,
      historyFrom,
      historyTo,
    ],
    queryFn: async () =>
      (
        await api.get<Occurrence[]>(
          `/service-checklists/schedules/${historySchedule!.id}/history`,
          {
            params: {
              date_from: historyFrom ? `${historyFrom}T00:00:00` : undefined,
              date_to: historyTo ? `${historyTo}T23:59:59` : undefined,
            },
          },
        )
      ).data,
    enabled: Boolean(historySchedule),
  });
  const canTransfer =
    hasPermission("service_checklist.schedule.manage") ||
    hasPermission("service_checklist.reassign");
  const engineers = useQuery({
    queryKey: ["service-checklist-assignees", "history-transfer"],
    queryFn: async () =>
      (await api.get<Engineer[]>("/service-checklists/assignees")).data,
    enabled: Boolean(historySchedule && canTransfer),
  });
  const openEvent = (event: Occurrence) => {
    setError("");
    setDraftItems([]);
    setExecutionStep(0);
    setTaskIndex(0);
    setSavedDraft(null);
    setSelected(event);
  };
  const addEvent = useMutation({
    mutationFn: async (scheduleId: number) =>
      (
        await api.post<Occurrence>(
          `/service-checklists/schedules/${scheduleId}/events`,
        )
      ).data,
    onSuccess: async (event) => {
      openEvent(event);
      await cache.invalidateQueries({
        queryKey: ["service-checklist-schedules"],
      });
    },
    onError: (cause) =>
      setError(
        apiErrorMessage(cause, "The checklist event could not be opened."),
      ),
  });
  const openLatest = async (schedule: Schedule) => {
    if (!schedule.last_occurrence_id) {
      if (!monitor) addEvent.mutate(schedule.id);
      return;
    }
    try {
      const event = (
        await api.get<Occurrence>(
          `/service-checklists/occurrences/${schedule.last_occurrence_id}`,
        )
      ).data;
      openEvent(event);
    } catch (cause) {
      setError(
        apiErrorMessage(
          cause,
          "The latest checklist event could not be opened.",
        ),
      );
    }
  };
  const openHistory = (schedule: Schedule) => {
    setHistorySchedule(schedule);
    setTransferUserId(String(schedule.assigned_user_id ?? ""));
    setHistoryFrom("");
    setHistoryTo("");
  };
  const save = useMutation({
    mutationFn: async ({ complete }: { complete: boolean }) => {
      if (!selected || (complete && draftItems.some(taskIssue))) throw new Error("Finish recording the checklist results before submitting.");
      const items: SavedResult[] = [];
      for (const item of draftItems) {
        let evidenceId: number | null = item.evidence_id ?? null;
        if (item.evidence_file) {
          const file = item.evidence_file;
          const upload = new FormData();
          upload.append("upload", file);
          evidenceId = (
            await api.post<{ id: number }>(
              `/service-checklists/occurrences/${selected.id}/evidence`,
              upload,
            )
          ).data.id;
          setDraftItems((current) => current.map((entry) => entry.id === item.id ? {
            ...entry,
            evidence_id: evidenceId,
            evidence_reference: file.name,
            evidence_file: null,
          } : entry));
        }
        items.push({
          item_id: item.id,
          state: item.state,
          resource_path: item.resource_path,
          check_date: item.check_date,
          result_note: item.result_note || null,
          evidence_reference: item.evidence_file?.name || item.evidence_reference || item.resource_path || item.result_note || null,
          evidence_id: evidenceId,
          client_contact: item.client_contact || null,
          create_follow_up_ticket: Boolean(item.create_follow_up_ticket),
        });
      }
      const version = savedDraft?.version ?? detail.data?.version ?? selected.version;
      if (!complete) {
        return (await api.put<ExecutionDraft>(
          `/service-checklists/occurrences/${selected.id}/execution-draft`,
          { version, items, service_provided: serviceProvided, client_summary: clientSummary },
        )).data;
      }
      await api.post(
          `/service-checklists/occurrences/${selected.id}/quick-complete`,
          {
            version,
            items: items.map(({ state, result_note, check_date, ...item }) => ({
              ...item,
              choice: state === "NEED_ATTENTION" ? "NEEDS_ATTENTION" : state === "CLIENT_RESPONSIBILITY" ? "CLIENT_ACTION" : "DONE",
              note: result_note,
              check_date: check_date || new Date().toISOString(),
            })),
            service_provided: serviceProvided,
            completion_summary: clientSummary,
            complete: true,
          },
      );
      return null;
    },
    onSuccess: async (draft) => {
      await cache.invalidateQueries({ queryKey: ["service-checklist-event", selected?.id], refetchType: "none" });
      if (draft) {
        setSavedDraft(draft);
        return;
      }
      if (selected) localStorage.removeItem(`supporthub-checklist-draft-${selected.id}`);
      setSelected(null);
      setDraftItems([]);
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["service-checklist-schedules"] }),
        cache.invalidateQueries({
          queryKey: ["service-checklist-occurrences"],
        }),
      ]);
    },
    onError: (cause) =>
      setError(
        apiErrorMessage(cause, "The checklist event could not be saved."),
      ),
  });
  const reminder = useMutation({
    mutationFn: async (scheduleIds: number[]) =>
      (
        await api.post<{ sent: number; deduplicated: number }>(
          "/service-checklists/schedules/bulk-reminders",
          { schedule_ids: scheduleIds },
        )
      ).data,
    onSuccess: (result) => {
      setMessage(
        `${result.sent} reminder(s) sent${result.deduplicated ? `; ${result.deduplicated} already sent today` : ""}.`,
      );
      setSelectedCards([]);
    },
    onError: (cause) =>
      setError(apiErrorMessage(cause, "The reminders could not be sent.")),
  });
  const transfer = useMutation({
    mutationFn: async () => {
      if (!historySchedule || !transferUserId) return;
      return api.post(
        `/service-checklists/schedules/${historySchedule.id}/reassign`,
        {
          version: historySchedule.version,
          assigned_user_id: Number(transferUserId),
          reason: "Client checklist transferred from checklist history",
        },
      );
    },
    onSuccess: async () => {
      setMessage("The client checklist assignment was transferred.");
      setHistorySchedule(null);
      await cache.invalidateQueries({
        queryKey: ["service-checklist-schedules"],
      });
    },
    onError: (cause) =>
      setError(
        apiErrorMessage(
          cause,
          "The checklist assignment could not be transferred.",
        ),
      ),
  });
  const exportLatest = async (schedule: Schedule) => {
    if (!schedule.last_occurrence_id) {
      setError("This card does not have an event to export yet.");
      return;
    }
    try {
      const response = await api.get(
        `/service-checklists/occurrences/${schedule.last_occurrence_id}/export.xlsx`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${schedule.last_occurrence_number || "checklist-event"}-tasks.xlsx`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(
        apiErrorMessage(cause, "The latest event could not be exported."),
      );
    }
  };
  const shareLatest = async (schedule: Schedule) => {
    if (!schedule.last_occurrence_id) {
      setError("This card does not have an event to share yet.");
      return;
    }
    try {
      const result = (
        await api.post<{ url: string }>(
          `/service-checklists/occurrences/${schedule.last_occurrence_id}/share`,
        )
      ).data;
      await navigator.clipboard.writeText(result.url);
      setMessage("The public checklist URL was copied to the clipboard.");
    } catch (cause) {
      setError(
        apiErrorMessage(
          cause,
          "The public checklist URL could not be created.",
        ),
      );
    }
  };

  const rows = schedules.data ?? [];
  const counts = {
    ALL: rows.length,
    ATTENTION: rows.filter(needsAttention).length,
    DUE: rows.filter(dueThisWeek).length,
    COMPLETED: rows.filter((row) => completedThisWeek(row) && !dueThisWeek(row)).length,
  };
  const visible = rows.filter((row) => {
    if (
      Number.isFinite(requestedClientId) &&
      requestedClientId > 0 &&
      row.client_id !== requestedClientId
    )
      return false;
    if (clientFilter && row.client_name !== clientFilter) return false;
    return filter === "ATTENTION"
      ? needsAttention(row)
      : filter === "DUE"
        ? dueThisWeek(row)
        : filter === "COMPLETED"
          ? completedThisWeek(row) && !dueThisWeek(row)
          : true;
  });
  const clientOverview = Array.from(new Set(rows.map((row) => row.client_name)))
    .map((client) => {
      const assignments = rows.filter((row) => row.client_name === client);
      const completed = assignments.filter(completedThisWeek).length;
      const attention = assignments.filter(needsAttention).length;
      return { client, total: assignments.length, completed, attention };
    })
    .sort(
      (a, b) => b.attention - a.attention || a.client.localeCompare(b.client),
    );
  const statusLanes = useMemo(
    () => [
        ["NEEDS ATTENTION", visible.filter(needsAttention)],
        [
          "DUE THIS WEEK",
          visible.filter((row) => !needsAttention(row) && dueThisWeek(row)),
        ],
        [
          "COMPLETED THIS WEEK",
          visible.filter(
            (row) => !needsAttention(row) && !dueThisWeek(row) && completedThisWeek(row),
          ),
        ],
        [
          "UPCOMING",
          visible.filter(
            (row) =>
              !needsAttention(row) &&
              !dueThisWeek(row) &&
              !completedThisWeek(row),
          ),
        ],
      ] as const,
    [visible],
  );
  const lanes = useMemo(() => {
    if (groupBy === "STATUS") return statusLanes;
    return Array.from(new Set(visible.map((row) => row.assigned_user_name || "Unassigned")))
      .sort()
      .map((engineer) => [engineer.toUpperCase(), visible.filter((row) => (row.assigned_user_name || "Unassigned") === engineer)] as const);
  }, [groupBy, statusLanes, visible]);
  const card = (schedule: Schedule) => {
    const visualStatus = scheduleStatusStyle(schedule);
    return (
      <Paper
        key={schedule.id}
        draggable={!monitor}
        onDragStart={(event) => event.dataTransfer.setData("text/checklist-schedule", String(schedule.id))}
        component="article"
        role="button"
        tabIndex={0}
        aria-label={`Open ${schedule.client_name} ${schedule.template_name}`}
        onClick={() => void openLatest(schedule)}
        onContextMenu={(event) => {
          event.preventDefault();
          setCardMenu({
            schedule,
            mouseX: event.clientX + 2,
            mouseY: event.clientY - 6,
          });
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            void openLatest(schedule);
          }
        }}
        variant="outlined"
        sx={{
          p: 2,
          cursor: "pointer",
          border: `2px solid ${visualStatus.color}`,
          borderInlineStart: `7px solid ${visualStatus.color}`,
          transition: "150ms ease",
          "&:hover, &:focus-visible": {
            boxShadow: 5,
            transform: "translateY(-2px)",
          },
        }}
      >
        <Stack
          direction="column"
          alignItems="stretch"
          gap={1}
        >
          <Box minWidth={0} width="100%">
            <Typography
              fontWeight={900}
              sx={{ overflowWrap: "break-word", wordBreak: "normal" }}
            >
              {schedule.client_name}
            </Typography>
            <Typography
              variant="body2"
              sx={{ overflowWrap: "break-word", wordBreak: "normal" }}
            >
              {schedule.template_name}
            </Typography>
          </Box>
          <Stack
            direction="row"
            alignItems="center"
            alignSelf="stretch"
            justifyContent={monitor ? "space-between" : "flex-end"}
          >
            {monitor && (
              <Checkbox
                size="small"
                disabled={!needsAttention(schedule)}
                checked={selectedCards.includes(schedule.id)}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) =>
                  setSelectedCards((current) =>
                    event.target.checked
                      ? [...new Set([...current, schedule.id])]
                      : current.filter((id) => id !== schedule.id),
                  )
                }
                inputProps={{ "aria-label": `Select ${schedule.client_name}` }}
              />
            )}
            <Chip
              size="small"
              label={visualStatus.label.toUpperCase()}
              sx={{
                bgcolor: visualStatus.color,
                color: "#fff",
                fontWeight: 800,
              }}
            />
          </Stack>
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          display="block"
          mt={1}
        >
          {schedule.assigned_user_name || "Unassigned"} · Last event{" "}
          {schedule.last_occurrence_number || "—"}
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block">
          Last completed:{" "}
          {schedule.last_completed_at
            ? new Date(schedule.last_completed_at).toLocaleString()
            : "Never"}
        </Typography>
        <Typography
          variant="caption"
          color={overdueDays(schedule) ? "error" : "text.secondary"}
          display="block"
        >
          Current due:{" "}
          {new Date(
            schedule.last_due_at ?? schedule.next_generate_at,
          ).toLocaleString()}
          {overdueDays(schedule)
            ? ` · ${overdueDays(schedule)} days overdue`
            : ""}
        </Typography>
        <LinearProgress
          variant="determinate"
          value={
            schedule.last_required_total
              ? (schedule.last_required_complete /
                  schedule.last_required_total) *
                100
              : 0
          }
          sx={{ my: 1 }}
        />
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="caption">
            {schedule.last_required_complete}/{schedule.last_required_total}{" "}
            tasks · {schedule.last_evidence_gaps} evidence gaps
          </Typography>
          {!monitor && (
            <Button
              size="small"
              variant="contained"
              disabled={!schedule.last_occurrence_id}
              onClick={(event) => {
                event.stopPropagation();
                void openLatest(schedule);
              }}
            >
              Open checklist
            </Button>
          )}
        </Stack>
      </Paper>
    );
  };

  return (
    <Stack spacing={2}>
      {error && (
        <Alert severity="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {message && (
        <Alert severity="success" onClose={() => setMessage("")}>
          {message}
        </Alert>
      )}
      {monitor && <Paper
        variant="outlined"
        sx={{ p: 1.25 }}
        aria-label="Checklist status color legend"
      >
        <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
          <Typography variant="body2" fontWeight={850} mr={0.5}>
            Status colors
          </Typography>
          {Object.entries(statusStyles).map(([key, style]) => (
            <Chip
              key={key}
              size="small"
              label={style.label}
              sx={{ bgcolor: style.color, color: "#fff", fontWeight: 750 }}
            />
          ))}
        </Stack>
      </Paper>}
      <Stack direction={{ xs: "column", md: "row" }} gap={1}>
        {(
          [
            ["ALL", "Assigned clients"],
            ["COMPLETED", "Completed this week"],
            ["DUE", "Due this week"],
            ["ATTENTION", "Needs attention"],
          ] as const
        ).map(([key, label]) => (
          <Paper
            key={key}
            role="button"
            tabIndex={0}
            onClick={() => setFilter(key)}
            onKeyDown={(event) =>
              (event.key === "Enter" || event.key === " ") && setFilter(key)
            }
            variant="outlined"
            sx={{
              p: 2,
              flex: 1,
              cursor: "pointer",
              borderColor: filter === key ? "primary.main" : undefined,
              "&:hover, &:focus-visible": { boxShadow: 3 },
            }}
          >
            <Typography variant="h4" fontWeight={900}>
              {counts[key]}
            </Typography>
            <Typography color="text.secondary">{label}</Typography>
          </Paper>
        ))}
      </Stack>
      {monitor && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            mb={1.5}
          >
            <Box>
              <Typography variant="h6" fontWeight={900}>
                Client completion overview
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Completed this week and assignments requiring attention.
              </Typography>
            </Box>
            {clientFilter && (
              <Button onClick={() => setClientFilter(null)}>
                Show all clients
              </Button>
            )}
          </Stack>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" },
              gap: 1,
            }}
          >
            {clientOverview.map((row) => (
              <Paper
                key={row.client}
                role="button"
                tabIndex={0}
                onClick={() => setClientFilter(row.client)}
                onKeyDown={(event) =>
                  (event.key === "Enter" || event.key === " ") &&
                  setClientFilter(row.client)
                }
                sx={{
                  p: 1.25,
                  cursor: "pointer",
                  bgcolor:
                    clientFilter === row.client
                      ? "action.selected"
                      : "action.hover",
                  "&:hover, &:focus-visible": { boxShadow: 3 },
                }}
              >
                <Stack direction="row" justifyContent="space-between" gap={1}>
                  <Typography fontWeight={800}>{row.client}</Typography>
                  <Typography
                    variant="caption"
                    color={row.attention ? "error" : "success.main"}
                  >
                    {row.attention} missing / attention
                  </Typography>
                </Stack>
                <LinearProgress
                  color={row.attention ? "warning" : "success"}
                  variant="determinate"
                  value={row.total ? (row.completed / row.total) * 100 : 0}
                  sx={{ my: 0.75 }}
                />
                <Typography variant="caption">
                  {row.completed}/{row.total} completed this week
                </Typography>
              </Paper>
            ))}
          </Box>
        </Paper>
      )}
      {monitor && selectedCards.length > 0 && (
        <Paper
          variant="outlined"
          sx={{ p: 1.25, position: "sticky", top: 8, zIndex: 2 }}
        >
          <Stack direction="row" alignItems="center" gap={1}>
            <Typography flex={1} fontWeight={800}>
              {selectedCards.length} checklist card(s) selected
            </Typography>
            <Button onClick={() => setSelectedCards([])}>Clear</Button>
            <Button
              variant="contained"
              disabled={reminder.isPending}
              onClick={() => reminder.mutate(selectedCards)}
            >
              Send reminders
            </Button>
          </Stack>
        </Paper>
      )}
      {monitor && <Stack direction={{ xs: "column", sm: "row" }} justifyContent="flex-end" gap={1}>
          <TextField
            select
            size="small"
            label="Group lanes by"
            value={groupBy}
            sx={{ minWidth: 180 }}
            onChange={(event) => {
              setGroupBy(event.target.value as "STATUS" | "ENGINEER");
              setLayout("LANES");
            }}
          >
            <MenuItem value="STATUS">Status</MenuItem>
            <MenuItem value="ENGINEER">Engineer</MenuItem>
          </TextField>
          <Button
            startIcon={<GridView />}
            variant={layout === "GRID" ? "contained" : "outlined"}
            onClick={() => setLayout("GRID")}
          >
            Grid
          </Button>
          <Button
            startIcon={<ViewKanban />}
            variant={layout === "LANES" ? "contained" : "outlined"}
            onClick={() => setLayout("LANES")}
          >
            Lanes
          </Button>
          <Button startIcon={<Save />} onClick={() => {
            window.localStorage.setItem(layoutKey, JSON.stringify({ layout, groupBy }));
            setMessage("Checklist layout saved.");
          }}>Save layout</Button>
          <Button variant="outlined" onClick={() => {
            window.localStorage.setItem(`${layoutKey}-default`, JSON.stringify({ layout, groupBy }));
            window.localStorage.setItem(layoutKey, JSON.stringify({ layout, groupBy }));
            setMessage("This is now your default checklist layout.");
          }}>Set as default</Button>
        </Stack>}
      {schedules.isLoading && <LinearProgress />}
      {!visible.length && !schedules.isLoading && (
        <Alert severity="info">No checklist assignments match this view.</Alert>
      )}
      {layout === "LANES" ? (
        <Box
          sx={{
            display: "grid",
            gridAutoFlow: "column",
            gridAutoColumns: { xs: "minmax(280px,86vw)", sm: "320px" },
            gap: 1.5,
            overflowX: "auto",
            alignItems: "stretch",
            pb: 1,
          }}
        >
          {lanes.map(([label, laneRows]) => (
            <Paper
              key={label}
              variant="outlined"
              onDragOver={(event) => {
                if (!monitor && groupBy === "STATUS" && label === "COMPLETED THIS WEEK") event.preventDefault();
              }}
              onDrop={(event) => {
                if (monitor || groupBy !== "STATUS" || label !== "COMPLETED THIS WEEK") return;
                const scheduleId = Number(event.dataTransfer.getData("text/checklist-schedule"));
                if (scheduleId) addEvent.mutate(scheduleId);
              }}
              sx={{
                p: 1.25,
                minHeight: 420,
                bgcolor: "action.hover",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                mb={1}
                sx={{ position: "sticky", top: 0, zIndex: 1 }}
              >
                <Typography fontWeight={900}>{label}</Typography>
                <Chip size="small" label={laneRows.length} />
              </Stack>
              <Stack spacing={1} flex={1}>{laneRows.map(card)}</Stack>
            </Paper>
          ))}
        </Box>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" aria-label="Service checklist list">
            <TableHead>
              <TableRow>
                {monitor && <TableCell padding="checkbox" />}
                <TableCell>Client</TableCell>
                <TableCell>Checklist</TableCell>
                <TableCell>Engineer</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Last completed</TableCell>
                <TableCell>Next checklist</TableCell>
                <TableCell align="center">Tasks</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((schedule) => {
                const visualStatus = scheduleStatusStyle(schedule);
                return (
                  <TableRow
                    hover
                    key={schedule.id}
                    tabIndex={0}
                    onClick={() => void openLatest(schedule)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        void openLatest(schedule);
                      }
                    }}
                    sx={{
                      cursor: "pointer",
                      "& > td:first-of-type": {
                        borderInlineStart: `4px solid ${visualStatus.color}`,
                      },
                    }}
                  >
                    {monitor && (
                      <TableCell padding="checkbox">
                        <Checkbox
                          size="small"
                          disabled={!needsAttention(schedule)}
                          checked={selectedCards.includes(schedule.id)}
                          onClick={(event) => event.stopPropagation()}
                          onChange={(event) =>
                            setSelectedCards((current) =>
                              event.target.checked
                                ? [...new Set([...current, schedule.id])]
                                : current.filter((id) => id !== schedule.id),
                            )
                          }
                          inputProps={{ "aria-label": `Select ${schedule.client_name}` }}
                        />
                      </TableCell>
                    )}
                    <TableCell sx={{ fontWeight: 850, whiteSpace: "nowrap" }}>
                      {schedule.client_name}
                    </TableCell>
                    <TableCell>{schedule.template_name}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {schedule.assigned_user_name || "Unassigned"}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={visualStatus.label}
                        sx={{ bgcolor: visualStatus.color, color: "#fff", fontWeight: 750 }}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {schedule.last_completed_at
                        ? new Date(schedule.last_completed_at).toLocaleString()
                        : "Never"}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {new Date(schedule.last_due_at ?? schedule.next_generate_at).toLocaleString()}
                    </TableCell>
                    <TableCell align="center" sx={{ whiteSpace: "nowrap" }}>
                      {schedule.last_required_complete}/{schedule.last_required_total}
                    </TableCell>
                    <TableCell align="right">
                      {!monitor ? (
                        <Button
                          size="small"
                          variant="contained"
                          disabled={!schedule.last_occurrence_id}
                          onClick={(event) => {
                            event.stopPropagation();
                            void openLatest(schedule);
                          }}
                        >
                          Open checklist
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          onClick={(event) => {
                            event.stopPropagation();
                            void openLatest(schedule);
                          }}
                        >
                          Open
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Dialog
        open={Boolean(historySchedule)}
        onClose={() => setHistorySchedule(null)}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle>
          {historySchedule?.client_name} · Checklist history
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              gap={1}
              alignItems={{ sm: "center" }}
            >
              <TextField
                size="small"
                type="date"
                label="Date from"
                value={historyFrom}
                onChange={(event) => setHistoryFrom(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                size="small"
                type="date"
                label="Date to"
                value={historyTo}
                onChange={(event) => setHistoryTo(event.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Button
                onClick={() => {
                  setHistoryFrom("");
                  setHistoryTo("");
                }}
              >
                Clear dates
              </Button>
              <Typography variant="body2" color="text.secondary" flex={1}>
                {history.data?.length ?? 0} event(s)
              </Typography>
            </Stack>
            {canTransfer && (
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography fontWeight={850} mb={1}>
                  Transfer client checklist
                </Typography>
                <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
                  <TextField
                    select
                    size="small"
                    label="Assigned engineer"
                    value={transferUserId}
                    onChange={(event) => setTransferUserId(event.target.value)}
                    sx={{ minWidth: 280 }}
                  >
                    {engineers.data?.map((engineer) => (
                      <MenuItem key={engineer.id} value={engineer.id}>
                        {engineer.full_name}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Button
                    variant="outlined"
                    disabled={
                      !transferUserId ||
                      Number(transferUserId) ===
                        historySchedule?.assigned_user_id ||
                      transfer.isPending
                    }
                    onClick={() => transfer.mutate()}
                  >
                    Transfer assignment
                  </Button>
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  The assignment and unfinished events move to the new engineer.
                  Completed event history is preserved.
                </Typography>
              </Paper>
            )}
            {history.isLoading && <LinearProgress />}
            {!history.isLoading && !history.data?.length && (
              <Alert severity="info">
                No checklist events match this date range.
              </Alert>
            )}
            <Stack spacing={1}>
              {history.data?.map((event) => {
                const visualStatus = eventStatusStyle(event);
                return (
                  <Paper
                    key={event.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openEvent(event)}
                    onKeyDown={(keyEvent) =>
                      (keyEvent.key === "Enter" || keyEvent.key === " ") &&
                      openEvent(event)
                    }
                    variant="outlined"
                    sx={{
                      p: 1.5,
                      cursor: "pointer",
                      border: `2px solid ${visualStatus.color}`,
                      borderInlineStart: `7px solid ${visualStatus.color}`,
                      "&:hover, &:focus-visible": { boxShadow: 3 },
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      gap={1}
                      alignItems={{ sm: "center" }}
                    >
                      <Box flex={1}>
                        <Typography fontWeight={850}>
                          {event.occurrence_number}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {new Date(event.due_at).toLocaleString()} ·{" "}
                          {event.assigned_user_name || "Unassigned"}
                        </Typography>
                      </Box>
                      <Chip
                        label={visualStatus.label}
                        sx={{
                          bgcolor: visualStatus.color,
                          color: "#fff",
                          fontWeight: 800,
                        }}
                      />
                      <Typography variant="body2">
                        {event.required_complete}/{event.required_total} tasks
                      </Typography>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistorySchedule(null)}>Close</Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={Boolean(selected)}
        onClose={() => !save.isPending && setSelected(null)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          {selected?.client_name} · {selected?.template_name}
        </DialogTitle>
        <DialogContent>
          {detail.isLoading && <LinearProgress />}
          {detail.isError && <Alert severity="error" action={<Button onClick={() => void detail.refetch()}>Retry</Button>}>The checklist could not be loaded.</Alert>}
          {error && (
            <Alert severity="error" sx={{ mb: 1 }}>
              {error}
            </Alert>
          )}
          {detail.data && (
            <Stack spacing={1.5} mt={1}>
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Chip label={detail.data.occurrence_number} />
                <Chip label={detail.data.status.replaceAll("_", " ")} />
                <Chip
                  label={`Due ${new Date(detail.data.due_at).toLocaleString()}`}
                />
              </Stack>
              {(!monitor && !["COMPLETED", "CANCELLED"].includes(detail.data.status)) ? <>
                <Stepper activeStep={executionStep} alternativeLabel>
                  {executionSteps.map((label) => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}
                </Stepper>
                {executionStep === 0 && <>
                  <Typography variant="h6">Run checklist</Typography>
                  <Typography>{detail.data.assigned_user_name || "Unassigned"} · {draftItems.length} tasks</Typography>
                  <Typography color="text.secondary">Record a result for each task, then review the completion summary. Save progress to keep results and uploaded attachments available on another device.</Typography>
                  {!draftItems.length && <Alert severity="warning">This checklist has no tasks to record.</Alert>}
                </>}
              {executionStep === 1 && draftItems.slice(taskIndex, taskIndex + 1).map((item) => {
                const update = (change: Partial<DraftItem>) =>
                  setDraftItems((current) =>
                    current.map((entry) =>
                      entry.id === item.id ? { ...entry, ...change } : entry,
                    ),
                  );
                return (
                  <Paper key={item.id} variant="outlined" sx={{ p: 1.5 }}>
                    <Stack spacing={1}>
                      <Typography color="text.secondary">Task {taskIndex + 1} of {draftItems.length}</Typography>
                      <Typography fontWeight={850}>{item.title}</Typography>
                      {item.instructions && <Typography sx={{ whiteSpace: "pre-wrap" }}>{item.instructions}</Typography>}
                      {item.evidence_id && item.evidence_reference && !item.evidence_file && (
                        <Typography color="text.secondary">Saved attachment: {item.evidence_reference}</Typography>
                      )}
                      <Stack direction={{ xs: "column", md: "row" }} gap={1}>
                        <TextField
                          select
                          size="small"
                          label="Result"
                          value={item.state}
                          onChange={(event) =>
                            update({ state: event.target.value })
                          }
                          sx={{ minWidth: 180 }}
                        >
                          <MenuItem value="PENDING" disabled>Select action</MenuItem>
                          <MenuItem value="COMPLETE">Complete</MenuItem>
                          <MenuItem value="NEED_ATTENTION">
                            Not completed
                          </MenuItem>
                          <MenuItem value="CLIENT_RESPONSIBILITY">
                            Customer responsibility
                          </MenuItem>
                        </TextField>
                        <TextField
                          size="small"
                          type="date"
                          label="Check date"
                          value={item.check_date}
                          onChange={(event) =>
                            update({ check_date: event.target.value })
                          }
                          slotProps={{ inputLabel: { shrink: true } }}
                        />
                      </Stack>
                      {item.state === "COMPLETE" && (
                        <TextField
                          size="small"
                          fullWidth
                          required
                          label="Verified backup path or URL"
                          value={item.resource_path}
                          onChange={(event) => update({ resource_path: event.target.value })}
                          helperText="Enter the path or URL you checked."
                        />
                      )}
                      {item.state === "COMPLETE" && item.evidence_required && item.evidence_type === "FILE" && (
                        <Button component="label" variant="outlined">
                          {item.evidence_file?.name ?? (item.evidence_id ? "Replace attached evidence" : "Attach evidence")}
                          <input hidden type="file" onChange={(event) => update({ evidence_file: event.target.files?.[0] ?? null })} />
                        </Button>
                      )}
                      {item.state === "CLIENT_RESPONSIBILITY" && (
                        <Stack direction={{ xs: "column", md: "row" }} gap={1}>
                          <Button component="label" variant="outlined">
                            {item.evidence_file?.name ?? (item.evidence_id ? "Replace attached image" : "Attach image")}
                            <input hidden type="file" accept="image/*" onChange={(event) => update({ evidence_file: event.target.files?.[0] ?? null })} />
                          </Button>
                          <TextField
                            size="small"
                            fullWidth
                            required
                            label="Customer responsibility comment"
                            value={item.result_note ?? ""}
                            onChange={(event) => update({ result_note: event.target.value })}
                          />
                        </Stack>
                      )}
                      {item.state === "NEED_ATTENTION" && (
                        <Stack direction={{ xs: "column", md: "row" }} gap={1}>
                          <TextField size="small" fullWidth required label="Reason not completed" value={item.result_note ?? ""} onChange={(event) => update({ result_note: event.target.value })} />
                          <Button component="label" variant="outlined">
                            {item.evidence_file?.name ?? (item.evidence_id ? "Replace attached evidence" : "Attach evidence")}
                            <input hidden type="file" onChange={(event) => update({ evidence_file: event.target.files?.[0] ?? null })} />
                          </Button>
                          <FormControlLabel control={<Checkbox checked={Boolean(item.create_follow_up_ticket)} onChange={(event) => update({ create_follow_up_ticket: event.target.checked })} />} label="Create follow-up ticket" />
                        </Stack>
                      )}
                    </Stack>
                  </Paper>
                );
              })}
              {executionStep === 2 && <>
                <Typography variant="h6">Review results</Typography>
                {draftItems.map((item, index) => (
                  <Stack key={item.id} direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                    <Typography>{item.title} · {resultLabels[item.state]}{item.create_follow_up_ticket && item.state === "NEED_ATTENTION" ? " · Follow-up ticket requested" : ""}</Typography>
                    <Button onClick={() => { setError(""); setTaskIndex(index); setExecutionStep(1); }}>Edit result</Button>
                  </Stack>
                ))}
                <TextField required disabled={save.isPending} label="Service provided" value={serviceProvided} inputProps={{ maxLength: 4000 }} onChange={(event) => setServiceProvided(event.target.value)} />
                <TextField required disabled={save.isPending} multiline minRows={3} label="Client-visible completion summary" value={clientSummary} inputProps={{ maxLength: 4000 }} onChange={(event) => setClientSummary(event.target.value)} helperText="Summarize the completed work and any outstanding actions." />
              </>}
              </> : <>
                {draftItems.map((item) => (
                  <Paper key={item.id} variant="outlined" sx={{ p: 1.5 }}>
                    <Typography fontWeight={750}>{item.title}</Typography>
                    <Typography>{resultLabels[item.state]}</Typography>
                    {item.resource_path && <Typography sx={{ overflowWrap: "anywhere" }}>{item.resource_path}</Typography>}
                    {item.check_date && <Typography color="text.secondary">Check date {item.check_date}</Typography>}
                    {item.result_note && <Typography>{item.result_note}</Typography>}
                    {item.follow_up_ticket && (
                      <Stack direction={{ xs: "column", sm: "row" }} gap={1} alignItems={{ sm: "center" }}>
                        <Button href={`${import.meta.env.BASE_URL}tickets/${item.follow_up_ticket.id}`} target="_blank" rel="noopener">
                          {item.follow_up_ticket.ticket_number}
                        </Button>
                        <Typography>{item.follow_up_ticket.status.replaceAll("_", " ")} · {item.follow_up_ticket.assigned_user_name ?? "Unassigned"}</Typography>
                        {item.follow_up_ticket.due_at && <Typography>Due {new Date(item.follow_up_ticket.due_at).toLocaleString()}</Typography>}
                      </Stack>
                    )}
                  </Paper>
                ))}
                {detail.data.completion_summary && <Typography>{detail.data.completion_summary}</Typography>}
              </>}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            disabled={save.isPending}
            onClick={() => {
              setSelected(null);
              setDraftItems([]);
            }}
          >
            Close
          </Button>
          {!monitor && detail.data && !["COMPLETED", "CANCELLED"].includes(detail.data.status) && (
            <>
              {savedDraft && <Typography variant="caption" role="status">Saved {new Date(savedDraft.saved_at).toLocaleString()}</Typography>}
              <Button disabled={save.isPending || !draftItems.length} onClick={() => { setError(""); save.mutate({ complete: false }); }}>Save progress</Button>
              {executionStep > 0 && <Button disabled={save.isPending} onClick={() => {
                setError("");
                if (executionStep === 2) {
                  setTaskIndex(draftItems.length - 1);
                  setExecutionStep(1);
                } else if (taskIndex > 0) setTaskIndex(taskIndex - 1);
                else setExecutionStep(0);
              }}>Back</Button>}
              <Button variant="contained" disabled={save.isPending || !draftItems.length} onClick={() => {
                setError("");
                if (executionStep === 0) {
                  const firstIncomplete = draftItems.findIndex(taskIssue);
                  setTaskIndex(Math.max(0, firstIncomplete));
                  setExecutionStep(firstIncomplete === -1 ? 2 : 1);
                  return;
                }
                if (executionStep === 1) {
                  const issue = taskIssue(draftItems[taskIndex]);
                  if (issue) { setError(issue); return; }
                  const later = draftItems.findIndex((item, index) => index > taskIndex && taskIssue(item));
                  const nextIncomplete = later === -1 ? draftItems.findIndex(taskIssue) : later;
                  save.mutate({ complete: false }, { onSuccess: () => {
                    if (nextIncomplete >= 0) setTaskIndex(nextIncomplete);
                    else setExecutionStep(2);
                  } });
                  return;
                }
                if (serviceProvided.trim().length < 3 || clientSummary.trim().length < 3) {
                  setError("Enter the service provided and a client-visible completion summary.");
                  return;
                }
                save.mutate({ complete: true });
              }}>{executionStep === 0 ? "Continue" : executionStep === 1 ? "Save result and continue" : "Complete checklist"}</Button>
            </>
          )}
        </DialogActions>
      </Dialog>
      <Menu
        open={Boolean(cardMenu)}
        onClose={() => setCardMenu(null)}
        anchorReference="anchorPosition"
        anchorPosition={
          cardMenu ? { top: cardMenu.mouseY, left: cardMenu.mouseX } : undefined
        }
      >
        <MenuItem
          onClick={() => {
            if (cardMenu) void openLatest(cardMenu.schedule);
            setCardMenu(null);
          }}
        >
          Open latest event
        </MenuItem>
        <MenuItem
          disabled={!cardMenu?.schedule.last_occurrence_id}
          onClick={() => {
            if (cardMenu) void exportLatest(cardMenu.schedule);
            setCardMenu(null);
          }}
        >
          Export latest event tasks
        </MenuItem>
        <MenuItem
          disabled={!cardMenu?.schedule.last_occurrence_id}
          onClick={() => {
            if (cardMenu) void shareLatest(cardMenu.schedule);
            setCardMenu(null);
          }}
        >
          Share latest event URL
        </MenuItem>
        {monitor && (
          <MenuItem
            disabled={!cardMenu || !needsAttention(cardMenu.schedule)}
            onClick={() => {
              if (cardMenu) reminder.mutate([cardMenu.schedule.id]);
              setCardMenu(null);
            }}
          >
            Send reminder
          </MenuItem>
        )}
      </Menu>
    </Stack>
  );
}
