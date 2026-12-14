import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Injectable()
export class MembersService {
  constructor(private prisma: PrismaService) {}

  // Единая база клиентов на всю сеть. Опционально фильтруем по домашнему филиалу.
  async findAll(tenantId: string, search?: string, homeClubId?: string) {
    return this.prisma.member.findMany({
      where: {
        tenantId,
        ...(homeClubId && { homeClubId }),
        ...(search && {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
          ],
        }),
      },
      include: {
        homeClub: true,
        memberships: { orderBy: { endDate: 'desc' }, take: 1, include: { plan: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUserId(userId: string) {
    const member = await this.prisma.member.findUnique({
      where: { userId },
      include: { homeClub: true, memberships: { include: { plan: true }, orderBy: { startDate: 'desc' }, take: 1 } },
    });
    if (!member) throw new UnprocessableEntityException('Профиль клиента не найден. Обратитесь к администратору.');
    return member;
  }

  async findOne(id: string) {
    const member = await this.prisma.member.findUnique({
      where: { id },
      include: { homeClub: true, memberships: { include: { plan: true } }, checkIns: { include: { club: true } } },
    });
    if (!member) throw new NotFoundException('Клиент не найден');
    return member;
  }

  // Клиент создаётся в сети; домашний филиал — необязателен
  create(tenantId: string, dto: CreateMemberDto, homeClubId?: string) {
    return this.prisma.member.create({ data: { ...dto, tenantId, homeClubId: homeClubId ?? null } });
  }

  update(id: string, dto: UpdateMemberDto) {
    return this.prisma.member.update({ where: { id }, data: dto });
  }

  remove(id: string) {
    return this.prisma.member.delete({ where: { id } });
  }
}
