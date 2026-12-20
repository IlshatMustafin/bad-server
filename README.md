# Web-ларёк — бэкенд (проектная работа)

- Репозиторий: https://github.com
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
- **CSRF** — refresh-cookie (`refreshToken`) переведена на `SameSite=Strict` и `httpOnly: true`; мутирующие запросы авторизуются через заголовок `Authorization: Bearer`.
- **NoSQL-инъекции** — celebrate-валидаторы навешены на `/auth/login` и `/auth/register`, фильтр `status` в `getOrders` проверяется на строковый тип и принадлежность к enum `StatusType`; `updateCurrentUser`, `updateProduct`, `register` и `login` защищены whitelist'ом полей и запретом `unknown`-ключей в celebrate-схемах.
- **Переполнение буфера / DoS через body и загрузку файлов** — явные лимиты `urlencoded`/`json` (`1mb`), проверка размера загружаемых файлов (`> 2 KB` и `<= 10 MB` в `multer` и контроллере загрузки), `files: 1`, лимиты на размеры массивов (`items: max 100`) и строк (`comment: max 1000`, `description: max 5000`), валидация пагинации (`page: 1..10000`, `limit >= 1`) и нормализация верхнего порога выборки в контроллерах (`safeLimit` не более 10).
- **ReDoS** — `phoneRegExp` переписан на линейный паттерн без вложенных квантификаторов; пользовательский `search` экранируется через `escapeRegExp` перед `new RegExp(...)`.
- **DDoS** — `express-rate-limit`: `apiLimiter` 50 запросов/мин на IP, `authLimiter` 10 запросов/мин на IP для `/auth/login` и `/auth/register`; `app.set('trust proxy', 1)` для корректного определения IP за nginx.
- **Path Traversal** — самописный `serveStatic` заменён на `express.static`; multer генерирует имя файла через `crypto.randomUUID()` + whitelisted-расширение (`.png/.jpg/.jpeg/.gif`), `originalname` при сохранении на диск не используется.
- **Stored XSS через SVG и подделка метаданных** — `image/svg+xml` убран из разрешённых типов загрузки, содержимое изображения перепроверяется и пересохраняется через `sharp`, отклонённые файлы удаляются с диска.
- **Права доступа** — `roleGuardMiddleware(Role.Admin)` навешен на админские эндпоинты `/customers/*` и `GET /order/all`; `getOrders` (aggregate) исключает `password` и `tokens` из `customer` через `$project`; `PATCH /auth/me` обновляет только разрешённые поля (`name`, `phone`) и не позволяет менять `roles`/`password`/`tokens`.
- **Заголовки и стек** — `helmet` (`contentSecurityPolicy: false`, `crossOriginResourcePolicy: { policy: 'cross-origin' }`), скрытие `X-Powered-By`, CORS ограничен `ORIGIN_ALLOW` с `credentials: true`.
- **Обработка ошибок** — `error-handler` не отдаёт внутренний `err.message` для 5xx, не пишет стек и 4xx-ошибки в лог (защита от лог-флуда), обрабатывает `MulterError` (`LIMIT_FILE_SIZE` → `413`).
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
