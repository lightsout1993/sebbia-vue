# Sebbia Vue

Тестовое задание Sebbia по разработке новостного приложения на Vue.

[Условия задания и документация API](https://testtask.sebbia.com/swagger-ui.html#/news-controller)

## Разработка

Локально и в CI используется Node.js 24.22.1. Если установлен nvm, команда `nvm install` выберет версию из `.nvmrc`. Версия pnpm закреплена в поле `packageManager` файла `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| Команда                             | Назначение                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                         | Проверить код и архитектуру. Oxlint выполняет анализ типов, Steiger проверяет границы FSD. Любое предупреждение завершает проверку ошибкой. |
| `pnpm format` / `pnpm format:check` | Отформатировать проект или проверить форматирование через Oxfmt.                                                                            |
| `pnpm type-check`                   | Проверить TypeScript и шаблоны Vue через vue-tsc.                                                                                           |
| `pnpm test`                         | Запустить тесты Vitest.                                                                                                                     |
| `pnpm build` / `pnpm preview`       | Собрать приложение в `dist/` или открыть собранную версию.                                                                                  |

## Архитектура

В `src/app` находятся инициализация Vue, маршруты и общие стили. В `src/pages` каждая страница имеет свой слайс. Например, приложение подключает главную через `@/pages/home`, а внутри слайса файлы используют относительные импорты. По мере появления общего кода `entities` будет содержать модели предметной области, а `shared/api` — транспорт. [Feature-Sliced Design](https://feature-sliced.design/docs/reference/layers)

Oxlint расширяет готовый пресет для TypeScript и включает правила Vue. В частности, проверяются явный `any`, необработанные Promise и случайно оставленные `test.only`. Steiger с рекомендованным набором правил FSD проверяет импорты между слоями и использование публичных API. [Пресет Oxlint](https://github.com/standard-config/oxlint) · [Steiger](https://github.com/feature-sliced/steiger)
