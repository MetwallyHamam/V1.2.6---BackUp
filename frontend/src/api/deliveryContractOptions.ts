export type DeliveryContractOption = {
  id: number;
  number: string;
  name: string;
  status: string;
  start_date: string;
  end_date: string;
  coverage_status?: "FULL" | "PARTIAL" | "MISSING";
  coverage_checked_on?: string;
  future?: boolean;
  overlaps?: Record<string, string>;
  assignment_resolution?: "SELECTED" | "BLOCKED" | null;
  operational_status?: string | null;
  operational_contract_number?: string | null;
  operational_sla?: string | null;
};

const coverageLabels = {
  FULL: "Full scope coverage",
  PARTIAL: "Partial scope coverage",
  MISSING: "Missing scope coverage",
};

export function deliveryContractLabel(contract: DeliveryContractOption) {
  const overlaps = Object.keys(contract.overlaps ?? {});
  return [
    contract.number,
    contract.name,
    contract.status,
    contract.future && "Future term",
    `${contract.start_date} to ${contract.end_date}`,
    contract.coverage_status && coverageLabels[contract.coverage_status],
    overlaps.length > 0 && `Overlaps ${overlaps.join(", ")}`,
    contract.operational_status === "AMBIGUOUS" && "Operational coverage is ambiguous",
    contract.operational_status === "COVERED" && contract.operational_contract_number
      && `Operational contract ${contract.operational_contract_number}`,
    contract.operational_status === "COVERED" && contract.operational_sla && `SLA ${contract.operational_sla}`,
    contract.assignment_resolution === "BLOCKED" && "Operational coverage conflict",
  ].filter(Boolean).join(" · ");
}
