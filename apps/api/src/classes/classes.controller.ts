import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ClassesService } from './classes.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(private classes: ClassesService) {}

  @Roles(Role.TRAINER, Role.OWNER, Role.MANAGER)
  @Get('my-stats')
  async myStats(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const now = new Date();
    const toDate = to ? new Date(to) : now;
    const fromDate = from ? new Date(from) : new Date(now.getFullYear(), now.getMonth(), 1);

    if (user.role === Role.TRAINER) {
      const trainer = await this.classes.getTrainerByUserId(user.id);
      if (!trainer) return { group: 0, personal: 0, trial: 0, deltaGroup: null, deltaPersonal: null, deltaTrial: null };
      return this.classes.trainerStats(trainer.id, fromDate, toDate);
    }

    // MANAGER / OWNER — статистика по всему клубу
    return this.classes.clubStats(user.clubId!, fromDate, toDate);
  }

  // clubId query param позволяет CLIENT указать клуб явно (homeClubId)
  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER, Role.CLIENT)
  @Get('schedule')
  schedule(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('memberId') memberId?: string,
    @Query('clubId') clubId?: string,
    @Query('type') type?: string,
    @Query('trainerId') trainerId?: string,
  ) {
    const resolvedClubId = clubId ?? user.clubId;
    if (!resolvedClubId) return [];
    return this.classes.schedule(resolvedClubId, from, to, memberId, type, trainerId);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get('sessions/:id/roster')
  roster(@Param('id') id: string) {
    return this.classes.sessionRoster(id);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Post('sessions')
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateSessionDto) {
    return this.classes.createSession(user.clubId!, dto);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Patch('sessions/:id')
  update(@Param('id') id: string, @Body() dto: UpdateSessionDto) {
    return this.classes.updateSession(id, dto);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Delete('sessions/:id')
  deleteSession(@Param('id') id: string) {
    return this.classes.deleteSession(id);
  }

  @Roles(Role.CLIENT)
  @Post('personal-request')
  requestPersonal(
    @CurrentUser() user: AuthUser,
    @Body() body: { trainerId: string; memberId: string; startsAt: string },
  ) {
    return this.classes.requestPersonalTraining(user.clubId!, body);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER, Role.CLIENT)
  @Post('sessions/:id/book/:memberId')
  book(@Param('id') id: string, @Param('memberId') memberId: string) {
    return this.classes.book(id, memberId);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER, Role.CLIENT)
  @Delete('bookings/:bookingId')
  cancel(@Param('bookingId') bookingId: string) {
    return this.classes.cancel(bookingId);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Patch('bookings/:bookingId/attend')
  attend(@Param('bookingId') bookingId: string) {
    return this.classes.markAttended(bookingId);
  }
}
