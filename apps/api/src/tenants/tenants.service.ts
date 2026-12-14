import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.tenant.findMany({
      include: { _count: { select: { clubs: true, members: true, users: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  findOne(id: string) {
    return this.prisma.tenant.findUniqueOrThrow({
      where: { id },
      include: {
        clubs: { select: { id: true, name: true, address: true } },
        _count: { select: { members: true, users: true } },
      },
    });
  }

  create(dto: CreateTenantDto) {
    return this.prisma.tenant.create({ data: dto });
  }

  update(id: string, dto: Partial<CreateTenantDto> & { isActive?: boolean; plan?: string }) {
    return this.prisma.tenant.update({ where: { id }, data: dto as any });
  }

  toggle(id: string, isActive: boolean) {
    return this.prisma.tenant.update({ where: { id }, data: { isActive } });
  }
}
