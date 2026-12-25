import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, apiErrorMessage } from "../api/client";

type AssignedAction = { id: number; number: string; reason: string };

export function MajorIncidentAssignedActions({ userId }: { userId: number }) {
  const [selected, setSelected] = useState<AssignedAction | null>(null);
  const cache = useQueryClient();
  const key = ["major-incident-assigned-actions", userId];
  const actions = useQuery({
    queryKey: key,
    queryFn: async () => (await api.get<AssignedAction[]>("/major-incidents/my-escalations")).data,
    refetchInterval: 60_000,
  });
  const submit = useMutation({
    mutationFn: ({ id, result }: { id: number; result: string }) =>
      api.post(`/major-incidents/${id}/escalation-result`, { result }),
    onSuccess: () => {
      setSelected(null);
      void cache.invalidateQueries({ queryKey: key });
    },
  });
  if (!actions.data?.length && !selected) return null;
  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Typography fontWeight={700}>Major Incident actions assigned to you</Typography>
      {(actions.data ?? []).map((action) => (
        <Stack key={action.id} direction="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Typography variant="body2">{action.number} · {action.reason}</Typography>
          <Button size="small" onClick={() => { submit.reset(); setSelected(action); }}>Return result</Button>
        </Stack>
      ))}
      {selected && <Dialog open fullWidth maxWidth="sm" onClose={() => !submit.isPending && setSelected(null)}>
        <form onSubmit={(event) => {
          event.preventDefault();
          const result = String(new FormData(event.currentTarget).get("result")).trim();
          if (result.length >= 5 && !submit.isPending) submit.mutate({ id: selected.id, result });
        }}>
          <DialogTitle>Return escalation result · {selected.number}</DialogTitle>
          <DialogContent>
            <Typography sx={{ mb: 2 }}>{selected.reason}</Typography>
            {submit.isError && <Alert severity="error">{apiErrorMessage(submit.error)}</Alert>}
            <TextField name="result" label="Findings" required fullWidth multiline minRows={3}
              slotProps={{ htmlInput: { minLength: 5, maxLength: 10000 } }} />
          </DialogContent>
          <DialogActions>
            <Button disabled={submit.isPending} onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={submit.isPending}>Return result</Button>
          </DialogActions>
        </form>
      </Dialog>}
    </Paper>
  );
}
