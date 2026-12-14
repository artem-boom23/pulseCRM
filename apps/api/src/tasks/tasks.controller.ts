import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
  constructor(private tasks: TasksService) {}

  // Тренер/ресепшен — видит только свои задачи
  @Roles(Role.TRAINER, Role.MANAGER, Role.OWNER)
  @Get('my')
  my(@CurrentUser() user: AuthUser, @Query('done') done?: string) {
    const doneFilter = done === 'true' ? true : done === 'false' ? false : undefined;
    return this.tasks.myTasks(user.id, doneFilter);
  }

  // Менеджер/владелец — все задачи клуба
  @Roles(Role.MANAGER, Role.OWNER)
  @Get()
  all(@CurrentUser() user: AuthUser, @Query('done') done?: string) {
    const doneFilter = done === 'true' ? true : done === 'false' ? false : undefined;
    return this.tasks.clubTasks(user.clubId!, doneFilter);
  }

  // Создать задачу (менеджер или владелец)
  @Roles(Role.MANAGER, Role.OWNER)
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: { assigneeId: string; title: string; description?: string; dueDate?: string },
  ) {
    return this.tasks.create({
      clubId: user.clubId!,
      authorId: user.id,
      ...body,
    });
  }

  // Отметить выполненной / снять отметку
  @Roles(Role.TRAINER, Role.MANAGER, Role.OWNER)
  @Patch(':id/toggle')
  toggle(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.tasks.toggle(id, user.id);
  }

  // Перенести задачу на другую дату
  @Roles(Role.MANAGER, Role.OWNER)
  @Patch(':id')
  reschedule(@Param('id') id: string, @Body() body: { dueDate?: string | null }) {
    return this.tasks.reschedule(id, body.dueDate ?? null);
  }

  // Удалить задачу
  @Roles(Role.MANAGER, Role.OWNER)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.tasks.remove(id);
  }
}
