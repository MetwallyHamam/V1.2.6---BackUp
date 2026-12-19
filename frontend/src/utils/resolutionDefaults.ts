type ResolutionOption = {
  id: number;
  code?: string;
  name: string;
  is_default_resolution_service?: boolean;
};

export function defaultResolutionService(options: ResolutionOption[] = []) {
  return options.find((option) => option.code?.toUpperCase() === "SUPPORT_ACTIVITY")
    ?? options.find((option) => option.name.trim().toLowerCase() === "support activity")
    ?? options.find((option) => option.is_default_resolution_service);
}

export function defaultResolutionRootCause(options: ResolutionOption[] = []) {
  return options.find((option) => option.code?.toUpperCase() === "OTHER")
    ?? options.find((option) => option.name.trim().toLowerCase() === "other");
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
