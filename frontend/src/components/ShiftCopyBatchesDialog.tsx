import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, TextField, Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api, apiErrorMessage } from "../api/client";

type CopyBatch = {
  id: number;
  date_from: string;
  date_to: string;
  created_at: string;
  shift_count: number;
  completed_count: number;
};

const pageSize = 20;

export function ShiftCopyBatchesDialog({ onClose, onDeleted }: {
  onClose: () => void;
  onDeleted: (count: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const client = useQueryClient();
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<CopyBatch | null>(null);
  const [reason, setReason] = useState("");
  const batches = useQuery({
    queryKey: ["shift-copy-batches", page],
    queryFn: async ({ signal }) => (await api.get<CopyBatch[]>("/shifts/copy-batches", {
      params: { offset: page * pageSize, limit: pageSize + 1 },
      signal,
    })).data,
  });
  const remove = useMutation({
    mutationFn: async (batch: CopyBatch) => (await api.post<{ deleted: number }>(
      `/shifts/copy-batches/${batch.id}/delete`,
      { expected_count: batch.shift_count, reason: reason.trim() },
    )).data,
    onSuccess: async ({ deleted }) => {
      setSelected(null);
      setReason("");
      setPage(0);
      await Promise.all([
        client.invalidateQueries({ queryKey: ["shift-copy-batches"] }),
        client.invalidateQueries({ queryKey: ["shift-calendar"] }),
        client.invalidateQueries({ queryKey: ["shift-coverage-summary"] }),
        client.invalidateQueries({ queryKey: ["shift-coverage-slots"] }),
      ]);
      onDeleted(deleted);
    },
  });

  const showDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString(
    i18n.resolvedLanguage, { dateStyle: "medium", timeZone: "UTC" },
  );
  const range = (batch: CopyBatch) => `${showDate(batch.date_from)} – ${showDate(batch.date_to)}`;
  const reviewBatch = (batch: CopyBatch) => {
    setSelected(batch);
    setReason("");
    remove.reset();
  };
  const refreshBatches = () => {
    setSelected(null);
    remove.reset();
    void batches.refetch();
  };

  return (
    <Dialog open onClose={remove.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t("shiftsPage.copyBatches")}</DialogTitle>
      <DialogContent dividers>
        <Stack gap={1.25}>
          {selected ? (
            <>
              <Alert severity="warning">
                {t("shiftsPage.copyBatchConfirm", { count: selected.shift_count, id: selected.id, range: range(selected) })}
              </Alert>
              <TextField
                fullWidth multiline minRows={2} label={t("shiftsPage.deletionReason")}
                value={reason} inputProps={{ maxLength: 500 }} disabled={remove.isPending}
                onChange={(event) => setReason(event.target.value)}
              />
              {remove.isError && <Alert severity="error">{apiErrorMessage(remove.error, t("shiftsPage.bulkFailed"))}</Alert>}
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary">{t("shiftsPage.copyBatchesHint")}</Typography>
              {batches.isPending && <Typography>{t("common.loading")}</Typography>}
              {batches.isError && <Alert severity="error">{apiErrorMessage(batches.error, t("shiftsPage.bulkFailed"))}</Alert>}
              {batches.isSuccess && batches.data.length === 0 && (
                <Typography color="text.secondary">{t("shiftsPage.copyBatchesEmpty")}</Typography>
              )}
              {batches.data?.slice(0, pageSize).map((batch) => (
                <Paper key={batch.id} variant="outlined" sx={{ p: 1.25 }}>
                  <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} gap={1} justifyContent="space-between">
                    <Stack spacing={0.25}>
                      <Typography fontWeight={700}>{t("shiftsPage.copyBatchLabel", { id: batch.id })} · {range(batch)}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t("shiftsPage.copyBatchCount", { count: batch.shift_count })} · {new Date(batch.created_at).toLocaleString(i18n.resolvedLanguage)}
                      </Typography>
                      {batch.completed_count > 0 && (
                        <Typography variant="caption" color="text.secondary">{t("shiftsPage.copyBatchProtected")}</Typography>
                      )}
                    </Stack>
                    <Button color="error" disabled={batch.completed_count > 0} onClick={() => reviewBatch(batch)}>
                      {t("shiftsPage.copyBatchDelete")}
                    </Button>
                  </Stack>
                </Paper>
              ))}
              {(page > 0 || (batches.data?.length ?? 0) > pageSize) && (
                <Stack direction="row" justifyContent="space-between">
                  <Button disabled={page === 0} onClick={() => setPage(page - 1)}>{t("shiftsPage.copyBatchesPrevious")}</Button>
                  <Button disabled={(batches.data?.length ?? 0) <= pageSize} onClick={() => setPage(page + 1)}>{t("shiftsPage.copyBatchesNext")}</Button>
                </Stack>
              )}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        {selected ? (
          <>
            <Button disabled={remove.isPending} onClick={refreshBatches}>{t("common.actions.back")}</Button>
            <Button
              color="error" variant="contained" disabled={remove.isPending || reason.trim().length < 5}
              onClick={() => remove.mutate(selected)}
            >
              {t("shiftsPage.deleteCount", { count: selected.shift_count })}
            </Button>
          </>
        ) : <Button onClick={onClose}>{t("common.actions.close")}</Button>}
      </DialogActions>
    </Dialog>
  );
}
