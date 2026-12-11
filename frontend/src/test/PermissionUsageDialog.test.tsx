import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PermissionUsageDialog } from "../components/PermissionUsageDialog";
import type { PermissionGrantStatus } from "../auth/permissionUsageCatalog";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

function show(code: string, client = new QueryClient(), grantStatus?: PermissionGrantStatus) {
  render(<QueryClientProvider client={client}>
    <PermissionUsageDialog permission={{ code, description: "Catalog description", grant_status: grantStatus }} onClose={() => {}} />
  </QueryClientProvider>);
}

describe("permission details coverage", () => {
  it("shows reviewed scope and API evidence for shared implementation history", async () => {
    show("cross_department.history.view");
    expect(screen.getByText("profilesPage.usage.reviewed")).toBeInTheDocument();
    expect(screen.getByText("The user must have access to both the ticket and the linked project.")).toBeInTheDocument();
    expect(await screen.findByText(/GET \/tickets\/\{ticket_id\}\/implementation-history/)).toBeInTheDocument();
  });

  it("labels unreviewed direct source matches", async () => {
    const client = new QueryClient();
    client.setQueryData(["permission-usage-source-index"], {
      "audit.fixture.direct": [{ kind: "api", label: "GET /fixture", file: "fixture.py", line: 1 }],
    });
    show("audit.fixture.direct", client);
    expect(await screen.findByText("profilesPage.usage.sourceFound")).toBeInTheDocument();
  });

  it("keeps indirect references separate from direct permission gates", async () => {
    const client = new QueryClient();
    client.setQueryData(["permission-usage-source-index"], {
      "audit.fixture.indirect": [{ kind: "mention", label: "Backend reference", file: "fixture.py", line: 1 }],
    });
    show("audit.fixture.indirect", client);
    expect(await screen.findByText("profilesPage.usage.indirectFound")).toBeInTheDocument();
    expect(screen.getByText("profilesPage.usage.indirect")).toBeInTheDocument();
  });

  it("keeps catalog entries usable without direct references", async () => {
    show("audit.fixture.unindexed");
    expect(screen.getByText("Catalog description")).toBeInTheDocument();
    expect(await screen.findByText("profilesPage.usage.investigate")).toBeInTheDocument();
  });

  it("shows an investigated permission without counting catalog notes as runtime usage", async () => {
    show("ticket.bulk.delete");
    expect(await screen.findByText("profilesPage.usage.investigate")).toBeInTheDocument();
    expect(screen.getByText(/current bulk delete request endpoint checks ticket.delete.request/)).toBeInTheDocument();
  });

  it("labels a replaced permission that cannot be granted again", () => {
    show("ticket.bulk.delete", new QueryClient(), "replaced");
    expect(screen.getByText("profilesPage.usage.lifecycle.replaced")).toBeInTheDocument();
    expect(screen.getByText("profilesPage.usage.noNewGrant")).toBeInTheDocument();
  });
});
