import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";

export function useClientCustomerStructure(organizationId?: number | null) {
  const { t } = useTranslation();
  const structure = useQuery({
    queryKey: ["client-customer-structure"],
    enabled: Boolean(organizationId),
    queryFn: async () => {
      const params = { active_only: false };
      const [organizations, accounts] = await Promise.all([
        api.get<Array<{ id: number; account_id: number; name: string }>>("/organizations", { params }),
        api.get<Array<{ id: number; name: string }>>("/accounts", { params }),
      ]);
      return { organizations: organizations.data, accounts: accounts.data };
    },
  });
  const organization = structure.data?.organizations.find((item) => item.id === organizationId);
  const account = structure.data?.accounts.find((item) => item.id === organization?.account_id);
  const fallback = organizationId == null
    ? t("clients.notLinked", { defaultValue: "Not linked" })
    : structure.isPending
      ? t("clients.loadingCustomerStructure", { defaultValue: "Loading…" })
      : t("clients.customerStructureUnavailable", { defaultValue: "Unavailable" });
  return { account: account?.name ?? fallback, organization: organization?.name ?? fallback };
}
