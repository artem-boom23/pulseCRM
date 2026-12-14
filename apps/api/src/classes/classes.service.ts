import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { BookingStatus, ClassSession } from '@pulse/shared';

@Injectable()
export class ClassesService {
  constructor(private prisma: PrismaService) {}

  getTrainerByUserId(userId: string) {
    return this.prisma.trainer.findUnique({ where: { userId } });
  }

  async schedule(
    clubId: string,
    from?: string,
    to?: string,
    memberId?: string,
    type?: string,
    trainerId?: string,
  ): Promise<ClassSession[]> {
    const start = from ? new Date(from) : new Date();
    const end = to ? new Date(to) : undefined;

    const sessions = await this.prisma.classSession.findMany({
      where: {
        clubId,
        startsAt: { gte: start, ...(end && { lte: end }) },
        ...(type && { type: type as any }),
        ...(trainerId && { trainerId }),
      },
      include: {
        trainer: { include: { user: { select: { id: true, fullName: true } } } },
        bookings: { where: { status: { not: 'CANCELLED' } } },
      },
      orderBy: { startsAt: 'asc' },
    });

    return sessions.map((s) => {
      const active = s.bookings;
      const mine = memberId ? active.find((b) => b.memberId === memberId) : undefined;
      return {
        id: s.id,
        title: s.title,
        type: s.type as any,
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt.toISOString(),
        capacity: s.capacity,
        trainerId: s.trainer?.userId ?? null,
        trainerName: s.trainer?.user.fullName ?? null,
        bookedCount: active.length,
        spotsLeft: Math.max(0, s.capacity - active.length),
        myBooking: mine ? { id: mine.id, status: mine.status as BookingStatus } : null,
      };
    });
  }

  createSession(clubId: string, dto: CreateSessionDto) {
    return this.prisma.classSession.create({
      data: {
        clubId,
        title: dto.title,
        ...(dto.type && { type: dto.type as any }),
        startsAt: new Date(dto.startsAt),
        endsAt: new Date(dto.endsAt),
        capacity: dto.capacity,
        trainerId: dto.trainerId ?? null,
      },
    });
  }

  async updateSession(id: string, dto: UpdateSessionDto) {
    await this.prisma.classSession.findUniqueOrThrow({ where: { id } });
    return this.prisma.classSession.update({
      where: { id },
      data: {
        ...(dto.title && { title: dto.title }),
        ...(dto.startsAt && { startsAt: new Date(dto.startsAt) }),
        ...(dto.endsAt && { endsAt: new Date(dto.endsAt) }),
        ...(dto.capacity && { capacity: dto.capacity }),
        ...(dto.trainerId !== undefined && { trainerId: dto.trainerId ?? null }),
      },
    });
  }

  async deleteSession(id: string) {
    await this.prisma.classSession.findUniqueOrThrow({ where: { id } });
    // Отменяем все записи перед удалением занятия
    await this.prisma.booking.updateMany({
      where: { sessionId: id, status: 'BOOKED' },
      data: { status: 'CANCELLED' },
    });
    return this.prisma.classSession.delete({ where: { id } });
  }

  async book(sessionId: string, memberId: string) {
    const session = await this.prisma.classSession.findUnique({
      where: { id: sessionId },
      include: { bookings: { where: { status: { not: 'CANCELLED' } } } },
    });
    if (!session) throw new NotFoundException('Занятие не найдено');
    if (session.startsAt < new Date()) throw new BadRequestException('Занятие уже началось');
    if (session.bookings.length >= session.capacity) {
      throw new ConflictException('Свободных мест нет');
    }

    return this.prisma.booking.upsert({
      where: { sessionId_memberId: { sessionId, memberId } },
      create: { sessionId, memberId, status: 'BOOKED' },
      update: { status: 'BOOKED' },
    });
  }

  async requestPersonalTraining(clubId: string, dto: { trainerId: string; memberId: string; startsAt: string }) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);

    const session = await this.prisma.classSession.create({
      data: {
        clubId,
        title: 'Персональная тренировка',
        type: 'PERSONAL' as any,
        startsAt,
        endsAt,
        capacity: 1,
        trainerId: dto.trainerId,
      },
    });

    return this.book(session.id, dto.memberId);
  }

  cancel(bookingId: string) {
    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });
  }

  // Тренер отмечает явку клиента
  async markAttended(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Запись не найдена');
    if (booking.status === 'CANCELLED') throw new BadRequestException('Запись отменена');
    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'ATTENDED' },
    });
  }

  // Статистика по всему клубу (для MANAGER/OWNER)
  async clubStats(clubId: string, from: Date, to: Date) {
    const periodMs = to.getTime() - from.getTime();
    const prevFrom = new Date(from.getTime() - periodMs);
    const prevTo   = new Date(from);

    const count = async (f: Date, t: Date) => {
      const rows = await this.prisma.classSession.groupBy({
        by: ['type'],
        where: { clubId, startsAt: { gte: f, lte: t } },
        _count: true,
      });
      const get = (type: string) => rows.find((r) => r.type === type)?._count ?? 0;
      return { group: get('GROUP'), personal: get('PERSONAL'), trial: get('TRIAL_PERSONAL') };
    };

    const [cur, prev] = await Promise.all([count(from, to), count(prevFrom, prevTo)]);
    const delta = (c: number, p: number) => (p === 0 ? null : Math.round(((c - p) / p) * 100));

    return {
      group:         cur.group,
      personal:      cur.personal,
      trial:         cur.trial,
      deltaGroup:    delta(cur.group,    prev.group),
      deltaPersonal: delta(cur.personal, prev.personal),
      deltaTrial:    delta(cur.trial,    prev.trial),
    };
  }

  // Статистика тренера за период + сравнение с предыдущим периодом
  async trainerStats(trainerId: string, from: Date, to: Date) {
    const periodMs = to.getTime() - from.getTime();
    const prevFrom = new Date(from.getTime() - periodMs);
    const prevTo = new Date(from);

    const count = async (f: Date, t: Date) => {
      const rows = await this.prisma.classSession.groupBy({
        by: ['type'],
        where: { trainerId, startsAt: { gte: f, lte: t } },
        _count: true,
      });
      const get = (type: string) => rows.find((r) => r.type === type)?._count ?? 0;
      return { group: get('GROUP'), personal: get('PERSONAL'), trial: get('TRIAL_PERSONAL') };
    };

    const [cur, prev] = await Promise.all([count(from, to), count(prevFrom, prevTo)]);

    const delta = (c: number, p: number) =>
      p === 0 ? null : Math.round(((c - p) / p) * 100);

    return {
      group: cur.group,
      personal: cur.personal,
      trial: cur.trial,
      deltaGroup: delta(cur.group, prev.group),
      deltaPersonal: delta(cur.personal, prev.personal),
      deltaTrial: delta(cur.trial, prev.trial),
    };
  }

  // Список записавшихся на конкретное занятие (для тренера)
  async sessionRoster(sessionId: string) {
    const session = await this.prisma.classSession.findUnique({
      where: { id: sessionId },
      include: {
        bookings: {
          include: {
            member: { select: { id: true, fullName: true, phone: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!session) throw new NotFoundException('Занятие не найдено');
    return session.bookings;
  }
}
