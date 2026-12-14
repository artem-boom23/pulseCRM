import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { InviteStaffDto } from './dto/invite-staff.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getTrainerProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, fullName: true, email: true, phone: true, role: true,
        trainer: {
          select: {
            id: true, specialty: true, bio: true,
            instagram: true, telegram: true, vk: true, youtube: true,
            workingHours: true,
          },
        },
      },
    });
    return user;
  }

  async updateTrainerProfile(userId: string, data: {
    phone?: string;
    specialty?: string;
    bio?: string;
    instagram?: string;
    telegram?: string;
    vk?: string;
    youtube?: string;
    workingHours?: any;
  }) {
    const { phone, ...trainerData } = data;

    if (phone !== undefined) {
      await this.prisma.user.update({ where: { id: userId }, data: { phone } });
    }

    const trainer = await this.prisma.trainer.findUnique({ where: { userId } });
    if (trainer) {
      await this.prisma.trainer.update({
        where: { userId },
        data: {
          ...(trainerData.specialty !== undefined && { specialty: trainerData.specialty }),
          ...(trainerData.bio !== undefined && { bio: trainerData.bio }),
          ...(trainerData.instagram !== undefined && { instagram: trainerData.instagram }),
          ...(trainerData.telegram !== undefined && { telegram: trainerData.telegram }),
          ...(trainerData.vk !== undefined && { vk: trainerData.vk }),
          ...(trainerData.youtube !== undefined && { youtube: trainerData.youtube }),
          ...(trainerData.workingHours !== undefined && { workingHours: trainerData.workingHours }),
        },
      });
    }

    return this.getTrainerProfile(userId);
  }

  findTrainersByClub(clubId: string) {
    return this.prisma.user.findMany({
      where: { clubId, role: 'TRAINER', isActive: true },
      select: {
        id: true,
        fullName: true,
        phone: true,
        trainer: {
          select: {
            id: true,
            specialty: true,
            bio: true,
            instagram: true,
            telegram: true,
            vk: true,
            youtube: true,
            workingHours: true,
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });
  }

  findByClub(clubId: string) {
    return this.prisma.user.findMany({
      where: { clubId },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
  }

  findByTenant(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId, role: { not: 'CLIENT' } },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
        jobTitle: true,
        description: true,
        sortOrder: true,
        club: { select: { id: true, name: true } },
        assignments: { include: { club: { select: { id: true, name: true } } } },
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async updateProfile(id: string, data: {
    fullName?: string; phone?: string; jobTitle?: string;
    description?: string; sortOrder?: number; role?: string;
  }) {
    return this.prisma.user.update({
      where: { id },
      data: {
        ...(data.fullName    !== undefined && { fullName: data.fullName }),
        ...(data.phone       !== undefined && { phone: data.phone || null }),
        ...(data.jobTitle    !== undefined && { jobTitle: data.jobTitle }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.sortOrder   !== undefined && { sortOrder: data.sortOrder }),
        ...(data.role        !== undefined && { role: data.role as any }),
      },
      select: {
        id: true, email: true, fullName: true, phone: true, role: true,
        isActive: true, jobTitle: true, description: true, sortOrder: true,
        club: { select: { id: true, name: true } },
      },
    });
  }

  async invite(tenantId: string, dto: InviteStaffDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Пользователь с таким email уже существует');

    // Временный пароль — в продакшене заменить на ссылку-инвайт
    const tempPassword = Math.random().toString(36).slice(2, 10);
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        fullName: dto.fullName,
        role: dto.role as any,
        passwordHash,
        tenantId,
        clubId: dto.clubId ?? null,
      },
      select: { id: true, email: true, fullName: true, role: true },
    });

    // В дев-режиме возвращаем пароль; продакшн — заменить на email-инвайт
    return { ...user, tempPassword };
  }

  async deactivate(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
  }

  async activate(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    return this.prisma.user.update({
      where: { id },
      data: { isActive: true },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
  }
}
