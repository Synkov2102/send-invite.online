# Карта кодовой базы (навигационная, не правила)

> Правила и конвенции — в `AGENTS.md`. Этот файл — только карта директорий и точек входа. Структура могла измениться — при сомнении сверяйтесь с файловым деревом.

Обновлено: 2026-11-11.

## Монорепо (npm workspaces)

```
frontend/          Next.js 16 / React 19 — App Router
backend/           NestJS 11 API
packages/shared/   @invite/shared — Zod-схемы, типы, каталог шаблонов
docs/              проектная документация и промпты
.cursor/rules/     краткие правила по областям
```

Требуется Node.js 24 (`.nvmrc`). Корневые скрипты: `dev:frontend` (:3000), `dev:backend` (:3001), `build`, `lint`, `test:backend`, `test:frontend`, `test:templates`. Собираемый `packages/shared/dist` в Git не хранится.

## backend/src (NestJS, prefix `/api`)

| Модуль                     | Содержимое                                                      |
| -------------------------- | --------------------------------------------------------------- |
| `app.module.ts`, `main.ts` | сборка приложения, CORS, throttling, request logging            |
| `health.controller.ts`     | `GET /api/health`: readiness с `ping` MongoDB                   |
| `auth/`                    | Yandex OAuth + PKCE, пользователи и хешированные сессии         |
| `sites/`                   | сайты, владельцы, RSVP, Excel, публичные медиа и каталог музыки |
| `payments/`                | Robokassa, заказы, промокоды, партнёрская статистика, reconcile |
| `articles/`                | статьи блога, Markdown и изображения                            |
| `mail/`                    | SMTP и письмо об оплаченном заказе                              |
| `database/`                | lazy MongoDB connection                                         |
| `storage/`                 | S3-compatible object storage                                    |
| `logging/`, `logs/`        | HTTP request ID, консольные и Mongo-логи с TTL                  |
| `scripts/`                 | миграции и очистка медиа                                        |

Тесты Jest colocated: `**/*.spec.ts`; Mongo/S3/Robokassa/SMTP мокаются. Платёжные моки — `payments/test/mongo-collection.mock.ts`.

## frontend/src

### `app/` — App Router

- `page.tsx` — лендинг; `layout.tsx`, SEO, sitemap и manifest.
- `editor/`, `dashboard/`, `dashboard/partner/` — редактор и кабинет.
- `invite/sites/[id]/` — публичное приглашение и social image.
- `templates/`, `templates/capture/[id]/` — каталог и рендер для проверок.
- `blog/` — список и страница статьи.
- `health/route.ts` — `GET /health` для контейнерного healthcheck.
- `api/` — auth, checkout, Robokassa и специальные BFF handlers; остальные `/api/*` проксируются в Nest через `next.config.ts`.
- `auth/`, `contacts/`, `offer/`, `payment*/`, `privacy/`, `how-it-works/` — сервисные страницы.

### `lib/`

Серверные API/auth/payments (`server-only`), типы и нормализация приглашения, шаблоны и палитры, дата/карта/SEO, клиентские обёртки `lib/api/`.

### `editor/`

Корневой shell — `invitation-builder/`; композиция — `use-invitation-builder.ts`; отдельные hooks для состояния, навигации, промокода и публикации. Локальный черновик — `editor-draft.ts`.

- `steps/` — content, design, guests, media, publish, schedule; папка на шаг.
- `components/` — переиспользуемые поля, sidebar, preview, музыка и оплата; папка на компонент.
- Стили — только colocated CSS Modules.

### `invitation-templates/`

Движки: `alpine`, `aqua`, `chapter`, `chrome`, `cinema`, `clarity`, `crimson`, `editorial`, `electric`, `lace`, `manor`, `memoir`, `minimal`, `petal`, `ribbon`, `scribble`, `silk`, `skazka`, `sol`, `terra`, `velvet`, `villa`, `voyage`. Общие компоненты — `components/`, регистрация — `registry.ts`.

Каталог и пресеты — `packages/shared/src/invite-template-catalog.ts`. Браузерные layout-проверки — `frontend/tests/template-layout.test.mjs`.

### `components/`, `styles/`

Продуктовые страницы, dashboard, карточки шаблонов и глобальные продуктовые листы. Стили редактора сюда не складывать.

## packages/shared/src

```
index.ts                     публичный barrel-export
invite-availability.ts       дата и срок доступа: событие + 10 дней по МСК
invite-state.ts              типы InviteState
invite-site-types.ts         типы сайта/payload
invite-template-catalog.ts   каталог шаблонов и пресетов
invite-templates.ts          хелперы шаблонов
field-limits.ts              источник правды по лимитам
invite-field-limits.ts       реэкспорт лимитов
commerce.ts, promo.ts        коммерция и промокоды
article-markdown.ts          Markdown блога
schemas/                     Zod-схемы и runtime validators
```

Runtime-валидация — через Zod. Схемы импортируют только `field-limits.ts`, чтобы избежать циклов. После изменений: `npm run build --workspace @invite/shared`.

## Точки входа

| Задача                    | Начать с                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------- |
| Поле редактора            | `frontend/src/editor/`, `packages/shared/src/schemas/invite-state.schema.ts`       |
| Новый шаблон              | `frontend/src/invitation-templates/`, `invite-template-catalog.ts`                 |
| Платежи                   | `backend/src/payments/`, `frontend/src/app/api/payments/`                          |
| Промокоды/партнёры        | `backend/src/payments/promo*`, `partner*`, `packages/shared/src/promo.ts`          |
| Auth                      | `backend/src/auth/`, `frontend/src/app/api/auth/`                                  |
| Медиа                     | `backend/src/storage/`, `backend/src/sites/*media*`                                |
| Публикация и срок доступа | `backend/src/sites/sites.service.ts`, `packages/shared/src/invite-availability.ts` |
| Блог                      | `backend/src/articles/`, `frontend/src/app/blog/`, `docs/seo-articles.md`          |
| Деплой                    | `.github/workflows/`, `docker-compose.*.yml`, `DEPLOYMENT.md`                      |
