import { Alert, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { actionLabel } from "../auth/permissionActionSearch";
import { reviewedPermissionUsage } from "../auth/reviewedPermissionUsage";
import { canAddPermission, permissionInvestigationNotes, permissionReviewState, usePermissionUsageCatalog, type PermissionGrantStatus, type PermissionReference } from "../auth/permissionUsageCatalog";

type Permission = { code: string; description: string; grant_status?: PermissionGrantStatus };

export function PermissionUsageDialog({ permission, onClose }: { permission: Permission | null; onClose: () => void }) {
  const { t } = useTranslation();
  const catalog = usePermissionUsageCatalog(Boolean(permission));
  const review = permission ? reviewedPermissionUsage[permission.code] : undefined;
  const references = permission ? catalog.data?.[permission.code] ?? [] : [];
  const state = permission ? permissionReviewState(permission.code, references) : "investigate";
  const titles = {
    route: t("profilesPage.usage.routes"),
    control: t("profilesPage.usage.controls"),
    api: t("profilesPage.usage.api"),
    mention: t("profilesPage.usage.indirect"),
  };

  return <Dialog open={Boolean(permission)} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="permission-usage-title">
    <DialogTitle id="permission-usage-title">{permission && (actionLabel(permission.code) ?? permission.code)}</DialogTitle>
    <DialogContent dividers>
      {permission && <Stack gap={2}>
        <Typography variant="caption" color="text.secondary" dir="ltr">{permission.code}</Typography>
        {!canAddPermission(permission)
          ? <Chip size="small" variant="outlined" color="warning" sx={{ alignSelf: "flex-start" }}
              label={t(`profilesPage.usage.lifecycle.${permission.grant_status}`)} />
          : (review || catalog.isSuccess) && <Chip size="small" variant="outlined" sx={{ alignSelf: "flex-start" }}
              color={state === "reviewed" ? "success" : state === "sourceFound" ? "info" : "default"}
              label={t(`profilesPage.usage.${state}`)} />}
        <Stack>
          <Typography fontWeight={700}>{t("profilesPage.usage.allows")}</Typography>
          <Typography>{review?.allows ?? permission.description ?? permission.code}</Typography>
        </Stack>
        {review ? <Stack>
          <Typography fontWeight={700}>{t("profilesPage.usage.where")}</Typography>
          {review.locations.map(location => <Typography key={location}>{location}</Typography>)}
          {review.scope && <Typography color="text.secondary" mt={1}>{review.scope}</Typography>}
        </Stack> : canAddPermission(permission) && <Alert severity="info">{t("profilesPage.usage.pending")}</Alert>}
        {!canAddPermission(permission) && <Typography variant="body2">{t("profilesPage.usage.noNewGrant")}</Typography>}
        {permissionInvestigationNotes[permission.code] && (
          <Alert severity="warning">{permissionInvestigationNotes[permission.code]}</Alert>
        )}
        {catalog.isFetching && <Typography>{t("profilesPage.usage.loading")}</Typography>}
        {catalog.isError && <Alert severity="warning">{t("profilesPage.usage.loadError")}</Alert>}
        {catalog.isSuccess && !references.length && <Typography color="text.secondary">{t("profilesPage.usage.noReferences")}</Typography>}
        {references.length > 0 && <Typography variant="body2" color="text.secondary">{t("profilesPage.usage.referenceNote")}</Typography>}
        {(Object.keys(titles) as PermissionReference["kind"][]).map(kind => {
          const matches = references.filter(reference => reference.kind === kind);
          if (!matches.length) return null;
          return <Stack key={kind} gap={0.5}>
            <Typography fontWeight={700}>{titles[kind]}</Typography>
            {matches.map(({ label, file, line }) => <Stack key={`${file}:${line}:${label}`}>
              <Typography variant="body2" dir="ltr">{label}</Typography>
              <Typography variant="caption" color="text.secondary" dir="ltr" sx={{ overflowWrap: "anywhere" }}>{file}:{line}</Typography>
            </Stack>)}
          </Stack>;
        })}
      </Stack>}
    </DialogContent>
    <DialogActions><Button onClick={onClose}>{t("profilesPage.usage.close")}</Button></DialogActions>
  </Dialog>;
}
