import type { CSSProperties } from "react";

/**
 * Длина самого длинного неразрывного слова в именах (`--name-letters`). По ней шаблон
 * уменьшает кегль, чтобы «Константин» не рвался посреди слова и не уходил за край:
 * `font-size: min(1em, 100cqw / (var(--name-letters) * ширина буквы в em))`.
 * Неразрывный пробел склеивает слова, дефис — место переноса. Заглавные после первой
 * буквы шире строчных; шаблонам с text-transform: uppercase вес не нужен.
 */
export function getNameFitStyle(names: string[], capitalWeight = 0.4): CSSProperties {
  const words = names.join(" ").match(/[^ \t\r\n-]+-?/g) ?? [];
  const letters = Math.max(
    1,
    ...words.map(
      (word) => word.length + (word.slice(1).match(/\p{Lu}/gu)?.length ?? 0) * capitalWeight,
    ),
  );

  return { "--name-letters": letters } as CSSProperties;
}
