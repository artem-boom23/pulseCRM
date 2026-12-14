import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { MembershipsService } from './memberships.service';
import { AssignMembershipDto } from './dto/assign-membership.dto';
import { FreezeMembershipDto } from './dto/freeze-membership.dto';
import { ExtendMembershipDto } from './dto/extend-membership.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('memberships')
export class MembershipsController {
  constructor(private memberships: MembershipsService) {}

  // CLIENT может смотреть свои абонементы
  @Roles(Role.CLIENT, Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get('member/:memberId')
  findByMember(@Param('memberId') memberId: string) {
    return this.memberships.findByMember(memberId);
  }

  @Roles(Role.CLIENT, Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.memberships.findOne(id);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Post('member/:memberId/assign')
  assign(@Param('memberId') memberId: string, @Body() dto: AssignMembershipDto) {
    return this.memberships.assign(memberId, dto.planId);
  }

  // CLIENT может заморозить/разморозить собственный абонемент
  @Roles(Role.CLIENT, Role.OWNER, Role.MANAGER)
  @Post(':id/freeze')
  freeze(@Param('id') id: string, @Body() dto: FreezeMembershipDto) {
    return this.memberships.freeze(id, new Date(dto.until));
  }

  @Roles(Role.CLIENT, Role.OWNER, Role.MANAGER)
  @Post(':id/unfreeze')
  unfreeze(@Param('id') id: string) {
    return this.memberships.unfreeze(id);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Post(':id/extend')
  extend(@Param('id') id: string, @Body() dto: ExtendMembershipDto) {
    return this.memberships.extend(id, dto.days);
  }
}
