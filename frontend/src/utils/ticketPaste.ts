const labels = {
  client: "client",
  customer: "client",
  subject: "subject",
  description: "description",
  product: "product",
  module: "module",
  caller: "caller",
  branch: "branch",
  site: "branch",
} as const;

type PasteField = (typeof labels)[keyof typeof labels];
export type PastedTicket = Partial<Record<PasteField, string>>;

const names = Object.keys(labels).join("|");

function normalizePastedSeparators(text: string) {
  return text.replace(new RegExp("\\\\[ \\t]*(?:\\r?\\n[ \\t]*)?(?=(?:" + names + ")\\s*[:：])", "gi"), "\n");
}

export function parsePastedTicket(text: string): PastedTicket | null {
  const input = normalizePastedSeparators(text);
  const headers = [...input.matchAll(new RegExp("^[ \\t]*(" + names + ")[ \\t]*[:：][ \\t]*", "gim"))];
  const fields: PastedTicket = {};
  for (const [index, header] of headers.entries()) {
    const key = labels[header[1].toLowerCase() as keyof typeof labels];
    if (key in fields) return null;
    fields[key] = input.slice(header.index + header[0].length, headers[index + 1]?.index).trim();
  }
  return headers.length >= 2 && (fields.subject || fields.description) ? fields : null;
}

export function cleanPastedDescription(
  text: string,
  isCaptured: (field: Exclude<PasteField, "description">, value: string) => boolean,
): string {
  const pasted = parsePastedTicket(text);
  if (!pasted) return text;

  const header = new RegExp("^[ \t]*(" + names + ")[ \t]*[:\uFF1A][ \t]*(.*)$", "i");
  const lines = normalizePastedSeparators(text).split(/\r?\n/);
  const firstHeader = lines.findIndex((line) => header.test(line));
  let removed = false;
  const cleaned = lines.flatMap((line, index) => {
    if (pasted.description && index === firstHeader - 1 &&
      /^\s*(?:kindly |please )?add (?:a )?new ticket[.!]?\s*$/i.test(line)) {
      removed = true;
      return [];
    }
    const match = line.match(header);
    if (!match) return [line];

    const field = labels[match[1].toLowerCase() as keyof typeof labels];
    const value = match[2];
    if (field === "description") {
      removed = true;
      return value ? [value] : [];
    }
    if (!value.trim() || !isCaptured(field, value.trim())) return [line];
    removed = true;
    return [];
  }).join("\n").trim();

  return removed && cleaned ? cleaned : text;
}

function normalizeMatch(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

function pastedMatches<T>(
  options: readonly T[],
  text: string,
  values: (option: T) => Array<string | undefined>,
): T[] {
  const key = normalizeMatch(text);
  if (!key) return [];
  return options.filter((option) =>
    values(option).some((value) => value && normalizeMatch(value) === key),
  );
}

function editDistance(left: string, right: string): number {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row++) {
    const current = [row];
    for (let column = 1; column <= right.length; column++) {
      current[column] = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + Number(left[row - 1] !== right[column - 1]),
      );
    }
    previous = current;
  }
  return previous[right.length];
}

export function nearestPastedMatch<T>(
  options: readonly T[],
  text: string,
  exactValues: (option: T) => Array<string | undefined>,
  nameValues = exactValues,
  { partial = false } = {},
): T | undefined {
  const exact = pastedMatches(options, text, exactValues);
  if (exact.length) return exact.length === 1 ? exact[0] : undefined;

  const key = normalizeMatch(text);
  if (partial && key.length >= 3) {
    const containing = options.filter((option) =>
      nameValues(option).some((value) => value && normalizeMatch(value).includes(key)),
    );
    if (containing.length) return containing.length === 1 ? containing[0] : undefined;
  }
  // Short names and long free-form strings are poor candidates for typo correction.
  if (key.length < 4 || key.length > 120 || !/\p{L}/u.test(key)) return undefined;
  const maxEdits = Math.min(3, Math.max(1, Math.floor(key.length / 5)));
  let best: T | undefined;
  let bestDistance = Infinity;
  let nextDistance = Infinity;
  for (const option of options) {
    let distance = Infinity;
    for (const value of nameValues(option)) {
      if (!value) continue;
      const candidate = normalizeMatch(value);
      // Include candidates just outside the cutoff when checking ambiguity.
      if (Math.abs(candidate.length - key.length) <= maxEdits + 1) {
        distance = Math.min(distance, editDistance(key, candidate));
      }
    }
    if (distance < bestDistance) {
      nextDistance = bestDistance;
      bestDistance = distance;
      best = option;
    } else if (distance < nextDistance) {
      nextDistance = distance;
    }
  }
  return bestDistance <= maxEdits && nextDistance - bestDistance >= 2 ? best : undefined;
}

export function matchPastedClient<T extends { name: string; code?: string }>(
  options: readonly T[],
  text: string,
): { client: T; branch?: string } | undefined {
  const names = (item: T) => [item.name, item.code && item.code + " " + item.name];
  const values = (item: T) => [...names(item), item.code];
  const full = pastedMatches(options, text, values);
  if (full.length) return full.length === 1 ? { client: full[0] } : undefined;

  const pipe = text.lastIndexOf("|");
  const separator = pipe >= 0 ? pipe : text.lastIndexOf(",");
  const clientText = separator > 0 ? text.slice(0, separator).trim() : text;
  const branch = separator > 0 ? text.slice(separator + 1).trim() : undefined;

  const exact = pastedMatches(options, clientText, values);
  if (exact.length) return exact.length === 1 ? { client: exact[0], branch } : undefined;

  // The sender may append a product or site description to the registered client name.
  const leadingName = clientText.split(/[-–—|]/u, 1)[0].trim();
  if (leadingName !== clientText) {
    const named = pastedMatches(options, leadingName, (item) => [item.name]);
    if (named.length) return named.length === 1 ? { client: named[0], branch } : undefined;
  }

  const terms = [...new Set([clientText, leadingName].map(normalizeMatch))]
    .filter((term) => term.length >= 3);
  for (const term of terms) {
    const partial = options.filter((item) => normalizeMatch(item.name).includes(term));
    if (partial.length) return partial.length === 1 ? { client: partial[0], branch } : undefined;
  }

  const client = nearestPastedMatch(options, clientText, values, names);
  if (client) return { client, branch };
  if (separator < 0) return undefined;
  const wholeClient = nearestPastedMatch(options, text, values, names);
  return wholeClient ? { client: wholeClient } : undefined;
}
