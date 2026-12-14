import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LeadsService {
  constructor(private prisma: PrismaService) {}

  findAll(clubId: string) {
    return this.prisma.lead.findMany({
      where: { clubId },
      include: { manager: { select: { id: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(data: {
    clubId: string; name: string; phone?: string; email?: string;
    source?: string; stage?: string; notes?: string; managerId?: string;
  }) {
    return this.prisma.lead.create({
      data: {
        clubId:    data.clubId,
        name:      data.name,
        phone:     data.phone,
        email:     data.email,
        source:    (data.source as any) ?? 'OTHER',
        stage:     (data.stage  as any) ?? 'NEW',
        notes:     data.notes,
        managerId: data.managerId ?? null,
      },
      include: { manager: { select: { id: true, fullName: true } } },
    });
  }

  updateStage(id: string, stage: string) {
    return this.prisma.lead.update({
      where: { id },
      data: { stage: stage as any },
      include: { manager: { select: { id: true, fullName: true } } },
    });
  }

  update(id: string, data: Partial<{ name: string; phone: string; notes: string; managerId: string; stage: string; source: string }>) {
    return this.prisma.lead.update({
      where: { id },
      data: {
        ...(data.name      !== undefined && { name: data.name }),
        ...(data.phone     !== undefined && { phone: data.phone }),
        ...(data.notes     !== undefined && { notes: data.notes }),
        ...(data.managerId !== undefined && { managerId: data.managerId }),
        ...(data.stage     !== undefined && { stage: data.stage as any }),
        ...(data.source    !== undefined && { source: data.source as any }),
      },
      include: { manager: { select: { id: true, fullName: true } } },
    });
  }

  remove(id: string) {
    return this.prisma.lead.delete({ where: { id } });
  }
}
