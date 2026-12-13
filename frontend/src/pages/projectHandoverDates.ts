import { serverDateInput } from "../utils/serverTime";

export const handoverDateKinds = ["delivery", "acceptance", "warrantyEnd", "creation"] as const;
export type HandoverDateKind = typeof handoverDateKinds[number];
export type HandoverDateRanges = Partial<Record<HandoverDateKind, { from: string; to: string }>>;

type HandoverDateSource = {
  created_at: string;
  current_status?: string;
  acceptance_date?: string;
  warranty_start_date?: string;
  warranty_months?: number;
  notes?: string;
  products: Array<{ delivery_status: string; delivery_date?: string }>;
};

export function estimatedWarrantyEnd(startDate: string, months: number): string | null {
  if (!startDate || !Number.isInteger(months) || months < 1 || months > 120) return null;
  const end = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(end.getTime())) return null;
  const startDay = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + months + 1, 0);
  end.setUTCDate(Math.min(startDay, end.getUTCDate()) - 1);
  return end.getUTCFullYear() <= 9999 ? end.toISOString().split("T")[0] : null;
}

function importedDates(notes?: string) {
  const delivery = notes?.match(/^Original delivery date: (\d{4}-\d{2}-\d{2})\r?$/m)?.[1];
  const spreadsheetCreation = notes?.match(/^Source spreadsheet created date: (\d{4}-\d{2}-\d{2})\r?$/m)?.[1];
  const warranty = notes?.match(/^Source warranty expiry: (\d{1,2})\/(\d{1,2})\/(\d{4})\r?$/m);
  const warrantyEnd = warranty
    ? `${warranty[3]}-${warranty[1].padStart(2, "0")}-${warranty[2].padStart(2, "0")}`
    : null;
  return { delivery, spreadsheetCreation, warrantyEnd };
}

export function isFinalizedHandover(status?: string): boolean {
  return status === "DELIVERED" || status === "ACCEPTED";
}

export function handoverDates(row: HandoverDateSource): Record<HandoverDateKind, string | null> {
  const imported = importedDates(row.notes);
  const latestDelivery = row.products.reduce<string | null>((latest, item) => {
    const date = item.delivery_date;
    return item.delivery_status === "DELIVERED" && date && (!latest || date > latest) ? date : latest;
  }, null);
  const warrantyStart = row.warranty_start_date || row.acceptance_date;
  const estimated = warrantyStart ? estimatedWarrantyEnd(warrantyStart, row.warranty_months ?? 0) : null;
  // Legacy source expiry can be entered as the anniversary. Use it only while the saved term still agrees.
  const expiryAgrees = imported.warrantyEnd && estimated && (
    imported.warrantyEnd === estimated
    || Date.parse(imported.warrantyEnd) - Date.parse(estimated) === 86_400_000
  );
  const created = new Date(row.created_at);
  return {
    delivery: row.current_status && !isFinalizedHandover(row.current_status) ? null : latestDelivery ?? imported.delivery ?? (
      isFinalizedHandover(row.current_status) ? imported.spreadsheetCreation ?? null : null
    ),
    acceptance: row.acceptance_date || null,
    warrantyEnd: expiryAgrees ? imported.warrantyEnd : estimated,
    creation: Number.isNaN(created.getTime()) ? null : serverDateInput(created),
  };
}

export function withinHandoverDateRange(date: string | null, range?: { from: string; to: string }): boolean {
  if (!range?.from && !range?.to) return true;
  return date !== null && (!range.from || date >= range.from) && (!range.to || date <= range.to);
}
