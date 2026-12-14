import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClubDto } from './dto/create-club.dto';
import { DashboardStats } from '@pulse/shared';

@Injectable()
export class ClubsService {
  constructor(private prisma: PrismaService) {}

  listByTenant(tenantId: string) {
    return this.prisma.club.findMany({
      where: { tenantId },
      select: { id: true, name: true, address: true, timezone: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  create(tenantId: string, dto: CreateClubDto) {
    return this.prisma.club.create({
      data: { tenantId, ...dto },
    });
  }

  update(id: string, dto: Partial<CreateClubDto>) {
    return this.prisma.club.update({ where: { id }, data: dto });
  }

  async dashboardStats(clubId: string, tenantId: string): Promise<DashboardStats> {
    const now = new Date();
    const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const in7Days = new Date(now); in7Days.setDate(in7Days.getDate() + 7);

    // Активные клиенты в сети (не только филиал — сеть единая)
    const activeMembers = await this.prisma.membership.count({
      where: {
        status: 'ACTIVE',
        member: { tenantId },
      },
    });

    // Выручка за месяц: сумма цен абонементов, оформленных в этом месяце
    const monthMemberships = await this.prisma.membership.findMany({
      where: {
        member: { tenantId },
        createdAt: { gte: startOfMonth },
      },
      include: { plan: { select: { priceCents: true } } },
    });
    const monthRevenueCents = monthMemberships.reduce(
      (sum, m) => sum + m.plan.priceCents,
      0,
    );

    // Сегодняшние визиты в конкретном филиале
    const checkInsToday = await this.prisma.checkIn.count({
      where: { clubId, enteredAt: { gte: startOfDay } },
    });

    // Абонементы, истекающие в ближайшие 7 дней
    const expiringSoon = await this.prisma.membership.count({
      where: {
        status: 'ACTIVE',
        endDate: { gte: now, lte: in7Days },
        member: { tenantId },
      },
    });

    // Посещаемость по дням за последние 7 дней
    const weeklyAttendance = await this.buildWeeklyAttendance(clubId);

    return { activeMembers, monthRevenueCents, checkInsToday, expiringSoon, weeklyAttendance };
  }

  private async buildWeeklyAttendance(clubId: string): Promise<{ day: string; count: number }[]> {
    const days: { day: string; count: number }[] = [];
    const DAY_NAMES = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d);
      end.setHours(23, 59, 59, 999);

      const count = await this.prisma.checkIn.count({
        where: { clubId, enteredAt: { gte: d, lte: end } },
      });
      days.push({ day: DAY_NAMES[d.getDay()], count });
    }
    return days;
  }
}
