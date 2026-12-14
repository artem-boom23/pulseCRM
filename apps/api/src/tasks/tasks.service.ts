import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // Задачи назначенные конкретному сотруднику
  async myTasks(userId: string, done?: boolean) {
    return this.prisma.task.findMany({
      where: {
        assigneeId: userId,
        ...(done !== undefined && { isDone: done }),
      },
      include: {
        author: { select: { id: true, fullName: true } },
      },
      orderBy: [{ isDone: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  // Все задачи клуба (для менеджера)
  async clubTasks(clubId: string, done?: boolean) {
    return this.prisma.task.findMany({
      where: {
        clubId,
        ...(done !== undefined && { isDone: done }),
      },
      include: {
        author:   { select: { id: true, fullName: true } },
        assignee: { select: { id: true, fullName: true } },
      },
      orderBy: [{ isDone: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  create(data: { clubId: string; authorId: string; assigneeId: string; title: string; description?: string; dueDate?: string }) {
    return this.prisma.task.create({
      data: {
        clubId:      data.clubId,
        authorId:    data.authorId,
        assigneeId:  data.assigneeId,
        title:       data.title,
        description: data.description,
        dueDate:     data.dueDate ? new Date(data.dueDate) : undefined,
      },
      include: {
        author:   { select: { id: true, fullName: true } },
        assignee: { select: { id: true, fullName: true } },
      },
    });
  }

  async toggle(id: string, userId: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Задача не найдена');
    return this.prisma.task.update({
      where: { id },
      data: { isDone: !task.isDone, doneAt: task.isDone ? null : new Date() },
    });
  }

  async reschedule(id: string, dueDate: string | null) {
    await this.prisma.task.findUniqueOrThrow({ where: { id } });
    return this.prisma.task.update({
      where: { id },
      data: { dueDate: dueDate ? new Date(dueDate) : null },
      include: {
        author:   { select: { id: true, fullName: true } },
        assignee: { select: { id: true, fullName: true } },
      },
    });
  }

  async remove(id: string) {
    await this.prisma.task.findUniqueOrThrow({ where: { id } });
    return this.prisma.task.delete({ where: { id } });
  }
}
