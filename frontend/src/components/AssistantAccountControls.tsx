import { Language, PersonOutline } from "@mui/icons-material";
import { Alert, Avatar, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Menu, MenuItem, Stack, TextField, Tooltip } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { apiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { supportAssistantAppPath } from "../auth/supportAssistantApp";
import { supportedLanguages, type SupportedLanguage } from "../i18n/config";

const themes = [
  { value: "SYSTEM", label: "profile.themeSystem" },
  { value: "LIGHT", label: "profile.themeLight" },
  { value: "DARK", label: "profile.themeDark" },
] as const;

export function AssistantAccountControls() {
  const { user, logout, updateLanguage, updateProfileAppearance } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [languageAnchor, setLanguageAnchor] = useState<HTMLElement | null>(null);
  const [profileAnchor, setProfileAnchor] = useState<HTMLElement | null>(null);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [picture, setPicture] = useState("");
  const [themeMode, setThemeMode] = useState<"SYSTEM" | "LIGHT" | "DARK">("SYSTEM");
  const changeLanguage = useMutation({
    mutationFn: async (language: SupportedLanguage) => {
      const previous = i18n.resolvedLanguage ?? "en";
      await i18n.changeLanguage(language);
      try {
        await updateLanguage(language);
      } catch (error) {
        await i18n.changeLanguage(previous);
        throw error;
      }
    },
    onSuccess: () => setLanguageAnchor(null),
  });
  const savePreferences = useMutation({
    mutationFn: async () => {
      if (!user) return;
      await updateProfileAppearance({
        theme_mode: themeMode,
        profile_picture_url: picture.trim() || null,
      });
    },
    onSuccess: () => setPreferencesOpen(false),
  });
  if (!user) return null;

  return (
    <>
      <Tooltip title={t("common.language")}>
        <IconButton aria-label={t("common.language")} onClick={(event) => setLanguageAnchor(event.currentTarget)}>
          <Language />
        </IconButton>
      </Tooltip>
      <Menu anchorEl={languageAnchor} open={Boolean(languageAnchor)} onClose={() => setLanguageAnchor(null)}>
        {supportedLanguages.map(({ code, nativeLabel }) => (
          <MenuItem key={code} selected={i18n.resolvedLanguage === code} disabled={changeLanguage.isPending} onClick={() => changeLanguage.mutate(code)}>
            {nativeLabel}
          </MenuItem>
        ))}
        {changeLanguage.isError && <Alert severity="error">{apiErrorMessage(changeLanguage.error)}</Alert>}
      </Menu>
      <Tooltip title={t("profile.menuLabel")}>
        <IconButton aria-label={t("profile.menuLabel")} onClick={(event) => setProfileAnchor(event.currentTarget)}>
          <Avatar src={user.profile_picture_url || undefined} sx={{ width: 26, height: 26 }}><PersonOutline fontSize="small" /></Avatar>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={profileAnchor} open={Boolean(profileAnchor)} onClose={() => setProfileAnchor(null)}>
        <MenuItem disabled>{user.full_name}</MenuItem>
        <MenuItem onClick={() => {
          setProfileAnchor(null);
          setPicture(user.profile_picture_url ?? "");
          setThemeMode(user.theme_mode ?? "SYSTEM");
          savePreferences.reset();
          setPreferencesOpen(true);
        }}>
          {t("profile.preferences")}
        </MenuItem>
        <MenuItem onClick={() => {
          logout();
          navigate(`${supportAssistantAppPath}/login`, { replace: true });
        }}>
          {t("navigation.logout")}
        </MenuItem>
      </Menu>
      <Dialog open={preferencesOpen} onClose={() => setPreferencesOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{t("profile.preferences")}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {savePreferences.isError && <Alert severity="error">{apiErrorMessage(savePreferences.error)}</Alert>}
            <TextField label={t("profile.photoUrl")} value={picture} onChange={(event) => setPicture(event.target.value)} />
            <TextField select label={t("profile.appearance")} value={themeMode} onChange={(event) => setThemeMode(event.target.value as typeof themeMode)}>
              {themes.map(({ value, label }) => <MenuItem key={value} value={value}>{t(label)}</MenuItem>)}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreferencesOpen(false)}>{t("common.cancel")}</Button>
          <Button variant="contained" disabled={savePreferences.isPending} onClick={() => savePreferences.mutate()}>{t("common.save")}</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
