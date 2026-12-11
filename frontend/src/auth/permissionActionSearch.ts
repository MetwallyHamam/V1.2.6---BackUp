import { permissionRegistry } from "./permissionRegistry";
import { reviewedPermissionUsage } from "./reviewedPermissionUsage";

type PermissionSearchEntry = { code: string; module: string; description: string };

const aliases: Record<string, string[]> = {
  "cross_department.history.view": [
    "see project updates on a ticket", "view linked project history",
    "عرض سجل التنفيذ", "عرض تحديثات المشروع على التذكرة",
  ],
  "ticket.assign.team": [
    "assign a ticket to an engineer", "reassign team ticket",
    "إسناد تذكرة إلى مهندس", "تعيين تذاكر الفريق",
  ],
  "visit.schedule": [
    "book customer visit", "change field visit date",
    "جدولة زيارة ميدانية", "تغيير موعد الزيارة",
  ],
  "entitlement_approval.decide": [
    "approve entitlement exception", "reject entitlement request",
    "الموافقة على طلب الاستحقاق", "رفض طلب الاستحقاق",
  ],
};

const capabilitiesByPermission = new Map<string, string[]>();
for (const { permission, capability, module } of Object.values(permissionRegistry)) {
  const labels = capabilitiesByPermission.get(permission) ?? [];
  capabilitiesByPermission.set(permission, [...labels, capability, module]);
}

export function actionLabel(code: string): string | undefined {
  return capabilitiesByPermission.get(code)?.[0];
}

function normalize(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ـ/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const fillerWords = new Set(["a", "an", "the", "to", "on", "for", "can", "i", "how", "do"]);

function wordStem(word: string): string {
  return /^[a-z]{4,}s$/.test(word) ? word.slice(0, -1) : word;
}

export function searchPermissionActions<T extends PermissionSearchEntry>(permissions: T[], input: string): T[] {
  const query = normalize(input);
  const words = query.split(" ").filter(word => word && !fillerWords.has(word)).map(wordStem);
  const compare = (a: T, b: T) => a.module.localeCompare(b.module) || a.code.localeCompare(b.code);
  if (!words.length) return [...permissions].sort(compare);

  return permissions.flatMap(permission => {
    const code = normalize(permission.code);
    const review = reviewedPermissionUsage[permission.code];
    const actions = [
      ...(capabilitiesByPermission.get(permission.code) ?? []),
      ...(aliases[permission.code] ?? []),
      ...(review ? [review.allows, ...review.locations] : []),
    ].map(normalize);
    const description = normalize(permission.description);
    const vocabulary = new Set([code, description, normalize(permission.module), ...actions].join(" ").split(" ").map(wordStem));
    if (!words.every(word => [...vocabulary].some(candidate => candidate.startsWith(word)))) return [];
    const score = code === query ? 4
      : actions.some(action => action === query) ? 3
      : actions.some(action => action.includes(query)) ? 2
      : description.includes(query) || code.includes(query) ? 1 : 0;
    return [{ permission, score }];
  }).sort((a, b) => b.score - a.score || compare(a.permission, b.permission))
    .map(result => result.permission);
}
