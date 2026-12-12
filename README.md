# Sebbia Vue

Тестовое задание Sebbia по разработке новостного приложения на Vue.

[Открыть Sebbia Times на GitHub Pages](https://lightsout1993.github.io/sebbia-vue/)

[Условия задания и документация API](https://testtask.sebbia.com/swagger-ui.html#/news-controller)

## Разработка

Локально и в CI используется Node.js 24.22.1. Если установлен nvm, команда `nvm install` выберет версию из `.nvmrc`. Версия pnpm закреплена в поле `packageManager` файла `package.json`.

```sh
cp .env.example .env
pnpm install --frozen-lockfile
pnpm dev
```

Переменная `VITE_API_BASE_URL` в `.env` задаёт базовый адрес API вместе с префиксом версии. CI использует адрес из `.env.example`.

| Команда                             | Назначение                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                         | Проверить код и архитектуру. Oxlint выполняет анализ типов, Steiger проверяет границы FSD. Любое предупреждение завершает проверку ошибкой. |
| `pnpm format` / `pnpm format:check` | Отформатировать проект или проверить форматирование через Oxfmt.                                                                            |
| `pnpm type-check`                   | Проверить TypeScript и шаблоны Vue через vue-tsc.                                                                                           |
| `pnpm test`                         | Запустить тесты Vitest.                                                                                                                     |
| `pnpm test:e2e`                     | Собрать приложение и запустить браузерные тесты Playwright.                                                                                 |
| `pnpm build` / `pnpm preview`       | Собрать приложение в `dist/` или открыть собранную версию.                                                                                  |

### Браузерные тесты

Перед первым запуском установите Chromium. В Linux команда `pnpm exec playwright install --with-deps --only-shell chromium` установит также системные зависимости.

```sh
pnpm exec playwright install --only-shell chromium
pnpm test:e2e
```

Playwright открывает production-сборку на `127.0.0.1:4173/sebbia-vue/` в настольном и мобильном режимах Chromium. Тесты подставляют фиксированные ответы API и управляют задержками и ошибками.

## Публикация

При отправке коммита в `main` GitHub Actions запускает проверки и публикует на GitHub Pages ту же сборку из `dist/`, на которой прошли браузерные тесты. Опубликованное приложение загружает новости из API Sebbia.

## Архитектура

В `src/app` находятся инициализация Vue, маршруты и общие стили. В `src/pages` каждая страница имеет свой слайс. Например, приложение подключает главную через `@/pages/home`, а внутри слайса файлы используют относительные импорты. [Feature-Sliced Design](https://feature-sliced.design/docs/reference/layers)

Запросы категорий, ленты и статьи находятся в сегменте `api` соответствующей страницы. Общие схемы анонса и полной новости лежат в `src/entities/news`. Клиент Axios в `src/shared/api` проверяет HTTP-статус и код Sebbia, затем валидирует данные через Zod. При ошибке вызывающий код может проверить `ApiError.details.kind`, чтобы получить HTTP-статус, код сервиса или путь к полю с некорректными данными.

Oxlint расширяет готовый пресет для TypeScript и включает правила Vue. В частности, проверяются явный `any`, необработанные Promise и случайно оставленные `test.only`. Steiger с рекомендованным набором правил FSD проверяет импорты между слоями и использование публичных API. [Пресет Oxlint](https://github.com/standard-config/oxlint) · [Steiger](https://github.com/feature-sliced/steiger)
