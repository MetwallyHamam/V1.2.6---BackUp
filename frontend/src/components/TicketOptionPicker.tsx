import { Autocomplete, TextField } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { getAllOptionPages } from "../api/optionPages";

type TicketOption = { id: number; ticket_number: string; subject: string };

export function TicketOptionPicker({ name, label, multiple = false, openOnly = false, excludedIds = [] }: {
  name: string;
  label: string;
  multiple?: boolean;
  openOnly?: boolean;
  excludedIds?: number[];
}) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<TicketOption[]>([]);
  const [input, setInput] = useState("");
  const search = useDeferredValue(input.trim());
  const tickets = useQuery({
    queryKey: ["linked-ticket-options", openOnly, search],
    queryFn: async ({ signal }) => search
      ? getAllOptionPages<TicketOption>("/tickets", signal, { search, open_only: openOnly })
      : (await api.get<TicketOption[]>("/tickets", { signal, params: { limit: 50, open_only: openOnly } })).data,
  });

  return (
    <>
      <input type="hidden" name={name} value={selected.map((ticket) => ticket.id).join(",")} />
      <Autocomplete<TicketOption, boolean>
        multiple={multiple}
        value={multiple ? selected : selected[0] ?? null}
        options={search !== input.trim() ? [] : (tickets.data ?? []).filter((ticket) => !excludedIds.includes(ticket.id))}
        loading={tickets.isFetching || search !== input.trim()}
        filterOptions={(options) => options}
        filterSelectedOptions
        getOptionKey={(ticket) => ticket.id}
        getOptionLabel={(ticket) => `${ticket.ticket_number} · ${ticket.subject}`}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onInputChange={(_, value, reason) => setInput(reason === "input" ? value : "")}
        onChange={(_, value) => setSelected(Array.isArray(value) ? value : value ? [value] : [])}
        renderInput={(params) => (
          <TextField {...params} label={label} required={selected.length === 0} error={tickets.isError}
            inputRef={(input: HTMLInputElement | null) => input?.setCustomValidity(selected.length ? "" : t("ticketOptionPicker.required"))}
            helperText={t(tickets.isError ? "ticketOptionPicker.loadFailed" : "ticketOptionPicker.searchHint")}
            inputProps={{ ...params.inputProps, maxLength: 100 }} />
        )}
      />
    </>
  );
}
