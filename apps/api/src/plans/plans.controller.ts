import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { PlansService } from './plans.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('plans')
export class PlansController {
  constructor(private plans: PlansService) {}

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER, Role.CLIENT)
  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('all') all?: string,
  ) {
    return this.plans.listByTenant(user.tenantId!, all === 'true');
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.plans.findOne(id);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePlanDto) {
    return this.plans.create(user.tenantId!, dto);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.plans.update(id, dto);
  }

  @Roles(Role.OWNER)
  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.plans.deactivate(id);
  }
}
