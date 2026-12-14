# PULSE API

Бэкенд CRM на NestJS + Prisma + PostgreSQL.

## Архитектура
Модульная (NestJS). Каждый домен — отдельный модуль со своими
controller / service / dto:

- `auth/` — регистрация, логин, JWT (access + refresh), стратегия Passport
- `common/` — RBAC: декораторы `@Roles`, `@CurrentUser`, гварды
- `members/` — клиенты (эталонный CRUD-модуль с защитой по ролям)
- `memberships/` — абонементы (оформление, заморозка)
- `checkins/` — проходная (вход в зал, «кто сейчас внутри»)
- `users/` — сотрудники клуба
- `prisma/` — доступ к БД (глобальный модуль)

## Запуск
```bash
cp .env.example .env          # заполнить секреты
docker compose up -d          # поднять PostgreSQL (из корня репо)
npm install
npm run prisma:generate
npm run prisma:migrate        # создать таблицы
npm run prisma:seed           # тестовые данные
npm run start:dev             # http://localhost:3000/api
```

## Роли (RBAC)
`OWNER` → всё · `MANAGER` → клиенты/абонементы/проходная ·
`TRAINER` → просмотр клиентов и проходная · `CLIENT` → только своё (моб. приложение).
