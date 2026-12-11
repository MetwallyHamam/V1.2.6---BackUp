import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ContractNotificationSettings } from "../pages/ContractNotificationSettings";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("../api/client", () => ({ api, apiErrorMessage: () => "Save failed" }));

test("keeps incomplete reminder intervals editable and sends only explicit days", async () => {
  const settings = {
    enabled: false,
    reminder_days: [60],
    warranty_reminder_days: [30],
    to_user_ids: [],
    cc_user_ids: [],
    subject_template: "Contract renewal",
    body_template: "A contract expires soon.",
    version: 1,
  };
  api.get.mockImplementation(async (path: string) => ({
    data: path.endsWith("/notification-settings") ? settings : [],
  }));
  api.put.mockImplementation(async (_path, payload) => ({ data: payload }));

  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <ContractNotificationSettings />
    </QueryClientProvider>,
  );
  const days = await screen.findByRole("textbox", { name: "Reminder days before expiration" });
  const save = screen.getByRole("button", { name: "Save notification rule" });

  fireEvent.change(days, { target: { value: "60," } });
  expect(days).toHaveValue("60,");
  expect(save).toBeDisabled();
  fireEvent.change(days, { target: { value: "" } });
  expect(save).toBeDisabled();

  fireEvent.change(days, { target: { value: "60, 14" } });
  const warrantyDays = screen.getByRole("textbox", { name: "Warranty reminder days before expiration" });
  fireEvent.change(warrantyDays, { target: { value: "30, 7, 0" } });
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Warranty notification rollout" }));
  fireEvent.click(await screen.findByRole("option", { name: "Pilot contracts only" }));
  expect(save).toBeDisabled();
  fireEvent.change(screen.getByRole("textbox", { name: "Pilot Warranty contract IDs" }), { target: { value: "41, 73" } });
  expect(save).toBeEnabled();
  fireEvent.click(save);
  await waitFor(() => expect(api.put).toHaveBeenCalledWith(
    "/contracts/notification-settings",
    { ...settings, reminder_days: [60, 14], warranty_reminder_days: [30, 7, 0], warranty_pilot_contract_ids: [41, 73] },
  ));
});
