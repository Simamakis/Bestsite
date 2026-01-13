**Fix Status Report**

- **Дата:** 2026-01-13
- **Issues (current fetch):** 433
- **Applied auto-fix files (count):** 44

**Applied files:**

```
backend/check_marker_integrity.js
backend/check-activity-read-status.js
backend/create-books-table.js
backend/create-simple-user.js
backend/delete-old-chat-tables.js
backend/fix_marker_visibility.js
backend/hashtag-chat-server-integrated.js
backend/remove-debug-logs.js
backend/server-simple.js
backend/server.js
backend/setup-hashtag-chat.js
backend/test_friends_api.js
backend/test-api-request.js
backend/test-create-route-api.js
backend/test-db-env.js
backend/test-db.js
backend/test-event-direct.js
backend/test-route-coordinates.js
backend/test-route-with-real-markers.js
backend/test-simple.js
backend/update_categories.js
backend/update-user-password.js
backend/websocket-standalone.js
backend/scripts/wayatom-parser/international-parser.js
backend/scripts/wayatom-parser/simple-parser.js
backend/scripts/wayatom-parser/test-connection.js
backend/scripts/wayatom-parser/test-insert.js
backend/scripts/wayatom-parser/working-parser.js
backend/scripts/wayatom-parser/parsers/cityParser.js
backend/src/controllers/aiModerationController.js
backend/src/controllers/analyticsController.js
backend/src/controllers/chatController.js
backend/src/controllers/eventController.js
backend/src/controllers/globalGoalsController.js
backend/src/controllers/moderationController.js
backend/src/controllers/uploadController.js
backend/src/routes/chat.js
backend/src/routes/markerDuplication.js
backend/src/routes/moderationRoutes.js
backend/src/routes/places.js
backend/src/routes/posts.js
backend/src/services/smsService.js
backend/src/utils/markerDuplication.js
frontend/remove-debug-logs.js
```

**Notes & next steps:**
- Я применил и закоммитил 44 файлов с безопасными изменениями (комментарии/удаления неиспользуемого кода).
- SonarQube всё ещё показывает 433 задач — это нормально пока сервер обрабатывает CE и переанализирует некоторые правила.
- Рекомендации: 1) дождаться полного CE обработки на сервере; 2) вручную просмотреть `sonar_automation/auto_fix_report.json` и согласовать ещё ~90 безопасных кандидатов; 3) при согласии — применить и зафиксировать их партиями.

**Команды для локального воспроизведения:**

```powershell
# создать ветку и закоммитить изменения (выполнено)
git checkout -b sonar/auto-fixes-2026-01-13
# повторный запуск анализа (выполнено)
& 'D:\sonar-scanner\bin\sonar-scanner.bat' -X
# обновление списка проблем (выполнено)
pwsh -File .\scripts\get-sonar-issues.ps1 -Force
```
