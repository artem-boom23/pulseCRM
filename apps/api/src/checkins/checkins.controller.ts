import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CheckinsService } from './checkins.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('checkins')
export class CheckinsController {
  constructor(private checkins: CheckinsService) {}

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Post('member/:memberId')
  checkIn(@CurrentUser() user: AuthUser, @Param('memberId') memberId: string) {
    return this.checkins.checkIn(memberId, user.clubId!);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Post(':id/checkout')
  checkOut(@Param('id') id: string) {
    return this.checkins.checkOut(id);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get('inside')
  inside(@CurrentUser() user: AuthUser) {
    return this.checkins.whoIsInside(user.clubId!);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get('today')
  todayStats(@CurrentUser() user: AuthUser) {
    return this.checkins.todayStats(user.clubId!);
  }

  // История доступна CLIENT (его собственные визиты) и персоналу
  @Roles(Role.CLIENT, Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get('member/:memberId/history')
  history(@Param('memberId') memberId: string, @Query('limit') limit?: string) {
    return this.checkins.history(memberId, limit ? parseInt(limit) : 20);
  }
}
