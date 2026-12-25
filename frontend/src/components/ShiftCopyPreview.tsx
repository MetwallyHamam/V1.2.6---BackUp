import {
  Box, Checkbox, Chip, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import { serverDateTimeInput } from "../utils/serverTime";

export type ShiftCopyOverride = {
  source_shift_id: number;
  target_week_start: string;
  excluded?: boolean;
  assigned_user_id?: number | null;
  starts_at?: string;
  ends_at?: string;
};

type ShiftCopyRow = {
  source_shift_id: number;
  target_week_start: string;
  starts_at: string;
  ends_at: string;
  shift_type_name: string;
  source_user_id: number;
  source_user_name: string | null;
  assigned_user_id: number | null;
  assigned_user_name: string | null;
  eligible_engineer_ids: number[];
  status: "READY" | "CONFLICT" | "NO_ELIGIBLE_EMPLOYEE" | "EXCLUDED";
  reason: string;
};

export type ShiftCopyPreviewData = {
  preview_hash: string;
  source_count: number;
  target_week_count: number;
  ready: number;
  conflicts: number;
  unassigned: number;
  engineers: { id: number; name: string }[];
  items: ShiftCopyRow[];
};

export function ShiftCopyPreview({ preview, edits, onEdit, pending }: {
  preview: ShiftCopyPreviewData;
  edits: Record<string, ShiftCopyOverride>;
  onEdit: (key: string, edit: ShiftCopyOverride) => void;
  pending: boolean;
}) {
  const { t } = useTranslation();
  const engineerNames = new Map(preview.engineers.map((engineer) => [engineer.id, engineer.name]));

  return (
    <Stack gap={1} sx={{ mt: 2 }}>
      <Stack direction="row" gap={0.75} flexWrap="wrap">
        <Chip label={t("shiftsPage.sourceShifts", { count: preview.source_count })} />
        <Chip color="success" label={t("shiftsPage.ready", { count: preview.ready })} />
        {preview.conflicts > 0 && <Chip color="warning" label={t("shiftsPage.conflicts", { count: preview.conflicts })} />}
        {preview.unassigned > 0 && <Chip color="error" label={t("shiftsPage.unassignedCount", { count: preview.unassigned })} />}
      </Stack>
      {preview.items.length === 0 ? (
        <Typography color="text.secondary">{t("shiftsPage.copyEmpty")}</Typography>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 400 }}>
          <Table size="small" stickyHeader sx={{ minWidth: 810 }}>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">{t("shiftsPage.copyInclude")}</TableCell>
                <TableCell>{t("shiftsPage.copySourceShift")}</TableCell>
                <TableCell>{t("shiftsPage.copyStart")}</TableCell>
                <TableCell>{t("shiftsPage.copyEnd")}</TableCell>
                <TableCell>{t("shiftsPage.copyEngineer")}</TableCell>
                <TableCell>{t("shiftsPage.copyResult")}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {preview.items.map((row) => {
                const key = `${row.source_shift_id}:${row.target_week_start}`;
                const edit = edits[key];
                const included = !(edit?.excluded ?? row.status === "EXCLUDED");
                const start = edit?.starts_at ?? serverDateTimeInput(row.starts_at);
                const end = edit?.ends_at ?? serverDateTimeInput(row.ends_at);
                const selectedEngineer = edit?.assigned_user_id !== undefined ? edit.assigned_user_id : row.assigned_user_id;
                const update = (changes: Partial<ShiftCopyOverride>) => onEdit(key, {
                  ...edit,
                  ...changes,
                  source_shift_id: row.source_shift_id,
                  target_week_start: row.target_week_start,
                });
                const title = `${row.shift_type_name} · ${row.source_user_name ?? `#${row.source_user_id}`}`;
                return (
                  <TableRow key={key}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={included}
                        disabled={pending}
                        onChange={(_, checked) => update({ excluded: !checked })}
                        slotProps={{ input: { "aria-label": `${t("shiftsPage.copyInclude")} ${title} ${start}` } }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>{row.shift_type_name}</Typography>
                      <Typography variant="caption" color="text.secondary">{row.source_user_name ?? `#${row.source_user_id}`}</Typography>
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small" fullWidth type="datetime-local" value={start}
                        disabled={!included || pending}
                        onChange={(event) => update({ starts_at: event.target.value, ends_at: end })}
                        inputProps={{ "aria-label": `${t("shiftsPage.copyStart")} ${title}` }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small" fullWidth type="datetime-local" value={end}
                        disabled={!included || pending}
                        onChange={(event) => update({ starts_at: start, ends_at: event.target.value })}
                        inputProps={{ "aria-label": `${t("shiftsPage.copyEnd")} ${title}` }}
                      />
                    </TableCell>
                    <TableCell sx={{ minWidth: 150 }}>
                      <TextField
                        select fullWidth size="small" value={selectedEngineer ?? ""}
                        disabled={!included || pending}
                        onChange={(event) => update({ assigned_user_id: event.target.value ? Number(event.target.value) : null })}
                        SelectProps={{ displayEmpty: true, inputProps: { "aria-label": `${t("shiftsPage.copyEngineer")} ${title}` } }}
                      >
                        <MenuItem value="">{t("shiftsPage.copyAutomaticEngineer")}</MenuItem>
                        {selectedEngineer !== null && !row.eligible_engineer_ids.includes(selectedEngineer) && (
                          <MenuItem value={selectedEngineer} disabled>{engineerNames.get(selectedEngineer) ?? row.assigned_user_name ?? `#${selectedEngineer}`}</MenuItem>
                        )}
                        {row.eligible_engineer_ids.map((id) => (
                          <MenuItem key={id} value={id}>{engineerNames.get(id) ?? `#${id}`}</MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ minWidth: 115 }}>
                        <Typography variant="body2" fontWeight={700}>
                          {t(`shiftsPage.copyResultStatuses.${included ? row.status : "EXCLUDED"}`)}
                        </Typography>
                        {included && (row.status === "CONFLICT" || row.status === "NO_ELIGIBLE_EMPLOYEE") && (
                          <Typography variant="caption" color="text.secondary">{row.reason}</Typography>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Stack>
  );
}
