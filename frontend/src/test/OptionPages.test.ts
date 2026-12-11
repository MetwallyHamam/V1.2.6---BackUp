import { expect, it, vi } from "vitest";
import { api } from "../api/client";
import { getAllOptionPages } from "../api/optionPages";

vi.mock("../api/client", () => ({ api: { get: vi.fn() } }));

it("returns matching options beyond the first server page", async () => {
  const firstPage = Array.from({ length: 200 }, (_, index) => ({ id: index + 1 }));
  const lastMatch = { id: 201 };
  vi.mocked(api.get)
    .mockResolvedValueOnce({ data: firstPage })
    .mockResolvedValueOnce({ data: [lastMatch] });
  const { signal } = new AbortController();

  await expect(getAllOptionPages("/clients", signal, { search: "millensys", active_only: false }))
    .resolves.toEqual([...firstPage, lastMatch]);
  expect(api.get).toHaveBeenNthCalledWith(2, "/clients", {
    params: { search: "millensys", active_only: false, limit: 200, offset: 200 },
    signal,
  });
  expect(api.get).toHaveBeenCalledTimes(2);
});
