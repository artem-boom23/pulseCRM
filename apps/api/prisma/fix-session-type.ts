import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.classSession.updateMany({
    where: { title: { contains: 'Персоналка' }, type: 'GROUP' as any },
    data: { type: 'PERSONAL' as any },
  });
  console.log(`Обновлено сессий: ${result.count}`);
}

main().finally(() => prisma.$disconnect());
