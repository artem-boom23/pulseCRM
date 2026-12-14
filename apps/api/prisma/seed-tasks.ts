import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const OWNER_ID    = 'ef708cd5-33ff-4a24-9351-589755228145';
const MANAGER_ID  = 'fc6a399b-a6ff-4ba1-88c2-7b2c84fb86d6';
const TRAINER_ID  = '6d2109a9-b780-4f1f-821e-08c51d341ac4';
const CLUB_ID     = 'fbaa6113-9a4d-40b1-9165-40276d72166f';

function daysFromNow(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(18, 0, 0, 0);
  return d;
}

async function main() {
  await prisma.task.deleteMany({ where: { clubId: CLUB_ID } });

  const tasks = [
    // ── Задачи для менеджера ──
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Обзвонить клиентов с истёкшим абонементом',
      description:'Список: Иванов А.П., Петрова Е.С., Соколов Д.М. Предложить пролонгацию со скидкой 10%. Скрипт звонка в папке "Продажи".',
      dueDate:    daysFromNow(0),
    },
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Сверить кассу за прошлую неделю',
      description:'Сверить наличные и безналичные платежи за 2–8 июня. Отчёт загрузить в раздел «Финансы» и передать владельцу до конца дня.',
      dueDate:    daysFromNow(1),
    },
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Разместить расписание тренировок на июль',
      description:'Обновить расписание в приложении и на информационной стойке. Добавить новое утреннее занятие по пилатесу (пн/ср/пт, 08:00).',
      dueDate:    daysFromNow(3),
    },
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Оформить нового тренера в систему',
      description:'Алексей Рыбников, тренер по силовым. Создать аккаунт, назначить расписание, провести инструктаж по CRM.',
      dueDate:    daysFromNow(5),
    },
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Подготовить зал к групповым занятиям',
      description:'Протереть инвентарь, расставить коврики (24 шт.), проверить освещение и вентиляцию. До открытия зала в 07:30.',
      dueDate:    daysFromNow(-1),
      isDone:     true,
    },
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Обновить прайс-лист на абонементы',
      description:'Поднять стоимость безлимитного абонемента с 5 500 до 5 900 ₽. Внести изменения в CRM, обновить ценник на ресепшене и на сайте.',
      dueDate:    daysFromNow(2),
    },
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Закупить расходники для зала',
      description:'Мыло жидкое (10 л), дезинфектор для оборудования (5 л), бумажные полотенца (2 упаковки). Заявка через поставщика «ГигиенаПро».',
      dueDate:    daysFromNow(4),
    },
    {
      clubId:     CLUB_ID,
      authorId:   OWNER_ID,
      assigneeId: MANAGER_ID,
      title:      'Провести опрос удовлетворённости клиентов',
      description:'Разослать анкету через WhatsApp базе из 80+ активных клиентов. Шаблон анкеты в папке «Маркетинг». Результаты собрать в таблицу.',
      dueDate:    daysFromNow(6),
    },
    // ── Задачи для тренера Дмитрия ──
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: TRAINER_ID,
      title:      'Провести вводное занятие с новичком',
      description:'Михаил Петров, новый клиент. Оценить физическую форму, составить индивидуальный план тренировок на первый месяц.',
      dueDate:    daysFromNow(1),
    },
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: TRAINER_ID,
      title:      'Обновить программы тренировок клиентов',
      description:'Пересмотреть планы для 4 постоянных клиентов: Соколова, Иванова, Петровой, Карпенко. Добавить прогрессию нагрузки на июль.',
      dueDate:    daysFromNow(3),
    },
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: TRAINER_ID,
      title:      'Пройти курс повышения квалификации',
      description:'Онлайн-курс по функциональному тренингу от Академии фитнеса. Сертификат предоставить менеджеру по завершении.',
      dueDate:    daysFromNow(14),
    },
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: TRAINER_ID,
      title:      'Заполнить журнал посещаемости за неделю',
      description:'Внести явку клиентов за 2–8 июня в систему. Отметить пропуски и причины (болезнь / без предупреждения).',
      dueDate:    daysFromNow(0),
    },
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: TRAINER_ID,
      title:      'Провести инструктаж по технике безопасности',
      description:'Группа новых клиентов (7 человек). Показать правила использования тренажёров, зон растяжки и раздевалок.',
      dueDate:    daysFromNow(-2),
      isDone:     true,
    },
    // ── Задачи для владельца ──
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: OWNER_ID,
      title:      'Просмотреть финансовый отчёт за май',
      description:'Сравнить план/факт по выручке, выявить отклонения по филиалам. Отчёт подготовлен менеджером.',
      dueDate:    daysFromNow(2),
    },
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: OWNER_ID,
      title:      'Согласовать бюджет на маркетинг — июль',
      description:'Таргет ВКонтакте (15 000 ₽) + флаеры в районе (5 000 ₽). Предложение от менеджера ждёт подтверждения.',
      dueDate:    daysFromNow(7),
    },
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: OWNER_ID,
      title:      'Принять решение по аренде дополнительного зала',
      description:'Арендодатель предлагает смежное помещение 80 м² за 45 000 ₽/мес. Можно открыть зал единоборств. Ответ нужен до 15 июня.',
      dueDate:    daysFromNow(8),
    },
    {
      clubId:     CLUB_ID,
      authorId:   MANAGER_ID,
      assigneeId: OWNER_ID,
      title:      'Подписать договор с новым поставщиком воды',
      description:'«АкваПрайм» предложил условия лучше текущего поставщика: -12% к цене за бутыль. Договор на подписи у юриста, ждёт вашей визы.',
      dueDate:    daysFromNow(3),
    },
  ];

  for (const t of tasks) {
    await prisma.task.create({ data: t as any });
  }

  console.log(`Создано ${tasks.length} задач`);
}

main().finally(() => prisma.$disconnect());
