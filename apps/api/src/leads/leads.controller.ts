import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leads')
export class LeadsController {
  constructor(private leads: LeadsService) {}

  @Roles(Role.MANAGER, Role.OWNER)
  @Get()
  findAll(@CurrentUser() user: AuthUser) {
    return this.leads.findAll(user.clubId!);
  }

  @Roles(Role.MANAGER, Role.OWNER)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: any) {
    return this.leads.create({ clubId: user.clubId!, ...body });
  }

  @Roles(Role.MANAGER, Role.OWNER)
  @Patch(':id/stage')
  updateStage(@Param('id') id: string, @Body('stage') stage: string) {
    return this.leads.updateStage(id, stage);
  }

  @Roles(Role.MANAGER, Role.OWNER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.leads.update(id, body);
  }

  @Roles(Role.MANAGER, Role.OWNER)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.leads.remove(id);
  }
}
