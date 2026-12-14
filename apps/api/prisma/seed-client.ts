import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const TENANT_ID = 'c826e931-a6fa-4e10-8b85-f2f74c8a34af';
const CLUB_ID   = 'fbaa6113-9a4d-40b1-9165-40276d72166f';

async function main() {
  const pass = await bcrypt.hash('password123', 10);

  // Находим план "Безлимит"
  const plan = await prisma.plan.findFirst({ where: { tenantId: TENANT_ID, name: 'Безлимит' } });
  if (!plan) throw new Error('Plan not found');

  // Создаём User
  const user = await prisma.user.upsert({
    where: { email: 'client@pulse.ru' },
    update: {},
    create: {
      email:        'client@pulse.ru',
      passwordHash: pass,
      fullName:     'Анна Клиентова',
      role:         Role.CLIENT,
      tenantId:     TENANT_ID,
      clubId:       CLUB_ID,
    },
  });

  // Создаём Member, привязанный к User
  const member = await prisma.member.upsert({
    where:  { userId: user.id },
    update: {},
    create: {
      tenantId:   TENANT_ID,
      homeClubId: CLUB_ID,
      userId:     user.id,
      fullName:   'Анна Клиентова',
      phone:      '+79161234567',
      email:      'client@pulse.ru',
      joinedAt:   new Date('2026-03-01'),
    },
  });

  // Активный абонемент (истекает через 18 дней)
  const end = new Date();
  end.setDate(end.getDate() + 18);

  await prisma.membership.upsert({
    where: { id: 'seed-membership-client-001' },
    update: {},
    create: {
      id:       'seed-membership-client-001',
      memberId: member.id,
      planId:   plan.id,
      endDate:  end,
      status:   'ACTIVE',
    },
  });

  // Несколько визитов (история за последние дни)
  for (const daysAgo of [0, 2, 4, 5, 7, 9, 12]) {
    const ts = new Date();
    ts.setDate(ts.getDate() - daysAgo);
    ts.setHours(10, 30, 0, 0);
    await prisma.checkIn.create({ data: { memberId: member.id, clubId: CLUB_ID, enteredAt: ts } });
  }

  console.log(`Клиент создан: client@pulse.ru / password123`);
  console.log(`Member ID: ${member.id}`);
}

main().finally(() => prisma.$disconnect());
