import type { CSSProperties } from "react";
import type { CoverType } from "@/lib/invite-templates";
import type {
  InviteRsvpQuestion,
  InviteScheduleItem,
  InviteState,
} from "@/lib/invite-state";
import type { InviteSitePalette } from "@/lib/invite-site-types";
import type { InviteVars } from "@/lib/invite-theme";

export type InviteTemplateSectionId =
  | "hero"
  | "greeting"
  | "when"
  | "where"
  | "program"
  | "dress-code"
  | "group-chat"
  | "additional-info"
  | "rsvp"
  | "closing";

export type InviteFieldKind =
  | "string"
  | "date"
  | "time"
  | "boolean"
  | "hex-list"
  | "schedule"
  | "rsvp-questions"
  | "url"
  | "palette-id"
  | "ring-metal";

export type InviteTemplateFieldMeta = {
  /** Ключ в `InviteState`. */
  key: keyof InviteState;
  /** Логическая секция приглашения. */
  section: InviteTemplateSectionId;
  kind: InviteFieldKind;
  /** Подпись в редакторе. */
  label: string;
  /** Как поле используется в шаблоне. */
  usage: string;
  required: boolean;
  /** Ограничения редактора / валидации. */
  constraints?: string;
};

export type InviteTemplateSectionMeta = {
  id: InviteTemplateSectionId;
  title: string;
  description: string;
  /** Можно скрыть секцию целиком (например RSVP). */
  optional: boolean;
};

export const inviteTemplateSections: InviteTemplateSectionMeta[] = [
  {
    id: "hero",
    title: "Обложка",
    description: "Имена пары, дата и визуальный cover (фото, 3D-кольца или анимация).",
    optional: false,
  },
  {
    id: "greeting",
    title: "Приветствие",
    description: "Короткий текст-приглашение для гостей.",
    optional: false,
  },
  {
    id: "when",
    title: "Когда",
    description: "Дата, время начала и мини-календарь недели вокруг события.",
    optional: false,
  },
  {
    id: "where",
    title: "Где",
    description: "Площадка, адрес, город и фото локации.",
    optional: false,
  },
  {
    id: "program",
    title: "Программа",
    description: "Таймлайн дня: время, название и описание этапов.",
    optional: true,
  },
  {
    id: "dress-code",
    title: "Дресс-код",
    description: "Текст рекомендаций и палитра цветов для образов гостей.",
    optional: true,
  },
  {
    id: "group-chat",
    title: "Общий чат",
    description: "Опциональная ссылка на общий чат гостей (Telegram, WhatsApp и т.п.).",
    optional: true,
  },
  {
    id: "additional-info",
    title: "Дополнительная информация",
    description: "Опциональный свободный абзац с любой важной информацией для гостей.",
    optional: true,
  },
  {
    id: "rsvp",
    title: "RSVP",
    description: "Анкета гостя с дедлайном и настраиваемыми вопросами.",
    optional: true,
  },
  {
    id: "closing",
    title: "Финал",
    description: "Заключительный блок с портретом и повтором имён пары.",
    optional: false,
  },
];

export const inviteContentFields: InviteTemplateFieldMeta[] = [
  {
    key: "groom",
    section: "hero",
    kind: "string",
    label: "Жених",
    usage: "Имя на обложке, в финале и в `<title>` страницы.",
    required: true,
  },
  {
    key: "bride",
    section: "hero",
    kind: "string",
    label: "Невеста",
    usage: "Имя на обложке, в финале и в `<title>` страницы.",
    required: true,
  },
  {
    key: "date",
    section: "hero",
    kind: "date",
    label: "Дата",
    usage: "ISO `YYYY-MM-DD`. Форматировать через `formatDate`, `formatMonth`, `getCalendarDays`.",
    required: true,
    constraints: "Формат ISO date. Пустая строка → «дата уточняется».",
  },
  {
    key: "lead",
    section: "greeting",
    kind: "string",
    label: "Текст приглашения",
    usage: "Основной абзац после обращения к гостям.",
    required: true,
  },
  {
    key: "time",
    section: "when",
    kind: "time",
    label: "Время начала",
    usage: "Строка `HH:MM`, показывается как есть.",
    required: true,
  },
  {
    key: "venue",
    section: "where",
    kind: "string",
    label: "Площадка",
    usage: "Название места проведения.",
    required: true,
  },
  {
    key: "address",
    section: "where",
    kind: "string",
    label: "Адрес",
    usage: "Улица / ориентир. Часто выводится вместе с городом.",
    required: true,
  },
  {
    key: "city",
    section: "where",
    kind: "string",
    label: "Город",
    usage: "Город или регион.",
    required: true,
  },
  {
    key: "showSchedule",
    section: "program",
    kind: "boolean",
    label: "Показывать программу дня",
    usage: "Если `false`, секцию программы не рендерить.",
    required: true,
  },
  {
    key: "schedule",
    section: "program",
    kind: "schedule",
    label: "Программа дня",
    usage: "Массив `{ time, title, description }`. Минимум 1, максимум 10 пунктов.",
    required: true,
    constraints:
      "1–10 элементов. `description` может не отображаться в компактных шаблонах. Имеет смысл только при `showSchedule === true`.",
  },
  {
    key: "showDressCode",
    section: "dress-code",
    kind: "boolean",
    label: "Показывать дресс-код",
    usage: "Если `false`, секцию дресс-кода не рендерить.",
    required: true,
  },
  {
    key: "dressCode",
    section: "dress-code",
    kind: "string",
    label: "Текст дресс-кода",
    usage: "Передать в `<InvitationDressCodeBlock text={...} />`.",
    required: true,
    constraints: "Имеет смысл только при `showDressCode === true`.",
  },
  {
    key: "dressCodeColors",
    section: "dress-code",
    kind: "hex-list",
    label: "Цвета дресс-кода",
    usage: "Массив `#RRGGBB`. Передать в `<InvitationDressCodeBlock colors={...} />`.",
    required: true,
    constraints: "1–8 цветов. Имеет смысл только при `showDressCode === true`.",
  },
  {
    key: "showGroupChat",
    section: "group-chat",
    kind: "boolean",
    label: "Показывать общий чат",
    usage: "Если `false`, секцию чата не рендерить.",
    required: true,
  },
  {
    key: "groupChatUrl",
    section: "group-chat",
    kind: "string",
    label: "Ссылка на чат",
    usage: "Передать в `<InvitationGroupChatBlock url={...} />`.",
    required: false,
    constraints: "Имеет смысл только при `showGroupChat === true`. HTTP(S) URL.",
  },
  {
    key: "groupChatText",
    section: "group-chat",
    kind: "string",
    label: "Текст к чату",
    usage: "Короткий абзац над кнопкой. Можно пустым.",
    required: false,
  },
  {
    key: "showAdditionalInfo",
    section: "additional-info",
    kind: "boolean",
    label: "Показывать доп. информацию",
    usage: "Если `false`, секцию не рендерить.",
    required: true,
  },
  {
    key: "additionalInfo",
    section: "additional-info",
    kind: "string",
    label: "Дополнительная информация",
    usage: "Передать в `<InvitationAdditionalInfoBlock text={...} show={...} />`.",
    required: false,
    constraints: "Имеет смысл только при `showAdditionalInfo === true`.",
  },
  {
    key: "showRsvp",
    section: "rsvp",
    kind: "boolean",
    label: "Показывать RSVP",
    usage: "Если `false`, секцию RSVP не рендерить.",
    required: true,
  },
  {
    key: "rsvpDate",
    section: "rsvp",
    kind: "date",
    label: "Дедлайн RSVP",
    usage: "ISO date. Форматировать через `formatDate`.",
    required: false,
    constraints: "Имеет смысл только при `showRsvp === true`.",
  },
  {
    key: "rsvpText",
    section: "rsvp",
    kind: "string",
    label: "Текст RSVP",
    usage: "Вводный абзац анкеты.",
    required: false,
  },
  {
    key: "rsvpQuestions",
    section: "rsvp",
    kind: "rsvp-questions",
    label: "Вопросы RSVP",
    usage: "Массив `{ title, type: 'single' | 'multiple', options: string[] }`.",
    required: false,
    constraints: "0–8 вопросов. Каждый вопрос — минимум 2 варианта ответа.",
  },
  {
    key: "coverImageUrl",
    section: "hero",
    kind: "url",
    label: "Фото обложки",
    usage: "URL или `/api/sites/:id/images/cover`. Fallback: `inviteImages.cover`.",
    required: false,
  },
  {
    key: "portraitImageUrl",
    section: "closing",
    kind: "url",
    label: "Финальное фото",
    usage: "URL или `/api/sites/:id/images/portrait`. Fallback: `inviteImages.portrait`.",
    required: false,
  },
  {
    key: "venueImageUrl",
    section: "where",
    kind: "url",
    label: "Фото локации",
    usage: "URL или `/api/sites/:id/images/venue`. Fallback: `inviteImages.venue`.",
    required: false,
  },
  {
    key: "musicEnabled",
    section: "hero",
    kind: "boolean",
    label: "Фоновая музыка",
    usage: "Управляет `<InvitationMusicPlayer enabled={...} />`.",
    required: true,
  },
  {
    key: "musicTitle",
    section: "hero",
    kind: "string",
    label: "Название трека",
    usage: "Подпись в плеере.",
    required: false,
  },
  {
    key: "musicUrl",
    section: "hero",
    kind: "url",
    label: "URL музыки",
    usage:
      "Каталог: `/api/catalog-music/{id}`; своя загрузка: `/api/sites/:id/music` или HTTPS.",
    required: false,
  },
  {
    key: "ringMetal",
    section: "hero",
    kind: "ring-metal",
    label: "Оттенок колец",
    usage: "Строка `0`–`100`. Передаётся в `createRingColor()` для coverType `rings`.",
    required: false,
    constraints: "Только для шаблонов с 3D-кольцами.",
  },
  {
    key: "paletteId",
    section: "hero",
    kind: "palette-id",
    label: "Палитра",
    usage: "ID пресета в редакторе. В шаблон приходят готовые CSS-переменные через `inviteVars`.",
    required: true,
  },
];

export type InviteCalendarDay = {
  day: number;
  label: string;
  selected: boolean;
};

/** Данные, которые пользователь редактирует в конструкторе. */
export type InviteUserContent = InviteState;

/** Тема, которую шаблон получает через CSS custom properties. */
export type InviteTemplateTheme = InviteVars;

export type InviteTemplateMedia = {
  coverImage: string;
  portraitImage: string;
  venueImage: string;
};

export type InviteTemplateRuntime = {
  calendarDays: InviteCalendarDay[];
  ringColor: string;
};

/** Минимальный контракт props для React-шаблона приглашения. */
export type InviteTemplateProps = {
  invite: InviteUserContent;
  inviteVars: InviteTemplateTheme;
};

/** Расширение для шаблонов с обложкой-кольцами или фото-слотами. */
export type InviteTemplateWithMediaProps = InviteTemplateProps &
  InviteTemplateMedia &
  InviteTemplateRuntime & {
    coverType: CoverType;
  };

export type InviteSharedComponentVariant = "alpine" | "aqua" | "vanilla";

export const inviteCssVarContract: Array<{
  cssVar: keyof InviteVars;
  paletteKey: keyof InviteSitePalette;
  role: string;
}> = [
  { cssVar: "--invite-bg", paletteKey: "background", role: "Фон страницы" },
  { cssVar: "--invite-surface", paletteKey: "surface", role: "Карточки и панели" },
  { cssVar: "--invite-ink", paletteKey: "ink", role: "Основной текст" },
  { cssVar: "--invite-photo-text", paletteKey: "photoText", role: "Текст поверх фото" },
  { cssVar: "--invite-muted", paletteKey: "muted", role: "Вторичный текст" },
  { cssVar: "--invite-accent", paletteKey: "accent", role: "Акценты, иконки, CTA" },
  { cssVar: "--invite-line", paletteKey: "line", role: "Разделители, рамки" },
  { cssVar: "--invite-veil", paletteKey: "veil", role: "Полупрозрачные подложки" },
];

export const inviteSharedComponentsContract = {
  dressCode: {
    importPath: "@/invitation-templates/components",
    component: "InvitationDressCodeBlock",
    props: ["text", "colors", "variant?"],
    variants: ["alpine", "aqua", "vanilla"] as InviteSharedComponentVariant[],
    renderWhen: "invite.showDressCode === true",
  },
  groupChat: {
    importPath: "@/invitation-templates/components",
    component: "InvitationGroupChatBlock",
    props: ["show", "url", "text", "variant?"],
    variants: ["alpine", "aqua", "vanilla"] as InviteSharedComponentVariant[],
    renderWhen: "invite.showGroupChat === true",
  },
  additionalInfo: {
    importPath: "@/invitation-templates/components",
    component: "InvitationAdditionalInfoBlock",
    props: ["show", "text", "variant?"],
    variants: ["alpine", "aqua", "vanilla"] as InviteSharedComponentVariant[],
    renderWhen: "invite.showAdditionalInfo === true",
  },
  rsvp: {
    importPath: "@/invitation-templates/components",
    component: "InvitationRsvpForm",
    props: ["rsvpDate", "questions", "variant?"],
    variants: ["alpine", "aqua", "vanilla"] as InviteSharedComponentVariant[],
    renderWhen: "invite.showRsvp === true",
  },
  music: {
    importPath: "@/invitation-templates/components",
    component: "InvitationMusicPlayer",
    props: ["enabled", "title", "url"],
    renderWhen: "invite.musicEnabled === true",
  },
} as const;

export const inviteDateHelpersContract = {
  importPath: "@/lib/invite-date",
  functions: {
    formatDate: "14 сентября 2026 г.",
    formatMonth: "СЕНТЯБРЬ",
    getCalendarDays: "7 дней вокруг даты (±3), поле selected для дня события",
  },
} as const;

export const invitePaletteContract = {
  catalog: "frontend/src/lib/invite-palette-catalog.ts — глобальный каталог preset-палитр",
  templatePalettes:
    "frontend/src/lib/template-palettes.ts — recommendedPaletteIds шаблона → список для редактора",
  theme: "frontend/src/lib/invite-theme.ts — CSS-переменные и утилиты цвета",
} as const;

export const inviteTemplateFileContract = {
  directory: "frontend/src/invitation-templates/<slug>/",
  files: ["template.tsx", "template.module.css?", "index.ts"],
  indexExport: "export { default as <Name>Template } from './template';",
  registration: [
    "Добавить запись в `defaultInviteTemplates` (`frontend/src/lib/invite-templates.ts`) с `recommendedPaletteIds`.",
    "Подключить рендер в `invitation-builder.tsx` и `published-invite-site.tsx`.",
  ],
} as const;

function renderTypeScriptInviteState(): string {
  return `export type InviteScheduleItem = {
  description: string;
  time: string;
  title: string;
};

export type InviteRsvpQuestion = {
  options: string[];
  title: string;
  type: "multiple" | "single";
};

export type InviteState = {
  additionalInfo: string;
  bride: string;
  groom: string;
  date: string;
  time: string;
  city: string;
  venue: string;
  address: string;
  lead: string;
  dressCode: string;
  dressCodeColors: string[];
  groupChatText: string;
  groupChatUrl: string;
  schedule: InviteScheduleItem[];
  showAdditionalInfo: boolean;
  showDressCode: boolean;
  showGroupChat: boolean;
  showRsvp: boolean;
  showSchedule: boolean;
  rsvpDate: string;
  rsvpText: string;
  rsvpQuestions: InviteRsvpQuestion[];
  paletteId: string;
  ringMetal: string;
  musicEnabled: boolean;
  musicTitle: string;
  musicUrl: string;
  coverImageUrl: string;
  portraitImageUrl: string;
  venueImageUrl: string;
};`;
}

function renderCssVarsTable(): string {
  return inviteCssVarContract
    .map((item) => `- \`${item.cssVar}\` ← palette.${item.paletteKey} — ${item.role}`)
    .join("\n");
}

function renderFieldsTable(): string {
  return inviteContentFields
    .map((field) => {
      const req = field.required ? "да" : "нет";
      const constraints = field.constraints ? ` (${field.constraints})` : "";
      return `- \`${field.key}\` [${field.section}] — ${field.label}. ${field.usage}${constraints}. Обязательно: ${req}.`;
    })
    .join("\n");
}

function renderSectionsList(): string {
  return inviteTemplateSections
    .map((section) => {
      const opt = section.optional ? "опциональная" : "обязательная";
      return `### ${section.title} (\`${section.id}\`, ${opt})\n${section.description}`;
    })
    .join("\n\n");
}

/** Промпт для LLM: сгенерировать новый визуальный шаблон приглашения. */
export function buildInviteTemplateGenerationPrompt(options?: {
  templateName?: string;
  coverType?: CoverType;
  visualDirection?: string;
}): string {
  const templateName = options?.templateName ?? "<название шаблона>";
  const coverType = options?.coverType ?? "arch";
  const visualDirection =
    options?.visualDirection ??
    "Современное свадебное приглашение на русском языке, mobile-first, спокойная типографика.";

  return `# Задача: сгенерировать шаблон свадебного приглашения

Ты создаёшь React-компонент шаблона для платформы **Invite**. Шаблон — это только визуальная оболочка: **весь пользовательский контент приходит из props**, его нельзя хардкодить.

## Стек и ограничения

- Next.js App Router, React 19, TypeScript.
- Стили: CSS Modules (\`template.module.css\`) и/или CSS custom properties из \`inviteVars\`.
- Анимации: \`framer-motion\` (как в существующих шаблонах).
- Иконки: \`lucide-react\`.
- Изображения: \`next/image\`; для runtime URL (\`data:\`, \`/api/\`) ставить \`unoptimized\`.
- Язык UI: русский. Локаль дат: \`ru-RU\`.
- Mobile-first, max-width оболочки ~520–640px по центру.
- Не добавляй бэкенд, API routes и изменения в MongoDB.

## Метаданные нового шаблона

- Название: **${templateName}**
- \`coverType\`: **${coverType}** (\`rings\` | \`arch\` | \`wave\`)
- Визуальное направление: ${visualDirection}

## Контракт пользовательских данных (\`invite: InviteState\`)

Пользователь настраивает поля в редакторе. Шаблон обязан отобразить все обязательные секции и корректно обработать опциональные.

\`\`\`ts
${renderTypeScriptInviteState()}
\`\`\`

### Секции приглашения

${renderSectionsList()}

### Поля и использование

${renderFieldsTable()}

## Контракт темы (\`inviteVars: InviteVars\`)

Палитра уже разрешена в CSS-переменные. Применяй их на корневом контейнере:

\`\`\`tsx
<article style={inviteVars}>...</article>
\`\`\`

Доступные переменные:

${renderCssVarsTable()}

Используй \`var(--invite-*)\` в CSS. Не хардкоди hex-цвета, кроме редких декоративных эффектов.

## Общие компоненты (обязательно переиспользовать)

1. **Дресс-код** — \`InvitationDressCodeBlock\` с props \`text\`, \`colors\`, \`variant\`. Рендерить только если \`invite.showDressCode\`.
2. **Общий чат** — \`InvitationGroupChatBlock\` с props \`show\`, \`url\`, \`text\`, \`variant\`. Рендерить только если \`invite.showGroupChat\`.
3. **Доп. информация** — \`InvitationAdditionalInfoBlock\` с props \`show\`, \`text\`, \`variant\`. Рендерить только если \`invite.showAdditionalInfo\`.
4. **RSVP** — шаблон сам рисует заголовок, текст и дедлайн, затем \`InvitationRsvpForm\` с props \`rsvpDate\`, \`questions\`, \`variant\`. Рендерить только если \`invite.showRsvp\`.
5. **Обращение к гостю** — приветствие вроде «Дорогие гости» оборачивай в \`<GuestGreeting>Дорогие гости</GuestGreeting>\` (для заголовка из нескольких частей — проп \`render\`). Если приветствия нет, поставь \`<GuestLeadGreeting />\` в начало абзаца с \`invite.lead\`. По личной ссылке там будет «Дорогая Анна».
6. **Стол гостя** — \`<InvitationGuestSeat />\` сразу после абзаца с \`invite.lead\`. Без пропсов: рендерится сам, только по личной ссылке и когда включена рассадка.
7. **Музыка** — \`InvitationMusicPlayer\` с props \`enabled\`, \`title\`, \`url\`. **Вид плеера единый во всех шаблонах и не настраивается.** Стили лежат в \`frontend/src/styles/invitation-base.module.css\` (\`.invite-music\`, \`.invite-music__toggle\`, \`.invite-music__copy\`) — тёмная плашка с белым текстом поверх любой палитры. Не пиши для него правил \`:global(.published-site--<kind> .invite-music…)\`.

Импорт: \`@/invitation-templates/components\`.

Выбери один \`variant\` (\`alpine\` | \`aqua\` | \`vanilla\`) или добавь стилизацию через CSS Modules вокруг этих блоков.

## Демо-музыка шаблона (обязательно)

У каждого шаблона должен быть **свой уникальный** трек из коллекции — не переиспользуй id, уже занятые другими шаблонами в \`templateMusicTrackIds\`.

1. Выбери подходящий по настроению трек из \`frontend/src/editor/music-tracks.ts\` (\`editorMusicTracks\`) **или** добавь новый (русское короткое \`title\`, Pixabay \`sourceUrl\`, временный \`audioUrl\` на CDN).
2. Если трека ещё нет в S3 — **обязательно загрузить** в бакет:
   \`\`\`bash
   # из корня репо, с VPN (cdn.pixabay.com) и настроенным .env.backend.local
   node frontend/scripts/mirror-catalog-music-to-s3.mjs
   \`\`\`
   Скрипт кладёт файлы в \`catalog-music/{id}.mp3\` и выставляет \`audioUrl: "/api/catalog-music/{id}"\`. Не оставляй прямые ссылки на \`cdn.pixabay.com\` — из РФ они часто недоступны.
3. Пропиши пресет в \`templateMusicTrackIds\` (\`frontend/src/editor/music-tracks.ts\`):
   \`\`\`ts
   "<template-id>": "<track-id>",
   \`\`\`
4. В UI плеера гости видят \`musicTitle\` из пресета — название трека на русском.

## Демо-фото шаблона (обязательно)

У каждого шаблона — **свой комплект из трёх фотографий**. Не переиспользуй файлы другого шаблона: в каталоге они стоят рядом и повтор сразу заметен.

1. Формат — только **\`.webp\`** (никаких jpg/png в \`public/images\`), качество ~82, ширина ≤ 1600 px, вес одного файла ≤ 300 КБ.
2. Именование и расположение — \`frontend/public/images/<template-id>-{cover,portrait,venue}.webp\`:
   - \`cover\` — вертикальная (~4:5), пара на обложке;
   - \`portrait\` — вертикальная (~4:5), финальный блок; если шаблон рисует её ч/б — годится цветной исходник;
   - \`venue\` — горизонтальная (~3:2), площадка/сервировка.
3. Зарегистрируй комплект в \`frontend/src/lib/invite-theme.ts\`:
   \`\`\`ts
   export const <kind>Images = {
     cover: "/images/<template-id>-cover.webp",
     portrait: "/images/<template-id>-portrait.webp",
     venue: "/images/<template-id>-venue.webp",
   } as const;
   \`\`\`
   и добавь \`kind\` в единую карту \`templateImagesByKind\` там же — это единственное место, куда его нужно добавить (потребители — редактор и живой рендерер — берут картинки из неё, TypeScript не даст собраться при пропущенном kind).
4. Скриншоты каталога (\`frontend/public/images/templates/<template-id>/<palette-id>.webp\` + \`<template-id>-mobile.webp\`) снимаются скриптом после того, как фото на месте:
   \`\`\`bash
   node frontend/scripts/build-template-mobile-screenshots.mjs
   \`\`\`

## Вспомогательные данные (передаёт оболочка, не пользователь)

\`\`\`ts
type InviteTemplateWithMediaProps = {
  invite: InviteState;
  inviteVars: InviteVars;
  coverType: CoverType;
  coverImage: string;
  portraitImage: string;
  venueImage: string;
  calendarDays: Array<{ day: number; label: string; selected: boolean }>;
  ringColor: string; // только для coverType === "rings"
};
\`\`\`

- Фото: \`coverImage = invite.coverImageUrl || inviteImages.cover\` (аналогично portrait/venue).
- Даты: \`formatDate\`, \`formatMonth\`, \`getCalendarDays\` из \`@/lib/invite-date\`.
- Кольца: \`createRingColor(invite.ringMetal)\` из \`@/lib/invite-theme\`.

## Структура файлов

\`\`\`
frontend/src/invitation-templates/<slug>/
  template.tsx
  template.module.css   # при необходимости
  index.ts              # export { default as <Name>Template } from "./template"
\`\`\`

После генерации нужно:
1. Добавить объект в \`inviteTemplateCatalog\` (\`packages/shared/src/invite-template-catalog.ts\`) с \`kind\`, \`editorReady\`, русским \`name\`, \`defaultPaletteId\`, \`recommendedPaletteIds\`, скриншотом. Первая палитра в \`recommendedPaletteIds\` = \`defaultPaletteId\`.
2. Для нового \`kind\` — папка \`frontend/src/invitation-templates/<kind>/\` + запись в \`registry.ts\`.
3. Назначить **уникальный** демо-трек в \`templateMusicTrackIds\` и при необходимости залить его в S3 (\`mirror-catalog-music-to-s3.mjs\`).
4. Подготовить **свой** комплект демо-фото в \`.webp\` и зарегистрировать его в \`invite-theme.ts\` (см. «Демо-фото шаблона»).
5. Пересобрать shared: \`npm run build --workspace @invite/shared\`.

## Обязательный чеклист секций

- [ ] Hero: имена, дата, cover согласно \`coverType\`
- [ ] Greeting: \`invite.lead\`, приветствие через \`GuestGreeting\` / \`GuestLeadGreeting\`, после него \`InvitationGuestSeat\`
- [ ] When: дата, время, календарь (\`calendarDays\`)
- [ ] Where: venue, address, city, \`venueImage\`
- [ ] Program: \`invite.schedule\` (time + title; description — по желанию), только если \`showSchedule\`
- [ ] Dress code: shared block, только если \`showDressCode\`
- [ ] Group chat: shared block, только если \`showGroupChat\`
- [ ] Additional info: shared block, только если \`showAdditionalInfo\`
- [ ] RSVP: shared block, только если \`showRsvp\`
- [ ] Closing: \`portraitImage\`, повтор имён
- [ ] Music player снаружи или внутри shell
- [ ] Свой комплект демо-фото \`.webp\` (cover / portrait / venue) в \`public/images\` + запись в \`invite-theme.ts\`

## Что нельзя делать

- Не дублировать логику RSVP/дресс-кода/чата/доп. информации/плеера с нуля, если можно использовать shared components.
- Не перекрашивать музыкальный плеер под палитру шаблона. Он рендерится **вне** \`.shell\`, поэтому переменные \`--<kind>-*\` там не определены, а частичный оверрайд (перекрасили фон плашки, но не иконку и подпись) даёт белое на белом. Вид плеера — общий для всех шаблонов, менять его можно только в \`invitation-base.module.css\` сразу для всех.
- Не читать \`paletteId\` напрямую — только \`inviteVars\`.
- Не предполагать фиксированную длину \`schedule\` или \`rsvpQuestions\`.
- Не ломать доступность: alt у изображений, семантические \`section\`, читаемый контраст.

## Формат ответа

1. Краткое описание визуальной концепции (3–5 предложений).
2. Полный код \`template.tsx\`.
3. Полный код \`template.module.css\` (если нужен).
4. \`index.ts\`.
5. JSON-запись для \`defaultInviteTemplates\`.
6. Diff-фрагменты для регистрации в builder и published view.

Генерируй production-ready код без плейсхолдеров вроде \`// TODO\`.`;
}

/** Короткая версия промпта для вставки в чат. */
export function buildInviteTemplateGenerationPromptShort(): string {
  return buildInviteTemplateGenerationPrompt();
}

export type InviteTemplateContractSnapshot = {
  sections: InviteTemplateSectionMeta[];
  fields: InviteTemplateFieldMeta[];
  cssVars: typeof inviteCssVarContract;
  sharedComponents: typeof inviteSharedComponentsContract;
  inviteStateType: {
    scheduleItem: InviteScheduleItem;
    rsvpQuestion: InviteRsvpQuestion;
    state: InviteState;
  };
  templateProps: InviteTemplateProps;
  theme: InviteTemplateTheme;
};

export function getInviteTemplateContractSnapshot(): InviteTemplateContractSnapshot {
  return {
    sections: inviteTemplateSections,
    fields: inviteContentFields,
    cssVars: inviteCssVarContract,
    sharedComponents: inviteSharedComponentsContract,
    inviteStateType: {
      scheduleItem: { description: "", time: "16:30", title: "Сбор гостей" },
      rsvpQuestion: {
        title: "Сможете ли вы присутствовать?",
        type: "single",
        options: ["Да", "Нет"],
      },
      state: {} as InviteState,
    },
    templateProps: {
      invite: {} as InviteState,
      inviteVars: {} as InviteVars & CSSProperties,
    },
    theme: {} as InviteVars,
  };
}
