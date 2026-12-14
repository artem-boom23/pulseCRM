import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MembershipsService {
  constructor(private prisma: PrismaService) {}

  findByMember(memberId: string) {
    return this.prisma.membership.findMany({
      where: { memberId },
      include: { plan: true },
      orderBy: { startDate: 'desc' },
    });
  }

  findOne(id: string) {
    return this.prisma.membership.findUniqueOrThrow({ where: { id }, include: { plan: true } });
  }

  async assign(memberId: string, planId: string) {
    const plan = await this.prisma.plan.findUniqueOrThrow({ where: { id: planId } });
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.durationDays);
    return this.prisma.membership.create({
      data: {
        memberId,
        planId,
        endDate,
        visitsLeft: plan.visitLimit,
        status: 'ACTIVE',
      },
      include: { plan: true },
    });
  }

  async freeze(id: string, until: Date) {
    await this.prisma.membership.findUniqueOrThrow({ where: { id } });
    return this.prisma.membership.update({
      where: { id },
      data: { status: 'FROZEN', frozenUntil: until },
    });
  }

  async unfreeze(id: string) {
    const m = await this.prisma.membership.findUniqueOrThrow({ where: { id } });
    if (m.status !== 'FROZEN' || !m.frozenUntil) {
      throw new BadRequestException('Абонемент не заморожен');
    }

    // Продлеваем endDate на оставшиеся дни заморозки (если размораживаем досрочно)
    const now = new Date();
    const remainingDays = Math.max(
      0,
      Math.ceil((m.frozenUntil.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );
    const newEndDate = new Date(m.endDate);
    newEndDate.setDate(newEndDate.getDate() + remainingDays);

    return this.prisma.membership.update({
      where: { id },
      data: { status: 'ACTIVE', frozenUntil: null, endDate: newEndDate },
    });
  }

  async extend(id: string, days: number) {
    const m = await this.prisma.membership.findUniqueOrThrow({ where: { id } });
    const newEndDate = new Date(m.endDate);
    newEndDate.setDate(newEndDate.getDate() + days);
    return this.prisma.membership.update({
      where: { id },
      data: { endDate: newEndDate },
    });
  }
}
