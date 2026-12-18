import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowForwardRounded,
  LockOutlined,
  PersonOutlineRounded,
} from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  InputAdornment,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import {
  implementationEntryPath, implementationLoginPath, implementationPasswordPath, implementationWorkspacePermission,
  isImplementationEntryRoute, preferredWorkspace,
} from "../auth/projectWorkspaceAccess";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../auth/AuthContext";
import { appReturnPath, assistantLoginContext, configuredCallCenterLanding, isSupportAssistantAppPath, supportAssistantAppPath } from "../auth/supportAssistantApp";
import { consumeReturnPath, consumeSessionEndReason } from "../api/client";

type Form = { login: string; password: string };

type LoginNavigationState = {
  manualLogout?: boolean;
  from?: { pathname?: string; search?: string; hash?: string; state?: unknown };
};

const loginBackground = import.meta.env.BASE_URL + "mihub-login-background.webp";
const artworkLayout = "@media (min-width: 1000px) and (min-height: 720px)";

export function loginDestination(
  user: { require_password_change: boolean; default_page: string; user_type?: "EMPLOYEE" | "CLIENT_PORTAL"; permissions?: readonly string[] },
  state: LoginNavigationState | null,
  savedReturnPath: string | null,
  preferredPath?: string,
) {
  if (user.require_password_change) return "/change-password";
  if (user.user_type === "CLIENT_PORTAL") return "/portal";
  const landingPages: Record<string, string> = {
    home: "/home",
    "my-workspace": "/my-workspace",
    dashboard: "/dashboard",
    "top-management": "/management-dashboards",
    "ticket-create": "/tickets/create",
    tickets: "/tickets",
    "saved-views": "/saved-views",
    clients: "/clients",
    knowledge: "/knowledge",
    "internal-operations": "/internal-operations",
    portal: "/portal",
  };
  const callCenterLanding = configuredCallCenterLanding(user);
  if (state?.manualLogout) return callCenterLanding ?? preferredPath ?? landingPages[user.default_page] ?? "/home";
  const requested = state?.from;
  const returnTo =
    requested?.pathname?.startsWith("/") && !requested.pathname.startsWith("//")
      ? `${requested.pathname}${requested.search ?? ""}${requested.hash ?? ""}`
      : null;
  const safeSaved = appReturnPath(savedReturnPath);
  if (callCenterLanding && (!requested?.pathname || ["/", "/home", "/my-workspace"].includes(requested.pathname))) {
    return callCenterLanding;
  }
  return returnTo ?? safeSaved ?? preferredPath ?? landingPages[user.default_page] ?? "/home";
}

export function supportAssistantLoginDestination(
  user: { require_password_change: boolean; default_page: string; user_type?: string; permissions?: readonly string[] },
  state: LoginNavigationState | null,
) {
  if (user.require_password_change) return `${supportAssistantAppPath}/change-password`;
  const from = state?.from;
  if (from?.pathname && isSupportAssistantAppPath(from.pathname) &&
    ![`${supportAssistantAppPath}/login`, `${supportAssistantAppPath}/change-password`, `${supportAssistantAppPath}/unauthorized`].includes(from.pathname.toLowerCase())) {
    return `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`;
  }
  return supportAssistantAppPath;
}

export function implementationLoginDestination(
  user: { require_password_change: boolean; user_type?: string; permissions: string[] },
  state: LoginNavigationState | null,
) {
  if (user.user_type === "CLIENT_PORTAL") return user.require_password_change ? "/change-password" : "/portal";
  if (user.require_password_change) return implementationPasswordPath;
  if (user.user_type !== "EMPLOYEE" || !user.permissions.includes(implementationWorkspacePermission)) return "/unauthorized";
  const requested = state?.from;
  if (requested?.pathname && isImplementationEntryRoute(requested.pathname)
    && requested.pathname !== implementationLoginPath && requested.pathname !== implementationPasswordPath) {
    return `${requested.pathname}${requested.search ?? ""}${requested.hash ?? ""}`;
  }
  return implementationEntryPath;
}

export function LoginPage({ implementation = false }: { implementation?: boolean }) {
  const { login } = useAuth();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === "rtl";
  const schema = z.object({
    login: z.string().min(1, t("auth.loginRequired")),
    password: z.string().min(8, t("auth.passwordLength")),
  });
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [sessionNotice] = useState(() => {
    const reason = consumeSessionEndReason();
    const messages: Record<string, string> = {
      expired: "Your session expired. Sign in again to continue.",
      account_inactive: "Your account was disabled. Contact an administrator.",
      session_revoked: "Your session was revoked for security. Sign in again.",
      refresh_rejected: "Your saved session is no longer valid. Sign in again.",
      signed_out_elsewhere: "You signed out in another browser tab.",
      storage_loss:
        "Your browser session data was cleared. Sign in again to continue.",
    };
    return reason ? (messages[reason] ?? "Please sign in again.") : "";
  });
  const [savedReturnPath] = useState(() => consumeReturnPath());
  const loginState = location.state as LoginNavigationState | null;
  const savedPath = appReturnPath(savedReturnPath);
  const assistant = !implementation && assistantLoginContext(location.pathname, window.name,
    loginState?.from?.pathname, loginState?.manualLogout ? null : savedPath);

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<Form>({ resolver: zodResolver(schema) });
  const submit = async (values: Form) => {
    try {
      const user = await login(values.login, values.password);
      resetField("password");
      if (implementation) {
        navigate(implementationLoginDestination(user, location.state as LoginNavigationState | null), { replace: true });
        return;
      }
      if (assistant) {
        const from = loginState?.from;
        const savedAssistantPath = savedPath && isSupportAssistantAppPath(savedPath.split(/[?#]/)[0]) ? savedPath : null;
        const restoredState = !from?.pathname && savedAssistantPath && !loginState?.manualLogout
          ? { from: { pathname: savedAssistantPath.split(/[?#]/)[0], search: new URL(savedAssistantPath, window.location.origin).search, hash: new URL(savedAssistantPath, window.location.origin).hash } }
          : loginState;
        navigate(supportAssistantLoginDestination(user, restoredState), {
          replace: true,
          state: user.require_password_change ? { from } : from?.state,
        });
        return;
      }
      navigate(
        loginDestination(
          user,
          location.state as LoginNavigationState | null,
          savedReturnPath,
          user.user_type === "EMPLOYEE"
            ? preferredWorkspace(user.id, (permission) => user.permissions.includes(permission))?.path
            : undefined,
        ),
        { replace: true },
      );
    } catch {
      resetField("password");
      setError(t("auth.failed"));
    }
  };
  return (
    <Box
      component="main"
      dir="ltr"
      sx={{
        position: "fixed",
        inset: 0,
        display: "grid",
        gridTemplateRows: "1fr",
        overflowY: "auto",
        px: assistant ? { xs: 1.5, sm: 2.5 } : { xs: 2.5, sm: 5, lg: 7 },
        pt: assistant ? "max(16px, env(safe-area-inset-top))" : { xs: 2.5, sm: 4 },
        pb: assistant ? "max(16px, env(safe-area-inset-bottom))" : { xs: 3, sm: 4 },
        bgcolor: "#07172a",
        backgroundImage: "linear-gradient(180deg, rgba(5,16,32,.08), rgba(5,16,32,.42) 80%, rgba(5,16,32,.88)), url(" + loginBackground + ")",
        backgroundPosition: { xs: "center, 68% center", md: "center, center center" },
        backgroundSize: "cover",
        ...(!assistant && { [artworkLayout]: {
          backgroundImage: "url(" + loginBackground + ")",
          backgroundSize: "100% 100%",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          bgcolor: "#051138",
        } }),
        ...(assistant && { backgroundImage: "linear-gradient(155deg, #064e57 0%, #08776e 100%)", alignItems: "safe center" }),
      }}
    >
      <Box sx={{
        display: "grid",
        alignItems: "center",
        justifyItems: assistant ? "center" : { xs: "center", md: "start" },
        py: assistant ? 0 : { xs: 3, md: 4 },
        pl: assistant ? 0 : { md: "clamp(0px, 3vw, 70px)" },
      }}>
        <Paper
          component="form"
          dir={isRtl ? "rtl" : "ltr"}
          onSubmit={handleSubmit(submit)}
          elevation={0}
          sx={{
            width: "100%", maxWidth: 410, boxSizing: "border-box",
            px: assistant ? { xs: 2, sm: 3 } : { xs: 3, sm: 4 }, py: assistant ? 2.5 : { xs: 3, sm: 3.5 },
            borderRadius: 4, bgcolor: "#f8fafc",
            boxShadow: "0 24px 80px rgba(2, 13, 29, .38)",
          }}
        >
          {assistant && <Box component="img" src={`${import.meta.env.BASE_URL}support-assistant-icon-192.png`} alt="MIHUB Support Assistant" sx={{ display: "block", width: 64, height: 64, borderRadius: 3, mb: 2, mx: "auto" }} />}
          <Typography component="h1" variant={assistant ? "h5" : "h4"} fontWeight={900} color="#0a1f46" gutterBottom textAlign={assistant ? "center" : undefined}>
            {t(assistant ? "auth.assistantSignIn" : implementation ? "auth.implementation.signIn" : "auth.welcomeBack")}
          </Typography>
          <Typography
            color="text.secondary"
            sx={{ mb: assistant ? 1.5 : 3, textAlign: assistant ? "center" : undefined, "@media (max-height: 700px)": { mb: 1 } }}
          >
            {t(assistant ? "auth.assistantPrompt" : implementation ? "auth.implementation.prompt" : "auth.workspacePrompt")}
          </Typography>
          {sessionNotice && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {sessionNotice}
            </Alert>
          )}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            fullWidth
            label={t("auth.username")}
            autoComplete="username"
            margin="normal"
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2.5,
                bgcolor: "rgba(6,20,47,.025)",
                transition: "box-shadow 160ms ease, background 160ms ease",
                "&.Mui-focused": {
                  bgcolor: "white",
                  boxShadow: "0 0 0 4px rgba(13,148,136,.09)",
                },
              },
            }}
            slotProps={{
              htmlInput: { dir: "ltr" },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutlineRounded sx={{ color: "#0d9488" }} />
                  </InputAdornment>
                ),
              },
            }}
            {...register("login")}
            error={!!errors.login}
            helperText={errors.login?.message}
          />
          <TextField
            fullWidth
            label={t("auth.password")}
            type="password"
            autoComplete="current-password"
            margin="normal"
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2.5,
                bgcolor: "rgba(6,20,47,.025)",
                transition: "box-shadow 160ms ease, background 160ms ease",
                "&.Mui-focused": {
                  bgcolor: "white",
                  boxShadow: "0 0 0 4px rgba(13,148,136,.09)",
                },
              },
            }}
            slotProps={{
              htmlInput: { dir: "ltr" },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlined sx={{ color: "#0d9488" }} />
                  </InputAdornment>
                ),
              },
            }}
            {...register("password")}
            error={!!errors.password}
            helperText={errors.password?.message}
          />
          <Button
            fullWidth
            variant="contained"
            type="submit"
            endIcon={<ArrowForwardRounded />}
            disabled={isSubmitting}
            size="large"
            sx={{
              mt: 2,
              minHeight: 50,
              borderRadius: 2.5,
              bgcolor: "#08776e",
              fontWeight: 900,
              boxShadow: "0 12px 28px rgba(13,148,136,.25)",
              letterSpacing: ".02em",
              transition: "transform 160ms ease, box-shadow 160ms ease",
              "&:hover": {
                bgcolor: "#065952",
                transform: "translateY(-1px)",
                boxShadow: "0 16px 34px rgba(13,148,136,.32)",
              },
              "@media (max-height: 700px)": { mt: 1 },
            }}
          >
            {isSubmitting ? t("auth.signingIn") : t("auth.signIn")}
          </Button>
          <Button fullWidth component={Link} to="/forgot-password" target={assistant ? "_blank" : undefined} rel="noopener" sx={{ mt: 1, color: "#0a1f46" }}>
            {t("auth.forgotPassword")}
          </Button>
          {!assistant && <Button fullWidth component={Link}
            to={implementation ? "/login" : implementationLoginPath} sx={{ color: "#0a1f46" }}>
            {t(implementation ? "auth.implementation.supportSignIn" : "auth.implementation.signIn")}
          </Button>}
        </Paper>
      </Box>

    </Box>
  );
}
