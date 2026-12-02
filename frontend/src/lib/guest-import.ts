import type { InviteGuestInput, InviteGuestSalutation } from "@/lib/invite-guest-types";
import { INVITE_GUEST_LIMITS } from "@/lib/invite-guest-types";

// Male names, diminutives and kinship words ending in «а/я» that the ending
// heuristic would read as female («Папа», «Лёша», «Дедушка»…).
const maleNamesEndingInA = new Set([
  "батя",
  "боря",
  "ваня",
  "вася",
  "витя",
  "вова",
  "гена",
  "гоша",
  "гриша",
  "даня",
  "деда",
  "дедуля",
  "дедушка",
  "дима",
  "дядя",
  "дядюшка",
  "егорка",
  "женя",
  "илья",
  "кеша",
  "коля",
  "костя",
  "кузьма",
  "лёва",
  "лева",
  "лёня",
  "леня",
  "лёша",
  "леша",
  "миша",
  "митя",
  "никита",
  "папа",
  "папочка",
  "паша",
  "петя",
  "рома",
  "савва",
  "саня",
  "саша",
  "сеня",
  "серёжа",
  "сережа",
  "слава",
  "сёма",
  "сема",
  "стёпа",
  "степа",
  "тёма",
  "тема",
  "толя",
  "федя",
  "фома",
  "шура",
  "юра",
  "яша",
]);

/** Best guess only: the owner can always change the salutation per guest. */
export function guessSalutation(names: string[]): InviteGuestSalutation {
  if (names.length !== 1) {
    return "Дорогие";
  }

  const firstWord = names[0].trim().split(/\s+/)[0]?.toLowerCase() ?? "";

  if (firstWord === "семья") {
    return "Дорогие";
  }

  return /[ая]$/.test(firstWord) && !maleNamesEndingInA.has(firstWord) ? "Дорогая" : "Дорогой";
}

/**
 * One invitation per line: «Анна и Сергей», «Ольга, Игорь, Маша», «Олег +1».
 * `+N` adds unnamed seats for companions the couple does not know by name.
 */
// «+2»: unnamed companions; names are split on commas, «и» and «+».
const COMPANIONS = /\+\s*(\d+)/g;
const NAME_SEPARATOR = /\s*,\s*|\s+и\s+|\s*\+\s*/i;

function countCompanions(text: string) {
  return [...text.matchAll(COMPANIONS)].reduce((total, match) => total + Number(match[1]), 0);
}

function splitNames(text: string) {
  return text
    .replace(COMPANIONS, "")
    .split(NAME_SEPARATOR)
    .map((name) => name.trim())
    .filter(Boolean);
}

export function parseGuestLine(line: string): InviteGuestInput | null {
  const companions = countCompanions(line);
  const displayName = line
    .replace(COMPANIONS, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, INVITE_GUEST_LIMITS.displayName);

  if (!displayName) {
    return null;
  }

  const names = splitNames(displayName);
  // Capped first: a typo like «+100000000» must not build a huge array on each keystroke.
  const unnamed = Math.max(0, Math.min(companions, INVITE_GUEST_LIMITS.peopleMax - names.length));
  const people = [...names, ...Array.from({ length: unnamed }, () => "")]
    .slice(0, INVITE_GUEST_LIMITS.peopleMax)
    .map((name) => ({ name: name.slice(0, INVITE_GUEST_LIMITS.personName) }));

  return {
    displayName,
    group: "",
    note: "",
    people,
    salutation: guessSalutation(names),
  };
}

export function parseGuestList(text: string) {
  return text
    .split(/\r?\n/)
    .map(parseGuestLine)
    .filter((guest): guest is InviteGuestInput => guest !== null);
}
