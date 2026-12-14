# PULSE — Архитектура платформы

Четыре продукта на одном бэкенде (мультиарендный SaaS).

```
pulse-crm/
├── apps/
│   ├── api/             Бэкенд (NestJS + Prisma + PostgreSQL) — общий для всех
│   ├── client-app/      📱 Клиентское приложение (iOS + Android, Expo)
│   ├── staff-app/       📱 Приложение персонала (тренеры + ресепшен, Expo)
│   ├── owner-web/       🖥  Веб-панель владельца (React + Vite)
│   └── superadmin-web/  🛠  Суперадмин-панель (только для нас, React + Vite)
├── packages/
│   ├── shared/          Типы + дизайн-токены (источник правды контрактов)
│   └── ui/              Общий веб-UI (токены/темы для owner + superadmin)
└── design/              Дизайн-эталон и гайд
```

## 1. Client App (📱 отдельное приложение)
Максимально чистый UX, без админских функций. Будущий white-label.
Вкладки: **Home** · **Schedule** (booking) · **Membership** · **Progress** · **Chat** · **Profile**.

## 2. Staff App (📱 отдельное приложение)
Быстрый инструмент для тренеров и ресепшена. Интерфейс меняется по роли.
Вкладки: **Today** · **Classes** · **Clients** (CRM) · **Sales/POS** · **Trainer Tools** · **Messages**.

## 3. Owner Web Panel (🖥 веб, не мобайл)
Аналитика, финансы, мультилокация — то, что неудобно на телефоне.
Разделы: **Dashboard** · **Schedule** · **CRM** · **Members** · **Finance** · **Staff** · **Marketing** · **Analytics** · **Settings**.

## 4. Superadmin Panel (🛠 только для нас)
Разделы: **Tenants** · **Platform Analytics** · **Support** · **Feature Flags** · **Infrastructure**.

---

## Порядок сборки (предлагаемый)
1. **Фундамент бэкенда:** мультиарендность (Tenant → Club/локации), роли, общий API. ← делаем сейчас
2. **Owner Dashboard** — money-first экран в нашем дизайне (он продаёт продукт).
3. **Staff App: Today + Clients + Sales** — то, чем удерживают клуб ежедневно.
4. **Client App: Schedule (booking) + Membership** — ядро клиентского опыта.
5. **Finance / оплаты, Marketing, Analytics** — углубление.
6. **Superadmin + white-label** — когда есть первые арендаторы.

Дизайн всех поверхностей следует `design/DESIGN.md` и токенам `packages/shared/src/theme.ts`.
