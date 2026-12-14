import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { InviteStaffDto } from './dto/invite-staff.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private users: UsersService) {}

  @Roles(Role.OWNER, Role.MANAGER)
  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.users.findByTenant(user.tenantId!);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Get('club')
  findByClub(@CurrentUser() user: AuthUser) {
    return this.users.findByClub(user.clubId!);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER, Role.CLIENT)
  @Get('trainers')
  findTrainers(@CurrentUser() user: AuthUser) {
    return this.users.findTrainersByClub(user.clubId!);
  }

  @Roles(Role.TRAINER, Role.MANAGER, Role.OWNER)
  @Get('trainer-profile')
  getTrainerProfile(@CurrentUser() user: AuthUser) {
    return this.users.getTrainerProfile(user.id);
  }

  @Roles(Role.TRAINER, Role.MANAGER, Role.OWNER)
  @Patch('trainer-profile')
  updateTrainerProfile(@CurrentUser() user: AuthUser, @Body() body: any) {
    return this.users.updateTrainerProfile(user.id, body);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Post('invite')
  invite(@CurrentUser() user: AuthUser, @Body() dto: InviteStaffDto) {
    return this.users.invite(user.tenantId!, dto);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.users.updateProfile(id, body);
  }

  @Roles(Role.OWNER)
  @Patch(':id/deactivate')
  deactivate(@Param('id') id: string) {
    return this.users.deactivate(id);
  }

  @Roles(Role.OWNER)
  @Patch(':id/activate')
  activate(@Param('id') id: string) {
    return this.users.activate(id);
  }
}
