import { serverDateInput } from "../utils/serverTime";
import { Add, Brush, DeleteOutline, ExpandMore } from "@mui/icons-material";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { TechnicalText } from "../components/TechnicalText";
import { getLocalizedName } from "../i18n/localizedMasterData";

type Strategy =
  "MANUAL" | "FIXED" | "ROTATION" | "AUTO_BALANCE" | "KEEP_EXISTING";
type ShiftType = { id: number; name: string; name_ar?: string; default_start_time: string; default_end_time: string; default_required_headcount: number };
type Rotation = { id: number; name: string; is_active: boolean };
type Employee = { id: number; full_name: string };
type Slot = {
  slot_key: string;
  starts_at: string;
  shift_type_name: string;
  required_headcount: number;
  assigned_user_names: string[];
  unassigned_positions: number;
  coverage_status: string;
};
type Preview = {
  preview_hash: string;
  required_positions: number;
  assignable_positions: number;
  unassigned_positions: number;
  coverage_percent: number;
  workload_balance_percent: number;
  slots: Slot[];
};
type Request = {
  rows: {
    weekday: number;
    shift_type_id: number;
    start_time: string;
    end_time: string;
    required_headcount: number;
    assignment_strategy: Strategy;
    rotation_id: number | null;
    fixed_user_ids: number[];
    work_location: string;
  }[];
  recurrence: {
    frequency: "SPECIFIC_DATES";
    date_from: string;
    date_to: string;
    specific_dates: string[];
  };
  timezone: string;
};
type PaintAssignment = {
  id: number;
  shiftTypeId: string;
  startTime: string;
  endTime: string;
  headcount: number;
  strategy: Strategy;
  rotationId: string;
  fixedIds: number[];
};
const maxPaintAssignments = Math.floor(200 / 7);
const strategies: Strategy[] = ["MANUAL", "FIXED", "ROTATION", "AUTO_BALANCE", "KEEP_EXISTING"];
const needsEngineers = (strategy: Strategy) => strategy === "FIXED" || strategy === "MANUAL";
const emptyAssignment = (id: number): PaintAssignment => ({
  id, shiftTypeId: "", startTime: "09:00", endTime: "17:00", headcount: 1,
  strategy: "AUTO_BALANCE", rotationId: "", fixedIds: [],
});

const today = () => serverDateInput();

export function ShiftPaintMode({ onApplied, initialDate, defaultExpanded = false }: { onApplied?: () => void; initialDate?: string; defaultExpanded?: boolean }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage?.startsWith("ar") ? "ar" : "en";
  const locale = i18n.resolvedLanguage?.startsWith("ar") ? "ar-EG" : "en-US";
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(new Date(`${value}T12:00:00`));
  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale).format(value);
  const queryClient = useQueryClient();
  const nextAssignmentId = useRef(1);
  const [assignments, setAssignments] = useState<PaintAssignment[]>(() => [emptyAssignment(0)]);
  const [paintDate, setPaintDate] = useState(today());
  const [dates, setDates] = useState<string[]>([]);
  const [snapshot, setSnapshot] = useState<Request | null>(null);
  const [notice, setNotice] = useState("");
  const updateAssignment = (id: number, changes: Partial<PaintAssignment>) =>
    setAssignments((current) => current.map((row) => row.id === id ? { ...row, ...changes } : row));
  const types = useQuery({
      queryKey: ["shift-types", language],
      queryFn: async () =>
        (await api.get<ShiftType[]>("/shift-types")).data.map((type) => ({
          ...type,
          name: getLocalizedName(type, language),
        })),
    }),
    rotations = useQuery({
      queryKey: ["assignment-rotations"],
      queryFn: async () =>
        (await api.get<Rotation[]>("/assignment-rotations")).data,
    }),
    employees = useQuery({
      queryKey: ["shift-template-users"],
      queryFn: async () => (await api.get<Employee[]>("/shift-employees")).data,
    });
  useEffect(() => {
    if (initialDate) {
      setPaintDate(initialDate);
      setDates([initialDate]);
    }
  }, [initialDate]);
  const request = useMemo<Request | null>(() => {
    if (!dates.length || assignments.some((row) => !row.shiftTypeId)) return null;
    const weekdays = [...new Set(dates.map((date) => (new Date(`${date}T12:00:00`).getDay() + 6) % 7))];
    return {
      rows: weekdays.flatMap((weekday) => assignments.map((row) => ({
        weekday,
        shift_type_id: Number(row.shiftTypeId),
        start_time: row.startTime,
        end_time: row.endTime,
        required_headcount: row.headcount,
        assignment_strategy: row.strategy,
        rotation_id: row.strategy === "ROTATION" ? Number(row.rotationId) : null,
        fixed_user_ids: needsEngineers(row.strategy) ? row.fixedIds : [],
        work_location: "OFFICE",
      }))),
      recurrence: {
        frequency: "SPECIFIC_DATES",
        date_from: dates[0],
        date_to: dates[dates.length - 1],
        specific_dates: dates,
      },
      timezone: "Africa/Cairo",
    };
  }, [dates, assignments]);
  const preview = useMutation({
    mutationFn: async (payload: Request) =>
      (await api.post<Preview>("/shifts/generator/preview", payload)).data,
    onSuccess: (_, payload) => setSnapshot(payload),
  });
  const apply = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ batch_id: number; created_shifts: number }>(
          "/shifts/generator/apply",
          { request: snapshot, preview_hash: preview.data?.preview_hash },
        )
      ).data,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["shift-calendar"] });
      setNotice(
        t("shiftPaint.generated", {
          batch: result.batch_id,
          count: result.created_shifts,
        }),
      );
      preview.reset();
      setSnapshot(null);
      setDates([]);
      onApplied?.();
    },
  });
  const changed = Boolean(snapshot && JSON.stringify(snapshot) !== JSON.stringify(request));
  const valid = Boolean(request) && assignments.every((row) =>
    row.startTime && row.endTime && row.startTime !== row.endTime &&
    Number.isInteger(row.headcount) && row.headcount >= 1 && row.headcount <= 100 &&
    (!needsEngineers(row.strategy) || row.fixedIds.length) &&
    (row.strategy !== "ROTATION" || row.rotationId),
  );
  function addDate() {
    if (paintDate && !dates.includes(paintDate)) {
      setDates((current) => [...current, paintDate].sort());
      preview.reset();
    }
  }
  return (
    <Accordion defaultExpanded={defaultExpanded}>
      <AccordionSummary expandIcon={<ExpandMore />}>
        <Stack direction="row" gap={1} alignItems="center">
          <Brush color="primary" />
          <Box>
            <Typography fontWeight={900}>{t("shiftPaint.title")}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t("shiftPaint.help")}
            </Typography>
          </Box>
        </Stack>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={1.5}>
          {assignments.map((row) => {
            const selectedType = types.data?.find((type) => type.id === Number(row.shiftTypeId));
            return (
              <Paper key={row.id} variant="outlined" sx={{ p: 1.5 }}>
                <Stack gap={1.25}>
                  <Stack direction={{ xs: "column", md: "row" }} gap={1}>
                    <TextField
                      select fullWidth label={t("shiftPaint.shiftType")} value={row.shiftTypeId}
                      disabled={apply.isPending}
                      onChange={(event) => {
                        const type = types.data?.find((item) => item.id === Number(event.target.value));
                        if (type) updateAssignment(row.id, {
                          shiftTypeId: String(type.id),
                          startTime: type.default_start_time.slice(0, 5),
                          endTime: type.default_end_time.slice(0, 5),
                          headcount: needsEngineers(row.strategy) && row.fixedIds.length
                            ? row.fixedIds.length : type.default_required_headcount,
                        });
                      }}
                    >
                      {types.data?.map((type) => <MenuItem key={type.id} value={type.id}>{type.name}</MenuItem>)}
                    </TextField>
                    <TextField
                      type="time" label={t("shiftPaint.starts")} value={row.startTime}
                      disabled={apply.isPending}
                      onChange={(event) => updateAssignment(row.id, { startTime: event.target.value })}
                      slotProps={{ inputLabel: { shrink: true }, htmlInput: { dir: "ltr" } }}
                    />
                    <TextField
                      type="time" label={t("shiftPaint.ends")} value={row.endTime}
                      disabled={apply.isPending}
                      onChange={(event) => updateAssignment(row.id, { endTime: event.target.value })}
                      slotProps={{ inputLabel: { shrink: true }, htmlInput: { dir: "ltr" } }}
                    />
                    <TextField
                      type="number" label={t("shiftPaint.required")} value={row.headcount}
                      disabled={apply.isPending}
                      onChange={(event) => updateAssignment(row.id, { headcount: Number(event.target.value) })}
                      inputProps={{ min: 1, max: 100 }} sx={{ minWidth: 92 }}
                    />
                    <TextField
                      select label={t("shiftPaint.assignment")} value={row.strategy} sx={{ minWidth: 175 }}
                      disabled={apply.isPending}
                      onChange={(event) => {
                        const strategy = event.target.value as Strategy;
                        updateAssignment(row.id, {
                          strategy,
                          ...(needsEngineers(strategy) && row.fixedIds.length ? { headcount: row.fixedIds.length } : {}),
                        });
                      }}
                    >
                      {strategies.map((strategy) => (
                        <MenuItem key={strategy} value={strategy}>{t(`shiftPaint.strategies.${strategy}`)}</MenuItem>
                      ))}
                    </TextField>
                    {assignments.length > 1 && (
                      <IconButton
                        aria-label={t("shiftPaint.removeShiftType", { name: selectedType?.name ?? t("shiftPaint.shiftType") })}
                        disabled={apply.isPending}
                        sx={{ alignSelf: { xs: "flex-end", md: "center" } }}
                        onClick={() => setAssignments((current) => current.filter((item) => item.id !== row.id))}
                      >
                        <DeleteOutline />
                      </IconButton>
                    )}
                  </Stack>
                  {row.strategy === "ROTATION" && (
                    <TextField
                      select fullWidth label={t("shiftPaint.rotation")} value={row.rotationId}
                      disabled={apply.isPending}
                      onChange={(event) => updateAssignment(row.id, { rotationId: event.target.value })}
                    >
                      {rotations.data?.filter((rotation) => rotation.is_active).map((rotation) => (
                        <MenuItem key={rotation.id} value={rotation.id}>{rotation.name}</MenuItem>
                      ))}
                    </TextField>
                  )}
                  {needsEngineers(row.strategy) && (
                    <TextField
                      select fullWidth label={t("shiftPaint.engineers")} value={row.fixedIds}
                      disabled={apply.isPending} slotProps={{ select: { multiple: true } }}
                      onChange={(event) => {
                        const value = event.target.value;
                        const fixedIds = typeof value === "string" ? value.split(",").filter(Boolean).map(Number) : value;
                        updateAssignment(row.id, { fixedIds, headcount: Math.max(1, fixedIds.length) });
                      }}
                    >
                      {employees.data?.map((employee) => (
                        <MenuItem key={employee.id} value={employee.id}>{employee.full_name}</MenuItem>
                      ))}
                    </TextField>
                  )}
                </Stack>
              </Paper>
            );
          })}
          <Button
            startIcon={<Add />} sx={{ alignSelf: "flex-start" }}
            disabled={apply.isPending || assignments.length >= maxPaintAssignments}
            onClick={() => {
              const row = emptyAssignment(nextAssignmentId.current++);
              setAssignments((current) => [...current, row]);
            }}
          >
            {t("shiftPaint.addShiftType")}
          </Button>
          <Stack direction={{ xs: "column", sm: "row" }} gap={1}>
            <TextField
              type="date"
              label={t("shiftPaint.calendarDate")}
              value={paintDate} disabled={apply.isPending}
              onChange={(event) => setPaintDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <Button startIcon={<Add />} onClick={addDate} disabled={apply.isPending}>
              {t("shiftPaint.paintDate")}
            </Button>
          </Stack>
          <Stack direction="row" gap={0.75} flexWrap="wrap">
            {dates.map((date) => (
              <Chip
                key={date}
                label={formatDate(date)}
                disabled={apply.isPending}
                onDelete={() => {
                  setDates((current) =>
                    current.filter((value) => value !== date),
                  );
                  preview.reset();
                }}
              />
            ))}
            {!dates.length && (
              <Alert severity="info" sx={{ width: "100%" }}>
                {t("shiftPaint.emptyDates")}
              </Alert>
            )}
          </Stack>
          <Button
            variant="outlined"
            disabled={!valid || preview.isPending || apply.isPending}
            onClick={() => request && preview.mutate(request)}
          >
            {t("shiftPaint.preview")}
          </Button>
          {preview.data && (
            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Stack direction="row" gap={0.75} flexWrap="wrap">
                <Chip
                  label={t("shiftPaint.coverage", {
                    value: formatNumber(preview.data.coverage_percent),
                  })}
                  color={
                    preview.data.unassigned_positions ? "warning" : "success"
                  }
                />
                <Chip
                  label={t("shiftPaint.assigned", {
                    assigned: formatNumber(preview.data.assignable_positions),
                    required: formatNumber(preview.data.required_positions),
                  })}
                />
                <Chip
                  label={t("shiftPaint.balance", {
                    value: formatNumber(preview.data.workload_balance_percent),
                  })}
                />
              </Stack>
              {preview.data.slots.map((slot) => (
                <Typography key={slot.slot_key} variant="body2" mt={0.75}>
                  <TechnicalText component="b">
                    {formatDateTime(slot.starts_at)}
                  </TechnicalText>{" "}
                  · {slot.shift_type_name}{" "}
                  ·{" "}
                  {slot.assigned_user_names.join("، ") ||
                    t("shiftPaint.unassigned")}{" "}
                  ·{" "}
                  {t(`shiftPaint.coverageStatuses.${slot.coverage_status}`, {
                    defaultValue: slot.coverage_status.replaceAll("_", " "),
                  })}
                </Typography>
              ))}
              {changed && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  {t("shiftPaint.changed")}
                </Alert>
              )}
              <Button
                variant="contained"
                color="success"
                sx={{ mt: 1 }}
                disabled={!valid || changed || preview.isPending || apply.isPending}
                onClick={() => apply.mutate()}
              >
                {t("shiftPaint.generate")}
              </Button>
            </Paper>
          )}
          {(preview.isError || apply.isError) && (
            <Alert severity="error">{t("shiftPaint.error")}</Alert>
          )}
        </Stack>
        <Snackbar
          open={Boolean(notice)}
          autoHideDuration={5000}
          onClose={() => setNotice("")}
          message={notice}
        />
      </AccordionDetails>
    </Accordion>
  );
}
