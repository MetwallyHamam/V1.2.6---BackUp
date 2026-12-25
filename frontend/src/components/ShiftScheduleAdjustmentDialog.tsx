import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { api, apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { serverDateInput, serverDateTimeInput } from "../utils/serverTime";

type Shift = {
  id: number;
  user_id: number;
  employee_name: string;
  shift_name: string;
  shift_type_id: number;
  shift_type_code: string;
  starts_at: string;
  ends_at: string;
  updated_at: string;
  status: string;
};
type ShiftType = { id: number; name: string; code: string; is_active: boolean };
type Action = "LEAVE" | "SWAP" | "MOVE";

export const isAdjustableShiftStatus = (status: string) => ["DRAFT", "PUBLISHED", "APPROVED"].includes(status);
const adjustable = (shift: Shift) => isAdjustableShiftStatus(shift.status);
const nextDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

export function ShiftScheduleAdjustmentDialog({ initialShiftId, initialDate, onClose }: {
  initialShiftId?: number;
  initialDate?: string;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const cache = useQueryClient();
  const { hasPermission } = useAuth();
  const canAssign = hasPermission("shift.assign_employee") || hasPermission("shift.manage");
  const [date, setDate] = useState(initialDate ?? serverDateInput());
  const [targetDate, setTargetDate] = useState(initialDate ?? serverDateInput());
  const [shiftId, setShiftId] = useState(initialShiftId ?? 0);
  const [otherId, setOtherId] = useState(0);
  const [action, setAction] = useState<Action>("LEAVE");
  const [start, setStart] = useState<string>();
  const [end, setEnd] = useState<string>();
  const [typeId, setTypeId] = useState<number>();
  const [recipientId, setRecipientId] = useState<number>();
  const [reason, setReason] = useState("");
  const loadDay = async (day: string, signal: AbortSignal) =>
    (await api.get<Shift[]>("/shift-calendar", { signal, params: {
      ends_after: `${day}T00:00:00`, starts_before: `${nextDate(day)}T00:00:00`,
    } })).data;
  const sources = useQuery({
    queryKey: ["shift-calendar", "schedule-adjustment", date],
    queryFn: ({ signal }) => loadDay(date, signal),
    enabled: Boolean(date),
  });
  const targets = useQuery({
    queryKey: ["shift-calendar", "schedule-adjustment", targetDate],
    queryFn: ({ signal }) => loadDay(targetDate, signal),
    enabled: action === "SWAP" && Boolean(targetDate),
  });
  const types = useQuery({
    queryKey: ["shift-adjustment-types"],
    queryFn: async ({ signal }) => (await api.get<ShiftType[]>("/shift-types", { signal })).data,
    enabled: action === "MOVE",
  });
  const employees = useQuery({
    queryKey: ["shift-adjustment-employees"],
    queryFn: async ({ signal }) => (await api.get<{ id: number; full_name: string }[]>("/shift-employees", { signal })).data,
    enabled: action === "MOVE" && canAssign,
  });
  const source = sources.data?.find((item) => item.id === shiftId && adjustable(item));
  const other = targets.data?.find((item) => item.id === otherId && adjustable(item) && item.shift_type_code !== "LEAVE");
  const startValue = start ?? (source ? serverDateTimeInput(source.starts_at) : "");
  const endValue = end ?? (source ? serverDateTimeInput(source.ends_at) : "");
  const typeValue = typeId ?? (source?.shift_type_code === "LEAVE" ? undefined : source?.shift_type_id);
  const adjustment = useMutation({
    mutationFn: async () => {
      if (!source) throw new Error(t("shiftAdjustment.chooseShift"));
      await api.post(`/shifts/${source.id}/schedule-adjustment`, {
        action,
        expected_updated_at: source.updated_at,
        reason: reason.trim(),
        ...(action === "SWAP" && other ? { other_shift_id: other.id, other_updated_at: other.updated_at } : {}),
        ...(action === "MOVE" ? { target_user_id: recipientId, shift_type_id: typeValue, starts_at: startValue, ends_at: endValue } : {}),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["shift-calendar"] }),
        cache.invalidateQueries({ queryKey: ["home-planner-shifts"] }),
        cache.invalidateQueries({ queryKey: ["shift-coverage-summary"] }),
        cache.invalidateQueries({ queryKey: ["shift-coverage-slots"] }),
        cache.invalidateQueries({ queryKey: ["operational-home"] }),
      ]);
    },
  });
  const clearSelection = () => {
    setShiftId(0);
    setOtherId(0);
    setStart(undefined);
    setEnd(undefined);
    setTypeId(undefined);
    setRecipientId(undefined);
    adjustment.reset();
  };
  const describe = (shift: Shift) => `${shift.employee_name} · ${shift.shift_name} · ${new Date(shift.starts_at).toLocaleString(i18n.resolvedLanguage)}`;
  const valid = Boolean(source && reason.trim().length >= 5 && (
    action === "LEAVE" ? source.shift_type_code !== "LEAVE" :
      action === "SWAP" ? source.shift_type_code !== "LEAVE" && other :
        typeValue && startValue && endValue && endValue > startValue
  ));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (valid && !adjustment.isPending) adjustment.mutate();
  };

  return (
    <Dialog open onClose={adjustment.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>{t("shiftAdjustment.title")}</DialogTitle>
        <DialogContent dividers>
          {adjustment.isSuccess ? (
            <Alert severity="success">{t("shiftAdjustment.saved")}</Alert>
          ) : (
            <Stack gap={1.5} component="fieldset" disabled={adjustment.isPending} sx={{ m: 0, p: 0, border: 0, minWidth: 0 }}>
              <TextField
                required type="date" label={t("shiftAdjustment.date")} value={date}
                slotProps={{ inputLabel: { shrink: true } }}
                onChange={(event) => { setDate(event.target.value); setTargetDate(event.target.value); clearSelection(); }}
              />
              <TextField
                select required label={t("shiftAdjustment.chooseShift")} value={source?.id ?? ""}
                onChange={(event) => { clearSelection(); setShiftId(Number(event.target.value)); }}
                helperText={sources.isSuccess && !sources.data.some(adjustable) ? t("shiftAdjustment.empty") : undefined}
              >
                {sources.data?.filter(adjustable).map((item) => <MenuItem key={item.id} value={item.id}>{describe(item)}</MenuItem>)}
              </TextField>
              <TextField
                select label={t("shiftAdjustment.action")} value={action}
                onChange={(event) => { setAction(event.target.value as Action); adjustment.reset(); }}
              >
                <MenuItem value="LEAVE">{t("shiftAdjustment.leave")}</MenuItem>
                <MenuItem value="SWAP">{t("shiftAdjustment.swap")}</MenuItem>
                <MenuItem value="MOVE">{t("shiftAdjustment.move")}</MenuItem>
              </TextField>
              {action === "SWAP" && (
                <>
                  <TextField
                    required type="date" value={targetDate} label={t("shiftAdjustment.targetDate")}
                    slotProps={{ inputLabel: { shrink: true } }}
                    onChange={(event) => { setTargetDate(event.target.value); setOtherId(0); }}
                  />
                  <TextField
                    select required value={other?.id ?? ""} label={t("shiftAdjustment.targetShift")}
                    onChange={(event) => setOtherId(Number(event.target.value))}
                  >
                    {targets.data?.filter((item) => item.id !== source?.id && item.user_id !== source?.user_id &&
                      adjustable(item) && item.shift_type_code !== "LEAVE"
                    ).map((item) => <MenuItem key={item.id} value={item.id}>{describe(item)}</MenuItem>)}
                  </TextField>
                </>
              )}
              {action === "MOVE" && (
                <>
                  <TextField
                    select required label={t("shiftAdjustment.shiftType")}
                    value={types.data?.some((item) => item.id === typeValue) ? typeValue : ""}
                    onChange={(event) => setTypeId(Number(event.target.value))}
                  >
                    {types.data?.filter((item) => item.is_active && item.code !== "LEAVE").map((item) => (
                      <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>
                    ))}
                  </TextField>
                  {canAssign && (
                    <TextField select label={t("shiftAdjustment.receivingEngineer")} value={recipientId ?? ""}
                      onChange={(event) => setRecipientId(event.target.value ? Number(event.target.value) : undefined)}>
                      <MenuItem value="">{t("shiftAdjustment.keepEngineer")}</MenuItem>
                      {employees.data?.filter((employee) => employee.id !== source?.user_id).map((employee) => (
                        <MenuItem key={employee.id} value={employee.id}>{employee.full_name}</MenuItem>
                      ))}
                    </TextField>
                  )}
                  <TextField required type="datetime-local" label={t("shiftAdjustment.starts")} value={startValue}
                    onChange={(event) => setStart(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                  <TextField required type="datetime-local" label={t("shiftAdjustment.ends")} value={endValue}
                    onChange={(event) => setEnd(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                </>
              )}
              <TextField required multiline minRows={2} label={t("shiftAdjustment.reason")} value={reason}
                inputProps={{ maxLength: 500 }} onChange={(event) => setReason(event.target.value)} />
              <Alert severity="info">{t(`shiftAdjustment.hint.${action}`)}</Alert>
              {(sources.isError || targets.isError || types.isError || employees.isError || adjustment.isError) && (
                <Alert severity="error">{apiErrorMessage(adjustment.error ?? sources.error ?? targets.error ?? types.error ?? employees.error, t("shiftAdjustment.failed"))}</Alert>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button disabled={adjustment.isPending} onClick={onClose}>{t("common.actions.close")}</Button>
          {!adjustment.isSuccess && <Button type="submit" variant="contained" disabled={!valid || adjustment.isPending}>{t("shiftAdjustment.apply")}</Button>}
        </DialogActions>
      </form>
    </Dialog>
  );
}
