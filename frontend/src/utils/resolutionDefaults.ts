type ResolutionOption = {
  id: number;
  code?: string;
  name: string;
  is_default_resolution_service?: boolean;
  is_default?: boolean;
  is_active?: boolean;
};

export type TicketResolutionFields = {
  resolution_summary?: string | null;
  root_cause_summary?: string | null;
  root_cause_ids?: number[];
  resolution_service_ids?: number[];
  resolution_outcome_id?: number | null;
  permanent_fix_status?: string | null;
  permanent_fix_summary?: string | null;
};

export function ticketResolutionPayload(resolution: TicketResolutionFields, version: number) {
  const rootCause = resolution.root_cause_summary?.trim();
  const permanentFix = resolution.permanent_fix_summary?.trim();
  return {
    version,
    resolution_summary: resolution.resolution_summary?.trim(),
    root_cause_summary: rootCause && rootCause.length >= 5 ? rootCause : undefined,
    root_cause_ids: resolution.root_cause_ids,
    resolution_service_ids: resolution.resolution_service_ids,
    resolution_outcome_id: resolution.resolution_outcome_id,
    permanent_fix_status: resolution.permanent_fix_status,
    permanent_fix_summary: permanentFix && permanentFix.length >= 5 ? permanentFix : undefined,
  };
}

export function defaultResolutionService(options: ResolutionOption[] = []) {
  return options.find((option) => option.code?.toUpperCase() === "SUPPORT_ACTIVITY")
    ?? options.find((option) => option.name.trim().toLowerCase() === "support activity")
    ?? options.find((option) => option.is_default_resolution_service);
}

export function defaultResolutionRootCause(options: ResolutionOption[] = []) {
  return options.find((option) => option.is_default && option.is_active !== false);
}

export function resolutionSelection(
  draft: number[] | null,
  saved?: number[],
  defaultOption?: ResolutionOption,
): number[] {
  if (draft !== null) return draft;
  if (saved?.length) return saved;
  return defaultOption ? [defaultOption.id] : [];
}
