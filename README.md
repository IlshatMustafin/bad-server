# Web-ларёк — бэкенд (проектная работа)

- Репозиторий: https://github.com/IlshatMustafin/bad-server
- Автор: Ильшат Мустафин
- Когорта: 54
- Курс: "Фулстек-разработчик расширенный"

---

# WebLarek. Плохой сервер

Стартер спринта 18. Для запуска нужен Docker с Compose.

## Запуск

Перед первым запуском создайте файлы окружения из примеров.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Запустите MongoDB и импортируйте учебные данные.

```bash
docker compose up -d --wait mongo
docker compose exec -T mongo mongoimport --authenticationDatabase admin -u root -p example -d weblarek -c users --jsonArray < .dump/weblarek.users.json
docker compose exec -T mongo mongoimport --authenticationDatabase admin -u root -p example -d weblarek -c products --jsonArray < .dump/weblarek.products.json
docker compose up -d --build
```

Откройте каталог на http://localhost/. Вход доступен на http://localhost/login/, админка — на http://localhost/admin/. Учебные учётные записи описаны в [инструкции к данным](.dump/README.md).

Если порт 80 занят, задайте другой, например `BAD_SERVER_HTTP_PORT=18018 docker compose up -d`, и откройте http://localhost:18018/.


---

## Безопасность

В рамках аудита исправлены уязвимости по чек-листу:

- **XSS** — комментарии к заказам санитизируются на бэкенде (`sanitize-html`, `backend/src/utils/sanitizeHtml.ts`) и дополнительно на фронтенде (`DOMPurify` перед `dangerouslySetInnerHTML` в деталях заказа).
- **CSRF** — refresh-cookie переведена на `SameSite=Strict`; `application/x-www-form-urlencoded` больше не принимается (все эндпоинты работают только с `application/json`), форм-based CSRF на `/auth/login` и `/auth/register` закрыт. Мутирующие запросы используют `Authorization: Bearer` — CSRF для них невозможен.
- **NoSQL-инъекции** — celebrate-валидаторы навешены на `/auth/login` и `/auth/register`, фильтр `status` в `getOrders` валидируется по enum; `updateCurrentUser`, `updateProduct`, `getCurrentUserRoles` защищены whitelist'ом полей и запретом `unknown`-ключей в celebrate-схемах.
- **Переполнение буфера / DoS через body** — явные лимиты `urlencoded`/`json` (1 MB), multer `fileSize: 5 MB`, `files: 1`, лимиты на размеры массивов (`items: max 100`) и строк (`comment: max 1000`, `description: max 5000`), лимиты пагинации (`limit: 1..100`, `page: 1..10000`).
- **ReDoS** — `phoneRegExp` переписан на линейный паттерн без вложенных квантификаторов; пользовательский `search` экранируется через `escapeRegExp` перед `new RegExp(...)`.
- **DDoS** — `express-rate-limit`: `apiLimiter` 300 запросов/мин на IP, `authLimiter` 10 запросов/мин на IP для `/auth/login` и `/auth/register`; `app.set('trust proxy', 1)` для корректного определения IP за nginx.
- **Path Traversal** — самописный `serveStatic` заменён на `express.static`; multer генерирует имя файла через `crypto.randomUUID()` + whitelisted-расширение (`.png/.jpg/.jpeg/.gif`), `originalname` в диске не используется.
- **Stored XSS через SVG** — `image/svg+xml` убран из разрешённых типов загрузки.
- **Права доступа** — `roleGuardMiddleware(Role.Admin)` навешен на все эндпоинты `/customers/*` и `GET /order/all`; `getOrders` (aggregate) исключает `password` и `tokens` из `customer` через `$project`; `PATCH /auth/me` не позволяет менять `roles`/`password`/`tokens`.
- **Заголовки и стек** — `helmet` (CSP отключён, `crossOriginResourcePolicy: cross-origin` для dev-режима), `app.disable('x-powered-by')` через helmet, CORS ограничен `ORIGIN_ALLOW` с `credentials: true`.
- **Обработка ошибок** — `error-handler` не отдаёт `err.message` для 5xx, не пишет стек и 4xx-ошибки в лог (защита от лог-флуда), обрабатывает `MulterError` (`LIMIT_FILE_SIZE` → 413).
- **Секреты** — `AUTH_ACCESS_TOKEN_SECRET` и `AUTH_REFRESH_TOKEN_SECRET` обязательны при `NODE_ENV=production` (иначе приложение не стартует), добавлены в `.env.example`.

### Известные ограничения

- `npm audit` (backend): **7 moderate**, все — в dev-цепочке (`eslint@8` → `glob` → `rimraf` → `ts-node-dev`). В runtime не попадают, закрываются только апгрейдом до `eslint@10` с переездом на flat config — вне рамок аудита.
- `express-rate-limit` хранит счётчики в памяти процесса — при горизонтальном масштабировании (несколько инстансов backend) нужен внешний store (Redis). В текущей конфигурации один инстанс.
- `helmet` CSP отключён (`contentSecurityPolicy: false`), т.к. SPA-сборка Vite использует inline-скрипты и внешние ресурсы; для продакшена нужна отдельная настройка CSP.
- `secure: false` на refresh-cookie — для локальной разработки по HTTP. В продакшене (HTTPS) нужно `secure: true`.

### Для запуска в production

Обязательно задать переменные окружения:

- `NODE_ENV=production`
- `AUTH_ACCESS_TOKEN_SECRET`, `AUTH_REFRESH_TOKEN_SECRET` — длинные случайные строки
- `ORIGIN_ALLOW` — реальный origin фронтенда
- `DB_ADDRESS` — адрес MongoDB