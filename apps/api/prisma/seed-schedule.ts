import { PrismaClient, Role, SessionType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const TENANT_ID = 'c826e931-a6fa-4e10-8b85-f2f74c8a34af';
const CLUB_ID   = 'fbaa6113-9a4d-40b1-9165-40276d72166f';

function dt(daysOffset: number, hour: number, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  // Удаляем старые сессии
  await prisma.booking.deleteMany({ where: { session: { clubId: CLUB_ID } } });
  await prisma.classSession.deleteMany({ where: { clubId: CLUB_ID } });

  const pass = await bcrypt.hash('password123', 10);

  // Тренер — Дмитрий Волков
  const trainerUser = await prisma.user.upsert({
    where:  { email: 'trainer@pulse.ru' },
    update: {},
    create: {
      email:        'trainer@pulse.ru',
      passwordHash: pass,
      fullName:     'Дмитрий Волков',
      role:         Role.TRAINER,
      tenantId:     TENANT_ID,
      clubId:       CLUB_ID,
    },
  });
  await prisma.staffAssignment.upsert({
    where:  { userId_clubId: { userId: trainerUser.id, clubId: CLUB_ID } },
    update: {},
    create: { userId: trainerUser.id, clubId: CLUB_ID },
  });

  const trainer = await prisma.trainer.upsert({
    where:  { userId: trainerUser.id },
    update: {},
    create: {
      userId:    trainerUser.id,
      clubId:    CLUB_ID,
      specialty: 'Функциональный тренинг, бокс',
      bio:       'КМС по боксу. 8 лет тренерского стажа.',
    },
  });

  // Тренер 2 — Анна Беляева (йога, пилатес)
  const trainer2User = await prisma.user.upsert({
    where:  { email: 'trainer2@pulse.ru' },
    update: {},
    create: {
      email:        'trainer2@pulse.ru',
      passwordHash: pass,
      fullName:     'Анна Беляева',
      role:         Role.TRAINER,
      tenantId:     TENANT_ID,
      clubId:       CLUB_ID,
    },
  });
  await prisma.staffAssignment.upsert({
    where:  { userId_clubId: { userId: trainer2User.id, clubId: CLUB_ID } },
    update: {},
    create: { userId: trainer2User.id, clubId: CLUB_ID },
  });
  const trainer2 = await prisma.trainer.upsert({
    where:  { userId: trainer2User.id },
    update: {},
    create: {
      userId:    trainer2User.id,
      clubId:    CLUB_ID,
      specialty: 'Йога, пилатес, стретчинг',
      bio:       'Сертифицированный инструктор по хатха-йоге. 5 лет практики.',
    },
  });

  // Участники для записи на занятия
  const members = await prisma.member.findMany({
    where: { tenantId: TENANT_ID, homeClubId: CLUB_ID },
    take: 4,
  });
  const clientMember = await prisma.member.findFirst({ where: { email: 'client@pulse.ru' } });
  if (clientMember) members.push(clientMember);

  // ── Расписание на 7 дней ──────────────────────────────────────────
  const sessions: {
    title: string; type: SessionType; trainerId: string | null;
    start: Date; end: Date; capacity: number; bookMembers?: number[];
  }[] = [
    // Сегодня
    { title: 'Утренняя йога',        type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(0,  8,  0), end: dt(0,  9,  0), capacity: 14, bookMembers: [0, 1] },
    { title: 'Функциональный тренинг', type: SessionType.GROUP,  trainerId: trainer.id,  start: dt(0, 10, 30), end: dt(0, 11, 30), capacity: 16, bookMembers: [0, 1, 2] },
    { title: 'Пилатес',              type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(0, 18,  0), end: dt(0, 19,  0), capacity: 12, bookMembers: [1, 2] },
    { title: 'Бокс',                 type: SessionType.GROUP,    trainerId: trainer.id,  start: dt(0, 19, 30), end: dt(0, 21,  0), capacity: 10, bookMembers: [0] },

    // Завтра
    { title: 'Йога',                 type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(1,  9,  0), end: dt(1, 10,  0), capacity: 14, bookMembers: [2, 3] },
    { title: 'Персональная тренировка', type: SessionType.PERSONAL, trainerId: trainer.id, start: dt(1, 12,  0), end: dt(1, 13,  0), capacity: 1, bookMembers: [4] },
    { title: 'Стретчинг',            type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(1, 18, 30), end: dt(1, 19, 30), capacity: 15 },
    { title: 'Функциональный тренинг', type: SessionType.GROUP,  trainerId: trainer.id,  start: dt(1, 20,  0), end: dt(1, 21,  0), capacity: 16, bookMembers: [0, 1] },

    // Послезавтра
    { title: 'Утренняя йога',        type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(2,  8,  0), end: dt(2,  9,  0), capacity: 14 },
    { title: 'Бокс',                 type: SessionType.GROUP,    trainerId: trainer.id,  start: dt(2, 10,  0), end: dt(2, 11, 30), capacity: 10, bookMembers: [0, 2, 3] },
    { title: 'Пробная тренировка',   type: SessionType.TRIAL_PERSONAL, trainerId: trainer.id, start: dt(2, 14,  0), end: dt(2, 15,  0), capacity: 1 },
    { title: 'Пилатес',              type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(2, 19,  0), end: dt(2, 20,  0), capacity: 12, bookMembers: [1] },

    // +3 дня
    { title: 'Йога',                 type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(3,  9,  0), end: dt(3, 10,  0), capacity: 14, bookMembers: [0, 1, 2] },
    { title: 'Персональная тренировка', type: SessionType.PERSONAL, trainerId: trainer.id, start: dt(3, 11,  0), end: dt(3, 12,  0), capacity: 1, bookMembers: [3] },
    { title: 'Функциональный тренинг', type: SessionType.GROUP,  trainerId: trainer.id,  start: dt(3, 18,  0), end: dt(3, 19,  0), capacity: 16 },

    // +4 дня
    { title: 'Стретчинг',            type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(4,  8, 30), end: dt(4,  9, 30), capacity: 15, bookMembers: [0, 1] },
    { title: 'Бокс',                 type: SessionType.GROUP,    trainerId: trainer.id,  start: dt(4, 19, 30), end: dt(4, 21,  0), capacity: 10 },

    // +5 дней
    { title: 'Утренняя йога',        type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(5,  8,  0), end: dt(5,  9,  0), capacity: 14, bookMembers: [2, 3] },
    { title: 'Функциональный тренинг', type: SessionType.GROUP,  trainerId: trainer.id,  start: dt(5, 10,  0), end: dt(5, 11,  0), capacity: 16 },
    { title: 'Пилатес',              type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(5, 18,  0), end: dt(5, 19,  0), capacity: 12, bookMembers: [0] },

    // +6 дней
    { title: 'Йога',                 type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(6,  9,  0), end: dt(6, 10,  0), capacity: 14, bookMembers: [1, 2, 3] },
    { title: 'Бокс',                 type: SessionType.GROUP,    trainerId: trainer.id,  start: dt(6, 11,  0), end: dt(6, 12, 30), capacity: 10, bookMembers: [0] },
    { title: 'Стретчинг',            type: SessionType.GROUP,    trainerId: trainer2.id, start: dt(6, 19,  0), end: dt(6, 20,  0), capacity: 15 },
  ];

  for (const s of sessions) {
    const session = await prisma.classSession.create({
      data: {
        clubId:    CLUB_ID,
        title:     s.title,
        type:      s.type,
        trainerId: s.trainerId,
        startsAt:  s.start,
        endsAt:    s.end,
        capacity:  s.capacity,
      },
    });

    for (const idx of (s.bookMembers ?? [])) {
      const m = members[idx];
      if (!m) continue;
      await prisma.booking.create({
        data: { sessionId: session.id, memberId: m.id, status: 'BOOKED' },
      }).catch(() => {});
    }
  }

  console.log(`Создано ${sessions.length} занятий, тренеры: Дмитрий Волков, Анна Беляева`);
}

main().finally(() => prisma.$disconnect());
