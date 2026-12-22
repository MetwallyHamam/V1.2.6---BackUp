import { useState, type FormEvent } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, apiErrorMessage } from "../api/client";
import { getAllOptionPages } from "../api/optionPages";

type Engineer = { id: number; full_name: string; username: string };

type Props = {
  parent: { id: number; ticket_number: string; version: number; assigned_user_name?: string | null };
  currentUserId: number;
  onClose: () => void;
  onCreated: () => void;
};

export function AddChildTicketDialog({ parent, currentUserId, onClose, onCreated }: Props) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [engineer, setEngineer] = useState<Engineer | null>(null);
  const [reason, setReason] = useState(() => {
    const assignee = parent.assigned_user_name?.trim();
    const ticketNumber = parent.ticket_number;
    return assignee
      ? t("ticketsList.childTicketReasonWithAssignee", { ticketNumber, assignee })
      : t("ticketsList.childTicketReason", { ticketNumber });
  });
  const recipients = useQuery({
    queryKey: ["ticket-child-escalation-recipients", parent.id],
    queryFn: ({ signal }) =>
      getAllOptionPages<Engineer>(`/tickets/${parent.id}/escalation-recipients`, signal, { create_child: true }),
  });
  const createChild = useMutation({
    mutationFn: (recipient: Engineer) => api.post(`/tickets/${parent.id}/escalation`, {
      create_child: true,
      escalation_assignee_user_id: recipient.id,
      escalation_level: "SENIOR_ENGINEER",
      reason: reason.trim(),
      version: parent.version,
    }),
    onSuccess: () => {
      onCreated();
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tickets"] }),
        queryClient.invalidateQueries({ queryKey: ["ticket", String(parent.id)] }),
        queryClient.invalidateQueries({ queryKey: ["ticket-timeline", String(parent.id)] }),
        queryClient.invalidateQueries({ queryKey: ["ticket-department-requests", String(parent.id)] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    },
  });

  const close = () => {
    if (!createChild.isPending) onClose();
  };
  const canSubmit = Boolean(engineer) && reason.trim().length >= 5 && recipients.isSuccess && !createChild.isPending;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSubmit && engineer) createChild.mutate(engineer);
  }

  return (
    <Dialog open onClose={close} fullWidth maxWidth="sm" aria-labelledby="add-child-ticket-title">
      <Box component="form" onSubmit={submit}>
        <DialogTitle id="add-child-ticket-title">
          {t("ticketsList.addChildTicket")} · {parent.ticket_number}
        </DialogTitle>
        <DialogContent>
          {recipients.isError && <Alert severity="error">{apiErrorMessage(recipients.error)}</Alert>}
          {createChild.isError && <Alert severity="error">{apiErrorMessage(createChild.error)}</Alert>}
          <Autocomplete
            options={(recipients.data ?? []).filter((item) => item.id !== currentUserId)}
            value={engineer}
            onChange={(_, item) => setEngineer(item)}
            getOptionLabel={(item) => `${item.full_name} (${item.username})`}
            getOptionKey={(item) => item.id}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            loading={recipients.isPending}
            disabled={createChild.isPending}
            renderInput={(params) => (
              <TextField {...params} required margin="normal" label={t("ticketDetail.escalateTo")} />
            )}
          />
          <TextField
            required
            fullWidth
            multiline
            minRows={2}
            margin="normal"
            label={t("ticketDetail.escalationReason")}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            slotProps={{ htmlInput: { minLength: 5, maxLength: 1000 } }}
            disabled={createChild.isPending}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={close} disabled={createChild.isPending}>{t("common.actions.cancel")}</Button>
          <Button type="submit" variant="contained" disabled={!canSubmit}>
            {t(createChild.isPending ? "ticketDetail.saving" : "ticketsList.addChildTicket")}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
