type CallerSearchOption = {
  full_name: string;
  phone_number?: string | null;
  whatsapp_username?: string | null;
  email?: string | null;
  job_title?: string | null;
  code?: string | null;
};

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}|\u0640/gu, "")
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export function filterCallerOptions<Option extends CallerSearchOption>(
  options: Option[],
  { inputValue }: { inputValue: string },
): Option[] {
  const term = normalizeSearchText(inputValue);
  if (!term) return options;

  const tokens = term.split(" ");
  const digits = term.replace(/\D/g, "");
  const searchByPhone = digits.length >= 2 && /^[+\d(). -]+$/.test(term);
  const prefixes: Option[] = [];
  const otherMatches: Option[] = [];
  for (const caller of options) {
    const name = normalizeSearchText(caller.full_name);
    if (name.startsWith(term)) {
      prefixes.push(caller);
      continue;
    }
    const phone = normalizeSearchText(caller.phone_number ?? "");
    const fields = [
      name,
      phone,
      normalizeSearchText(caller.email ?? ""),
      normalizeSearchText(caller.job_title ?? ""),
      normalizeSearchText(caller.whatsapp_username ? `@${caller.whatsapp_username}` : ""),
      normalizeSearchText(caller.code ?? ""),
    ];
    if (
      (searchByPhone && phone.replace(/\D/g, "").includes(digits)) ||
      tokens.every((token) => fields.some((field) => field.includes(token)))
    ) {
      otherMatches.push(caller);
    }
  }
  return [...prefixes, ...otherMatches];
}
