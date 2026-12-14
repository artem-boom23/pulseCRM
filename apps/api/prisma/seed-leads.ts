import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CLUB_ID    = 'fbaa6113-9a4d-40b1-9165-40276d72166f';
const MANAGER_ID = 'fc6a399b-a6ff-4ba1-88c2-7b2c84fb86d6';

function daysAgo(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n); return d;
}

async function main() {
  await prisma.lead.deleteMany({ where: { clubId: CLUB_ID } });

  const leads = [
    // Неразобранные (NEW)
    { name: 'Куценко Виктор',    phone: '+7 964 924-91-79', source: 'WHATSAPP',  stage: 'NEW',           notes: 'Написал в WhatsApp, интересуется расписанием', createdAt: daysAgo(1) },
    { name: 'Сидорова Анна',     phone: '+7 906 406-22-24', source: 'INSTAGRAM', stage: 'NEW',           notes: 'Пришла по рекламе в Instagram', createdAt: daysAgo(2) },
    { name: 'Мещеряков Дмитрий', phone: '+7 918 975-84-29', source: 'TELEGRAM',  stage: 'NEW',           notes: 'Написал в Telegram-бот', createdAt: daysAgo(3) },
    { name: 'Воробьёв Сергей',   phone: '+7 989 189-75-84', source: 'APP',       stage: 'NEW',           notes: 'Зарегистрировался через приложение', createdAt: daysAgo(4) },

    // Нет ответа (NO_RESPONSE)
    { name: 'Громов Павел',      phone: '+7 903 541-22-87', source: 'PHONE',     stage: 'NO_RESPONSE',   notes: 'Звонили 2 раза — не отвечает', createdAt: daysAgo(6) },
    { name: 'Кузьмина Дарья',    phone: '+7 912 234-56-78', source: 'VK',        stage: 'NO_RESPONSE',   notes: 'Оставила заявку ВКонтакте, не отвечает', createdAt: daysAgo(8) },

    // Первичный контакт (FIRST_CONTACT)
    { name: 'Шугуров Тимур',     phone: '+7 913 639-62-39', source: 'APP',       stage: 'FIRST_CONTACT', notes: 'Уточнил стоимость абонементов, думает', managerId: MANAGER_ID, createdAt: daysAgo(5) },
    { name: 'Белов Демид',       phone: '+7 919 343-25-88', source: 'APP',       stage: 'FIRST_CONTACT', notes: 'Интересует персональный тренер', managerId: MANAGER_ID, createdAt: daysAgo(7) },
    { name: 'Махмудбоев Сафиолл',phone: '+7 988 083-01-22', source: 'TELEGRAM',  stage: 'FIRST_CONTACT', notes: 'Хочет заниматься утром, уточняет время', managerId: MANAGER_ID, createdAt: daysAgo(9) },
    { name: 'Зотова Марина',     phone: '+7 916 777-33-11', source: 'INSTAGRAM', stage: 'FIRST_CONTACT', notes: 'Пришла по рекламе, хочет йогу', managerId: MANAGER_ID, createdAt: daysAgo(10) },
    { name: 'Рябов Константин',  phone: '+7 908 456-12-34', source: 'WALK_IN',   stage: 'FIRST_CONTACT', notes: 'Зашёл с улицы, взял прайс', managerId: MANAGER_ID, createdAt: daysAgo(11) },

    // Пробная тренировка (TRIAL)
    { name: 'Захаров Владимир',  phone: '+7 918 979-03-11', source: 'APP',       stage: 'TRIAL',         notes: 'Запись на пробную 10.06 в 18:00', managerId: MANAGER_ID, createdAt: daysAgo(4) },
    { name: 'Яврян Меруж',       phone: '+7 918 382-51-71', source: 'APP',       stage: 'TRIAL',         notes: 'Пробная запланирована на завтра', managerId: MANAGER_ID, createdAt: daysAgo(6) },
    { name: 'Антонов Михаил',    phone: '+7 918 003-99-00', source: 'PHONE',     stage: 'TRIAL',         notes: 'Провели пробную, очень понравилось', managerId: MANAGER_ID, createdAt: daysAgo(8) },
    { name: 'Круглова Ксения',   phone: '+7 925 111-44-55', source: 'INSTAGRAM', stage: 'TRIAL',         notes: 'Запись на групповую пробную 12.06', managerId: MANAGER_ID, createdAt: daysAgo(5) },

    // Успешно реализованные (CONVERTED)
    { name: 'Шахмелян Артем',    phone: '+7 991 091-74-25', source: 'APP',       stage: 'CONVERTED',     notes: 'Купил абонемент Безлимит на 3 мес.', managerId: MANAGER_ID, createdAt: daysAgo(14) },
    { name: 'Лопатин Илия',      phone: '+7 900 262-53-68', source: 'APP',       stage: 'CONVERTED',     notes: 'Оформил абонемент, очень доволен', managerId: MANAGER_ID, createdAt: daysAgo(16) },
    { name: 'Колесников Константин', phone: '+7 953 115-95-99', source: 'PHONE', stage: 'CONVERTED',     notes: 'Пришёл по рекомендации друга', managerId: MANAGER_ID, createdAt: daysAgo(18) },
    { name: 'Некрасова Полина',  phone: '+7 916 888-22-33', source: 'VK',        stage: 'CONVERTED',     notes: 'Купила годовой абонемент', managerId: MANAGER_ID, createdAt: daysAgo(20) },
    { name: 'Орлов Андрей',      phone: '+7 903 777-88-99', source: 'INSTAGRAM', stage: 'CONVERTED',     notes: 'Оформил 3 месяца + персоналку', managerId: MANAGER_ID, createdAt: daysAgo(22) },

    // Отказался (DECLINED)
    { name: 'Громова Елена',     phone: '+7 911 222-33-44', source: 'APP',       stage: 'DECLINED',      notes: 'Дорого, уйдёт к конкурентам', createdAt: daysAgo(12) },
    { name: 'Самойлов Игорь',    phone: '+7 908 123-45-67', source: 'PHONE',     stage: 'DECLINED',      notes: 'Неудобное расписание, не подошло время', createdAt: daysAgo(15) },
  ];

  for (const lead of leads) {
    await prisma.lead.create({
      data: {
        clubId:    CLUB_ID,
        name:      lead.name,
        phone:     lead.phone,
        source:    lead.source as any,
        stage:     lead.stage  as any,
        notes:     lead.notes,
        managerId: (lead as any).managerId ?? null,
        createdAt: lead.createdAt,
      },
    });
  }

  console.log(`Создано ${leads.length} заявок`);
}

main().finally(() => prisma.$disconnect());
