import { useEffect, useState } from "react";
import { InstallDesktop } from "@mui/icons-material";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { appReturnPath, isSupportAssistantAppPath } from "../auth/supportAssistantApp";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let pendingPrompt: InstallPrompt | null = null;
const installListeners = new Set<() => void>();

// Capture the browser prompt early, including before the workspace finishes loading.
window.addEventListener("beforeinstallprompt", (event) => {
  const path = appReturnPath(window.location.pathname);
  if (!path || !isSupportAssistantAppPath(path)) return;
  event.preventDefault();
  pendingPrompt = event as InstallPrompt;
  installListeners.forEach(listener => listener());
});
window.addEventListener("appinstalled", () => {
  pendingPrompt = null;
  installListeners.forEach(listener => listener());
});

export function SupportAssistantInstallButton() {
  const { t } = useTranslation();
  const [installed, setInstalled] = useState(false);
  const [instructions, setInstructions] = useState(false);
  const [prompt, setPrompt] = useState(pendingPrompt);
  useEffect(() => {
    const update = () => setPrompt(pendingPrompt);
    const markInstalled = () => setInstalled(true);
    installListeners.add(update);
    update();
    window.addEventListener("appinstalled", markInstalled);
    return () => {
      installListeners.delete(update);
      window.removeEventListener("appinstalled", markInstalled);
    };
  }, []);

  if (installed || window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone) return null;

  const label = t("supportWorkspace.installApp", { defaultValue: "Install Support Assistant" });
  const install = async () => {
    if (!prompt) {
      setInstructions(true);
      return;
    }
    pendingPrompt = null;
    installListeners.forEach(listener => listener());
    try {
      await prompt.prompt();
      if ((await prompt.userChoice).outcome === "accepted") setInstalled(true);
    } catch {
      setInstructions(true);
    }
  };

  return <>
    <Tooltip title={label}>
      <IconButton aria-label={label} onClick={() => void install()}><InstallDesktop /></IconButton>
    </Tooltip>
    <Dialog open={instructions} onClose={() => setInstructions(false)} maxWidth="xs" fullWidth>
      <DialogTitle>{label}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} alignItems="center">
          <img src={`${import.meta.env.BASE_URL}support-assistant-icon-192.png`} width={80} height={80} alt="MIHUB Support Assistant" style={{ borderRadius: 18 }} />
          <Typography variant="body2">{t("supportWorkspace.installAppInstructions", { defaultValue: "Open Support Assistant in Chrome or Edge, then use the browser menu to install it as an app. On iPhone or iPad, use Safari’s Share menu and choose Add to Home Screen." })}</Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setInstructions(false)}>{t("common.close", { defaultValue: "Close" })}</Button>
        <Button component="a" href={`${import.meta.env.BASE_URL}support-assistant-app`} target="_blank" rel="noopener noreferrer" variant="contained">{t("supportWorkspace.openInBrowser", { defaultValue: "Open in browser" })}</Button>
      </DialogActions>
    </Dialog>
  </>;
}
