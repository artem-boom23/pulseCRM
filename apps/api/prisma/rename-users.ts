import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Менеджер → Артём
  await prisma.user.update({
    where: { email: 'manager@pulse.ru' },
    data:  { fullName: 'Артём Климов' },
  });

  // Тестовый клиент → Иван (для демонстрации приветствия)
  await prisma.user.update({
    where: { email: 'client@pulse.ru' },
    data:  { fullName: 'Иван Соколов' },
  });
  await prisma.member.updateMany({
    where: { email: 'client@pulse.ru' },
    data:  { fullName: 'Иван Соколов' },
  });

  console.log('Готово');
}

main().finally(() => prisma.$disconnect());
