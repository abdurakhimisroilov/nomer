// Phone number helpers. Numbers are 9-digit strings: 2-digit operator code +
// 7-digit subscriber number (the +998 country code is never stored).

export const OPERATORS: Record<string, string> = {
  "90": "Beeline",
  "91": "Beeline",
  "93": "Ucell",
  "94": "Ucell",
  "50": "Ucell",
  "95": "Uzmobile",
  "99": "Uzmobile",
  "77": "Uzmobile",
  "97": "Mobiuz",
  "88": "Mobiuz",
  "87": "Mobiuz",
  "33": "Humans",
  "98": "Perfectum",
};

export const OPERATOR_NAMES = Array.from(new Set(Object.values(OPERATORS)));
export const PREFIXES = Object.keys(OPERATORS).sort();

/** Accepts "+998 95 732 44 44", "998957324444", "957324444" … returns 9 digits or null. */
export function normalizeNumber(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("998")) d = d.slice(3);
  if (d.length !== 9) return null;
  return d;
}

export function operatorFor(number: string): string {
  return OPERATORS[number.slice(0, 2)] ?? "—";
}

/** +998 95 732 44 44 */
export function formatNumber(number: string): string {
  if (!/^\d{9}$/.test(number)) return number;
  return `+998 ${number.slice(0, 2)} ${number.slice(2, 5)} ${number.slice(5, 7)} ${number.slice(7, 9)}`;
}

/** Digit groups used by the large number display: ["95", "732", "44", "44"] */
export function numberGroups(number: string): string[] {
  return [number.slice(0, 2), number.slice(2, 5), number.slice(5, 7), number.slice(7, 9)];
}

export const PATTERN_KEYS = [
  "tail7",
  "tail6",
  "tail5",
  "tail4",
  "tail3",
  "mirror",
  "abab",
  "aabb",
  "sequence",
  "round",
] as const;
export type PatternKey = (typeof PATTERN_KEYS)[number];

function tailRun(s: string): number {
  let n = 1;
  for (let i = s.length - 2; i >= 0 && s[i] === s[s.length - 1]; i--) n++;
  return n;
}

/** Pattern tags derived from the subscriber part (last 7 digits). */
export function detectPatterns(number: string): PatternKey[] {
  const sub = number.slice(2);
  const tags: PatternKey[] = [];
  const run = tailRun(sub);
  if (run >= 7) tags.push("tail7");
  else if (run === 6) tags.push("tail6");
  else if (run === 5) tags.push("tail5");
  else if (run === 4) tags.push("tail4");
  else if (run === 3) tags.push("tail3");

  const last4 = sub.slice(-4);
  const last6 = sub.slice(-6);
  const isPal = (s: string) => s === s.split("").reverse().join("");
  const distinct = (s: string) => new Set(s).size;
  if ((isPal(sub) || (isPal(last6) && distinct(last6) > 1) || (isPal(last4) && distinct(last4) > 1)) && run < 4)
    tags.push("mirror");
  if (last4[0] === last4[2] && last4[1] === last4[3] && last4[0] !== last4[1]) tags.push("abab");
  if (last4[0] === last4[1] && last4[2] === last4[3] && last4[0] !== last4[2]) tags.push("aabb");

  const digits = last4.split("").map(Number);
  const up = digits.every((d, i) => i === 0 || d === digits[i - 1] + 1);
  const down = digits.every((d, i) => i === 0 || d === digits[i - 1] - 1);
  if (up || down) tags.push("sequence");
  if (/000$/.test(sub) && run < 4) tags.push("round");
  return tags;
}

/** How many trailing digits to highlight in gold in the number display. */
export function highlightLength(number: string): number {
  const sub = number.slice(2);
  const run = tailRun(sub);
  if (run >= 3) return run;
  const p = detectPatterns(number);
  if (p.includes("abab") || p.includes("aabb") || p.includes("sequence") || p.includes("mirror")) return 4;
  return 0;
}

/** Suggested category slug for a newly added number. */
export function suggestCategory(number: string): string {
  const p = detectPatterns(number);
  if (p.some((t) => t.startsWith("tail"))) return "repeating";
  if (p.includes("mirror")) return "mirror";
  return "combination";
}

/**
 * Turns a user search like "4444", "+998 95 732", "95***4444" or "*44*44" into
 * either a plain digit string (substring search) or a safe POSIX regex built only
 * from digits and "." (mask search). Returns null for empty input.
 */
export function parseSearch(q: string): { kind: "digits"; value: string } | { kind: "regex"; value: string } | null {
  const trimmed = q.trim();
  let s = trimmed.replace(/[\s\-()+]/g, "").toLowerCase();
  // strip the country code when it is clearly one: "+998…", "998 …" or more than 9 digits
  if (s.startsWith("998") && (trimmed.startsWith("+") || /^998[\s-]/.test(trimmed) || s.length > 9)) s = s.slice(3);
  s = s.replace(/[x?]/g, "*").replace(/[^0-9*]/g, "").slice(0, 12);
  if (!s || /^\*+$/.test(s)) return null;
  if (!s.includes("*")) return { kind: "digits", value: s };
  const body = s.replace(/\*/g, ".");
  // a full 9-character mask is anchored; shorter masks match anywhere
  return { kind: "regex", value: body.length === 9 ? `^${body}$` : body };
}
