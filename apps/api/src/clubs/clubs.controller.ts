import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ClubsService } from './clubs.service';
import { CreateClubDto } from './dto/create-club.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard)
@Controller('clubs')
export class ClubsController {
  constructor(private clubs: ClubsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.clubs.listByTenant(user.tenantId!);
  }

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthUser) {
    return this.clubs.dashboardStats(user.clubId!, user.tenantId!);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateClubDto) {
    return this.clubs.create(user.tenantId!, dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Role.OWNER, Role.MANAGER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateClubDto>) {
    return this.clubs.update(id, dto);
  }
}
