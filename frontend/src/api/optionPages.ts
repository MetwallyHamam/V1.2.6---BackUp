import { api } from "./client";

export async function getAllOptionPages<Option>(
  path: string,
  signal?: AbortSignal,
  params?: Record<string, string | number | boolean | undefined>,
): Promise<Option[]> {
  const limit = 200;
  const options: Option[] = [];
  for (let offset = 0; ; offset += limit) {
    const { data } = await api.get<Option[] | { items: Option[] }>(path, {
      params: { ...params, limit, offset },
      signal,
    });
    const page = Array.isArray(data) ? data : data.items;
    options.push(...page);
    if (page.length < limit) return options;
  }
}
