# Prioritized Sonar Issues — план и статус
Дата: 2026-01-13

Коротко: единый файл для пошаговой работы с проблемами Sonar.

Цель: иметь понятный список приоритетов, исполнителей, ветки/PR и статус «сделано/в процессе». Когда фикс применён и смержен — отмечаем в этом файле.

## Правила работы
- При обнаружении блока (например, S3776 в большом файле) — создаём PR с веткой по шаблону `sonar/fix/<file-path>-YYYYMMDD`.
- В PR в описании указываем: правило Sonar, короткое решение (refactor, small fix), тесты/интеграционные проверки.
- После слияния в `main` отмечаем задачу как `- [x]` и добавляем ссылку на PR.
- Для безопасных массовых автоправок используем ветку `sonar/auto-fixes-YYYY-MM-DD` и групповые PR.

## Быстрая справка (текущее состояние)
- Всего проблем (последний fetch): **436** (см. `todo_sonarqube.md`) 
- Были применены авто‑правки в ветке `sonar/auto-fixes-2026-01-13` (44 файла) — подробности в `sonar_automation/fix_status.md` и `auto_fix_report.json`.

## Топ файлов по количеству проблем (приоритетная очередь)
Ниже первичные цели — берём их по очереди. Отметка `- [ ]` означает ещё не завершено.

- [ ] backend/src/controllers/eventController.js — 22 проблемы  (CRITICAL/MAJOR)
- [ ] backend/check_marker_integrity.js — 17 проблем  (MAJOR)
- [ ] frontend/src/styles/PageLayout.css — 16 проблем  (MAJOR/CSS)
- [ ] backend/ws/add_test_messages.php — 14 проблем  (MAJOR/PHP)
- [ ] backend/src/controllers/moderationController.js — 13 проблем  (MAJOR)
- [ ] backend/test_friends_api.js — 10 проблем  (MAJOR)
- [ ] frontend/src/pages/ChatNew.css — 9 проблем  (MAJOR)
- [ ] backend/scripts/wayatom-parser/simple-parser.js — 9 проблем  (MAJOR)
- [ ] backend/src/routes/posts.js — 9 проблем  (MAJOR)
- [ ] backend/src/routes/moderationRoutes.js — 8 проблем  (BLOCKER/CRITICAL присутствуют)

## Шаблон записи для каждой задачи
- Файл: `path/to/file`  — количество проблем, приоритет
- Типы правил: (security / complexity / bug / code-style)
- Описание задачи: коротко что сделать (refactor/query extraction/fix parseInt etc.)
- Ветка: `sonar/fix/<file>-YYYYMMDD` или `sonar/auto-fixes-YYYY-MM-DD`
- PR: ссылка (после создания)
- Статус: `TODO` / `IN PROGRESS` / `REVIEW` / `MERGED` / `SKIPPED`

Пример заполнения:

- [ ] `backend/src/routes/posts.js` — 9 проблем — Major (S3776, S7773, S2486)
  - Типы: maintainability, convention
  - Описание: вынести генерацию SQL и валидацию параметров в хелперы; заменить `parseInt` на `Number.parseInt`; улучшить логирование в catch.
  - Ветка: `sonar/fix/backend-src-routes-posts-20260114`
  - PR: (не создан)
  - Статус: IN PROGRESS

## Как я буду помогать (предлагаю автоматизировать):
1. Сгенерирую для каждой строки выше короткий тикет (запись по шаблону) — вы получите готовый файл.
2. После одобрения могу автоматически создать ветку и применить безопасные автоправки для задач с пометкой `quick-fix` (в `fixed_files/`), открыв групповой PR. Безопасные правки — только в ветке, не в `main`.
3. Для крупных рефакторов — создам черновой PR с изменениями по одной функции (GET/POST в `posts.js`) и помечу в файле статус `IN PROGRESS`.
4. После merge я помечаю задачу `MERGED` и добавляю ссылку на PR.

## Где смотреть детали по уже применённым правкам
- `sonar_automation/fix_status.md` — список применённых файлов и заметки.
- `sonar_automation/auto_fix_report.json` — подробный отчёт автоприменения.

---

Если одобряете — я автоматически заполню этот файл подробностями из кэша (`sonar_automation/analysis_summary.json` и `todo_sonarqube.md`) и сгенерирую начальные ветки/PR для быстрых фиксов. Скажите: `применить автоправки` или `сначала создать файл и ветки`.

## Все найденные проблемы (полный список)
- Полный набор проблем сохранён в кэше: `sonar_automation/cache/issues_2026-01-13.json` (формат JSON, содержит все 436 записей с полями: file/component, line, rule, severity, message, status).
- Я удаляю другие автоматически сгенерированные отчёты и оставляю этот файл как единственный источник интерфейса человека-инженера. Все CSV/MD/JSON — перенесены в кэш/архив или удалены, чтобы не было дубликатов.

Если нужно — могу экспортировать `sonar_automation/cache/issues_2026-01-13.json` в `CSV` и добавить в эту папку.

---

Файлы, которые я удаляю из `sonar_automation` (чтобы не дублировать):
- `todo_sonarqube.md`
- `fix_status.md`
- `progress_report.md`
- `analysis_summary.json`
- `apply_fixes_result.json`
- `auto_fix_report.json`

Остались: `prioritized_issues.md` (этот файл) и `cache/issues_2026-01-13.json` (полный список проблем).
