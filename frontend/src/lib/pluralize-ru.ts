/** Формы для 1 / 2–4 / 5+ (шаблон, шаблона, шаблонов), включая 21, 22, 25… */
export function pluralizeRu(count: number, [one, few, many]: readonly [string, string, string]) {
  const rule = new Intl.PluralRules("ru").select(count);
  return rule === "one" ? one : rule === "few" ? few : many;
}
