import type { TicketTransitionResult } from "../pages/TicketDetailPage";
import { Box, CircularProgress, Dialog, DialogContent, DialogTitle } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";

const ReportBug = lazy(() => import("../pages/BugsPage").then(({ ReportBugDialog }) => ({ default: ReportBugDialog })));
const Detail = lazy(() => import("../pages/TicketDetailPage").then(({ TicketDetailPage }) => ({ default: TicketDetailPage })));
const CreateTicket = lazy(() => import("../pages/CreateTicketPage").then(({ CreateTicketPage }) => ({ default: CreateTicketPage })));

const Complaints = lazy(() => import("../pages/ComplaintsPage").then(({ ComplaintsPage }) => ({ default: ComplaintsPage })));

export type TicketContextAction = {
  ticketId: number;
  action: string;
  complaintSource?: {
    client_id: number;
    requester_contact_id?: number;
    ticket_number: string;
    subject: string;
  };
};

export function TicketContextActionDialog({ selection, onClose, onTransition }: {
  selection: TicketContextAction;
  onClose: () => void;
  onTransition?: (ticket: TicketTransitionResult) => void;
}) {
  const { t } = useTranslation();
  const cache = useQueryClient();
  const dismiss = () => {
    onClose();
    void Promise.all([
      cache.invalidateQueries({ queryKey: ["tickets"] }),
      cache.invalidateQueries({ queryKey: ["support-workspace"] }),
      cache.invalidateQueries({ queryKey: ["support-workspace-counts"] }),
      cache.invalidateQueries({ queryKey: ["call-center-assistant", "recent-tickets"] }),
    ]);
  };
  const loading = <CircularProgress size={24} aria-label={t("common.loading", { defaultValue: "Loading" })} />;

  if (selection.action === "copy") {
    return (
      <Dialog open onClose={dismiss} fullWidth maxWidth="lg">
        <DialogTitle>{t("ticketsList.copyToNewTicket", { defaultValue: "Copy to new ticket" })}</DialogTitle>
        <DialogContent>
          <Suspense fallback={loading}>
            <CreateTicket copyFromTicketId={selection.ticketId} onCancel={dismiss}
              onCreated={(mode) => { if (mode === "close") dismiss(); }} />
          </Suspense>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Suspense fallback={
      <Dialog open onClose={onClose} fullWidth maxWidth="xs">
        <DialogContent><Box sx={{ py: 1 }}>{loading}</Box></DialogContent>
      </Dialog>
    }>
      {selection.action === "bug" ? <ReportBug ticketId={selection.ticketId} onClose={dismiss} />
        : selection.complaintSource
        ? <Complaints inlineTicket={{ id: selection.ticketId, ...selection.complaintSource }} onClose={dismiss} />
        : <Detail inlineAction={{ ...selection, onClose: dismiss, onTransition }} />}
    </Suspense>
  );
}
