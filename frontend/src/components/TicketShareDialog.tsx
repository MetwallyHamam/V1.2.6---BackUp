import { ContentCopy, MailOutline } from "@mui/icons-material";
import {
  Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, Radio, RadioGroup, Stack, TextField,
} from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { api, apiErrorMessage } from "../api/client";
import { copyText } from "../utils/clipboard";
import { randomUuid } from "../utils/randomUuid";

type ShareTicket = { id: number; ticket_number: string; assigned_user_id?: number | null; assigned_user_name?: string | null };

export function TicketShareDialog({ ticket, onClose }: { ticket: ShareTicket; onClose: () => void }) {
  const [recipient, setRecipient] = useState(ticket.assigned_user_id ? "assigned" : "other");
  const [email, setEmail] = useState("");
  const [copyStatus, setCopyStatus] = useState<"copied" | "manual" | null>(null);
  const request = useRef<{ recipient: string | null; id: string } | null>(null);
  const url = new URL(`tickets/${ticket.id}`, new URL(import.meta.env.BASE_URL, window.location.origin)).href;
  const send = useMutation({
    mutationFn: async (recipientEmail: string | null) => {
      if (request.current?.recipient !== recipientEmail) {
        request.current = { recipient: recipientEmail, id: randomUuid() };
      }
      return api.post(`/tickets/${ticket.id}/share-email`, {
        request_id: request.current.id,
        recipient_email: recipientEmail,
      });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (send.isPending || send.isSuccess) return;
    send.mutate(recipient === "assigned" ? null : email.trim());
  }

  return (
    <Dialog open onClose={send.isPending ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit}>
        <DialogTitle>Share {ticket.ticket_number}</DialogTitle>
        <DialogContent dividers>
          <Stack gap={2}>
            <TextField label="Ticket URL" value={url} fullWidth
              onFocus={(event) => event.target.select()}
              slotProps={{ input: { readOnly: true } }}
              helperText="Recipients sign in to MIHUB and need access to the ticket." />
            <Button type="button" startIcon={<ContentCopy />} variant="outlined" sx={{ alignSelf: "flex-start" }}
              onClick={async () => setCopyStatus(await copyText(url) ? "copied" : "manual")}>
              Copy ticket URL
            </Button>
            {copyStatus && <Alert severity={copyStatus === "copied" ? "success" : "info"}>
              {copyStatus === "copied" ? "Ticket URL copied." : "Select and copy the ticket URL above."}
            </Alert>}
            <RadioGroup aria-label="Email recipient" value={recipient} onChange={(_, value) => {
              setRecipient(value);
              send.reset();
            }}>
              {ticket.assigned_user_id && <FormControlLabel value="assigned" control={<Radio />}
                disabled={send.isPending} label={ticket.assigned_user_name ? `Assigned engineer · ${ticket.assigned_user_name}` : "Assigned engineer"} />}
              <FormControlLabel value="other" control={<Radio />} disabled={send.isPending} label="Another employee" />
            </RadioGroup>
            {recipient === "other" && <TextField type="email" label="Employee email" required value={email}
              autoComplete="email" disabled={send.isPending}
              onChange={(event) => { setEmail(event.target.value); send.reset(); }}
              slotProps={{ htmlInput: { maxLength: 254 } }} />}
            {send.isError && <Alert severity="error">{apiErrorMessage(send.error, "Could not queue the ticket email.")}</Alert>}
            {send.isSuccess && <Alert severity="success">Ticket email queued.</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={send.isPending}>Close</Button>
          <Button type="submit" variant="contained" startIcon={<MailOutline />}
            disabled={send.isPending || send.isSuccess || (recipient === "other" && !email.trim())}>
            Send email
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
