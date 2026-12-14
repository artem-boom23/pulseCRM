import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Сеть (арендатор)
  const tenant = await prisma.tenant.create({
    data: { name: 'PULSE Network', plan: 'PRO', brandName: 'PULSE' },
  });

  // Два филиала
  const center = await prisma.club.create({
    data: { tenantId: tenant.id, name: 'PULSE Центр', address: 'Москва, Тверская 1', timezone: 'Europe/Moscow' },
  });
  const north = await prisma.club.create({
    data: { tenantId: tenant.id, name: 'PULSE Север', address: 'Москва, Дмитровское ш. 90', timezone: 'Europe/Moscow' },
  });

  const pass = await bcrypt.hash('password123', 10);

  // Владелец сети — видит все филиалы (назначен на оба)
  const owner = await prisma.user.create({
    data: { email: 'owner@pulse.ru', passwordHash: pass, fullName: 'Владелец Сети', role: Role.OWNER, tenantId: tenant.id, clubId: center.id },
  });
  await prisma.staffAssignment.createMany({
    data: [{ userId: owner.id, clubId: center.id }, { userId: owner.id, clubId: north.id }],
  });

  // Администратор — работает в «Центре»
  const manager = await prisma.user.create({
    data: { email: 'manager@pulse.ru', passwordHash: pass, fullName: 'Администратор Центра', role: Role.MANAGER, tenantId: tenant.id, clubId: center.id },
  });
  await prisma.staffAssignment.create({ data: { userId: manager.id, clubId: center.id } });

  // Сетевые тарифы (действуют во всех филиалах)
  const plans = await prisma.$transaction([
    prisma.plan.create({ data: { tenantId: tenant.id, name: 'Старт', priceCents: 249000, durationDays: 30, visitLimit: 8 } }),
    prisma.plan.create({ data: { tenantId: tenant.id, name: 'Безлимит', priceCents: 399000, durationDays: 30 } }),
    prisma.plan.create({ data: { tenantId: tenant.id, name: 'Премиум', priceCents: 649000, durationDays: 30 } }),
  ]);

  // Клиенты — единая база на сеть, с домашним филиалом
  const seed = [
    ['Анна Соколова', center.id],
    ['Дмитрий Орлов', center.id],
    ['Екатерина Зайцева', north.id],
    ['Михаил Петров', north.id],
  ] as const;
  for (const [fullName, homeClubId] of seed) {
    const m = await prisma.member.create({
      data: { tenantId: tenant.id, homeClubId, fullName, phone: '+7900' + Math.floor(1000000 + Math.random() * 8999999) },
    });
    const end = new Date(); end.setDate(end.getDate() + 30);
    await prisma.membership.create({ data: { memberId: m.id, planId: plans[1].id, endDate: end } });
    // Пример визита в домашнем филиале
    await prisma.checkIn.create({ data: { memberId: m.id, clubId: homeClubId } });
  }

  // Занятия в каждом филиале на ближайшие дни
  const now = new Date();
  for (const club of [center, north]) {
    for (let i = 1; i <= 2; i++) {
      const start = new Date(now); start.setDate(now.getDate() + i); start.setHours(18, 0, 0, 0);
      const end = new Date(start); end.setHours(19, 0, 0, 0);
      await prisma.classSession.create({
        data: { clubId: club.id, title: i === 1 ? 'Йога' : 'Бокс', startsAt: start, endsAt: end, capacity: 12 },
      });
    }
  }

  console.log('Сидинг завершён. Сеть с 2 филиалами. Логины: owner@pulse.ru / manager@pulse.ru, пароль password123');
}

main().finally(() => prisma.$disconnect());
