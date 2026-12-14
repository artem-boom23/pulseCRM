import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CheckinsService {
  constructor(private prisma: PrismaService) {}

  checkIn(memberId: string, clubId: string) {
    return this.prisma.checkIn.create({
      data: { memberId, clubId },
      include: { member: { select: { id: true, fullName: true, phone: true } } },
    });
  }

  async checkOut(checkInId: string) {
    const record = await this.prisma.checkIn.findUnique({ where: { id: checkInId } });
    if (!record) throw new NotFoundException('Визит не найден');
    return this.prisma.checkIn.update({
      where: { id: checkInId },
      data: { leftAt: new Date() },
    });
  }

  whoIsInside(clubId: string) {
    return this.prisma.checkIn.findMany({
      where: { leftAt: null, clubId },
      include: {
        member: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            memberships: {
              where: { status: 'ACTIVE' },
              select: { plan: { select: { name: true } }, endDate: true, visitsLeft: true },
              take: 1,
            },
          },
        },
      },
      orderBy: { enteredAt: 'desc' },
    });
  }

  async todayStats(clubId: string) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const count = await this.prisma.checkIn.count({
      where: { clubId, enteredAt: { gte: startOfDay } },
    });
    return { checkInsToday: count };
  }

  history(memberId: string, limit = 20) {
    return this.prisma.checkIn.findMany({
      where: { memberId },
      include: { club: { select: { id: true, name: true } } },
      orderBy: { enteredAt: 'desc' },
      take: limit,
    });
  }
}
