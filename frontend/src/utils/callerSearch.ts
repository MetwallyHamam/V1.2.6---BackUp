type CallerSearchOption = {
  full_name: string;
  phone_number?: string | null;
  whatsapp_username?: string | null;
  email?: string | null;
  job_title?: string | null;
};

export function filterCallerOptions<Option extends CallerSearchOption>(
  options: Option[],
  { inputValue }: { inputValue: string },
): Option[] {
  const term = inputValue.trim().toLowerCase();
  if (term.length < 2) return [];

  const digits = term.replace(/\D/g, "");
  const searchByPhone = digits.length >= 2 && /^[+\d(). -]+$/.test(term);
  return options.filter((caller) => {
    const fields = [
      caller.full_name,
      caller.phone_number,
      caller.email,
      caller.job_title,
      caller.whatsapp_username && `@${caller.whatsapp_username}`,
    ];
    return fields.some((field) => field?.toLowerCase().includes(term))
      || (searchByPhone && (caller.phone_number ?? "").replace(/\D/g, "").includes(digits));
  });
}
