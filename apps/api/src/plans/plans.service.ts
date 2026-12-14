import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePlanDto } from './dto/create-plan.dto';

@Injectable()
export class PlansService {
  constructor(private prisma: PrismaService) {}

  listByTenant(tenantId: string, includeInactive = false) {
    return this.prisma.plan.findMany({
      where: {
        tenantId,
        ...(!includeInactive && { isActive: true }),
      },
      orderBy: { priceCents: 'asc' },
    });
  }

  findOne(id: string) {
    return this.prisma.plan.findUniqueOrThrow({ where: { id } });
  }

  create(tenantId: string, dto: CreatePlanDto) {
    return this.prisma.plan.create({
      data: {
        tenantId,
        name: dto.name,
        priceCents: dto.priceCents,
        durationDays: dto.durationDays,
        visitLimit: dto.visitLimit ?? null,
        clubId: dto.clubId ?? null,
      },
    });
  }

  async update(id: string, dto: Partial<CreatePlanDto> & { isActive?: boolean }) {
    await this.prisma.plan.findUniqueOrThrow({ where: { id } });
    return this.prisma.plan.update({ where: { id }, data: dto });
  }

  async deactivate(id: string) {
    await this.prisma.plan.findUniqueOrThrow({ where: { id } });
    return this.prisma.plan.update({ where: { id }, data: { isActive: false } });
  }
}
