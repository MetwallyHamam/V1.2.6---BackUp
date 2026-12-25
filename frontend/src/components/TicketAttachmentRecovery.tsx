import { Alert, Box, Button, Stack } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";

type PendingAttachment = { file: File; operationKey: string };

export type TicketAttachmentRecoveryState = {
  ticketId: number;
  ticketNumber: string;
  pending: PendingAttachment[];
};

export async function uploadTicketAttachments(ticketId: number, attachments: PendingAttachment[]) {
  const failed: PendingAttachment[] = [];
  for (const attachment of attachments) {
    const body = new FormData();
    body.append("file", attachment.file);
    body.append("operation_key", attachment.operationKey);
    try {
      await api.post(`/tickets/${ticketId}/attachments`, body);
    } catch {
      failed.push(attachment);
    }
  }
  return failed;
}

export function TicketAttachmentRecovery({
  result,
  onOpen,
  onClose,
}: {
  result: TicketAttachmentRecoveryState;
  onOpen?: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [pending, setPending] = useState(result.pending);
  const [retrying, setRetrying] = useState(false);

  async function retry() {
    if (retrying) return;
    setRetrying(true);
    try {
      setPending(await uploadTicketAttachments(result.ticketId, pending));
    } finally {
      setRetrying(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ p: 2 }}>
      <Alert severity={pending.length ? "warning" : "success"}>
        {t(pending.length ? "createTicket.attachmentsNeedRetry" : "createTicket.attachmentsRecovered", {
          ticketNumber: result.ticketNumber,
        })}
      </Alert>
      {pending.length > 0 && (
        <Box component="ul" sx={{ my: 0 }}>
          {pending.map(({ file, operationKey }) => <li key={operationKey}>{file.name}</li>)}
        </Box>
      )}
      <Stack direction="row" gap={1} flexWrap="wrap">
        {pending.length > 0 && (
          <Button variant="contained" disabled={retrying} onClick={() => void retry()}>
            {t("createTicket.retryFailedAttachments")}
          </Button>
        )}
        {onOpen && <Button disabled={retrying} onClick={onOpen}>{t("createTicket.openCreatedTicket")}</Button>}
        <Button disabled={retrying} onClick={onClose}>{t("common.close")}</Button>
      </Stack>
    </Stack>
  );
}
