import { Autocomplete, TextField } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";

type CallerOption = { id: number; name: string; phone?: string | null };

export function TicketCallerFilter({ value, clientId, branchId, onChange }: {
  value: string;
  clientId: string;
  branchId: string;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(input.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [input]);

  const callers = useQuery({
    queryKey: ["ticket-filter-callers", clientId, branchId, search],
    queryFn: async ({ signal }) =>
      (await api.get<CallerOption[]>("/tickets/filter-callers", {
        params: { query: search, client_id: clientId || undefined, branch_id: branchId || undefined },
        signal,
      })).data,
    enabled: search.length >= 2 && input.trim() === search,
  });
  const selectedId = Number(value);
  const selectedCaller = useQuery({
    queryKey: ["ticket-filter-caller", selectedId],
    queryFn: async ({ signal }) =>
      (await api.get<CallerOption[]>("/tickets/filter-callers", {
        params: { contact_id: selectedId },
        signal,
      })).data[0] ?? null,
    enabled: Number.isSafeInteger(selectedId) && selectedId > 0,
  });
  const matches = input.trim() === search ? callers.data ?? [] : [];
  const selected: CallerOption | null = selectedCaller.data ?? matches.find((caller) => caller.id === selectedId)
    ?? (selectedId > 0 ? { id: selectedId, name: `#${selectedId}` } : null);
  const options: CallerOption[] = selected && !matches.some((caller) => caller.id === selected.id)
    ? [selected, ...matches]
    : matches;

  return (
    <Autocomplete
      size="small"
      fullWidth
      options={options}
      value={selected}
      filterOptions={(items) => items}
      filterSelectedOptions
      getOptionKey={(caller) => caller.id}
      getOptionLabel={(caller) => caller.phone ? `${caller.name} (${caller.phone})` : caller.name}
      isOptionEqualToValue={(option, caller) => option.id === caller.id}
      loading={input.trim().length >= 2 && (input.trim() !== search || callers.isFetching)}
      noOptionsText={input.trim().length >= 2
        ? t("ticketsList.noCallersFound")
        : t("ticketsList.callerSearchHint")}
      onInputChange={(_, text, reason) => setInput(reason === "input" ? text : "")}
      onChange={(_, caller) => onChange(caller ? String(caller.id) : "")}
      renderInput={(params) => (
        <TextField
          {...params}
          label={t("ticketsList.fields.requester_contact_id")}
          error={callers.isError}
          helperText={callers.isError ? t("ticketsList.callerSearchFailed") : undefined}
          inputProps={{ ...params.inputProps, maxLength: 100 }}
        />
      )}
    />
  );
}
