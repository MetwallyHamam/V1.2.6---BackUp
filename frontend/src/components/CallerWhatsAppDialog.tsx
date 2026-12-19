import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { copyText } from "../utils/clipboard";

export function CallerWhatsAppDialog({ username, onClose }: { username: string; onClose: () => void }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{t("callerWhatsapp.username")}</DialogTitle>
      <DialogContent>
        <Stack gap={2} sx={{ pt: 1 }}>
          <Typography>{t("callerWhatsapp.searchInstructions")}</Typography>
          <TextField
            label={t("callerWhatsapp.username")}
            value={`@${username}`}
            slotProps={{ input: { readOnly: true }, htmlInput: { dir: "ltr" } }}
            onFocus={(event) => event.target.select()}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t("common.actions.close")}</Button>
        <Button onClick={async () => setCopied(await copyText(`@${username}`))}>
          {t(copied ? "callerWhatsapp.copied" : "callerWhatsapp.copy")}
        </Button>
        <Button component="a" href="https://web.whatsapp.com/" target="_blank" rel="noopener noreferrer">
          {t("ticketDetail.openWhatsApp")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
