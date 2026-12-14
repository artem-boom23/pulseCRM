import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { MembersService } from './members.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser, Role } from '@pulse/shared';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('members')
export class MembersController {
  constructor(private members: MembersService) {}

  // Доступен CLIENT — возвращает собственный профиль по userId из токена
  @Roles(Role.CLIENT, Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.members.findByUserId(user.id);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get()
  findAll(@CurrentUser() user: AuthUser, @Query('search') search?: string, @Query('club') club?: string) {
    return this.members.findAll(user.tenantId!, search, club);
  }

  @Roles(Role.OWNER, Role.MANAGER, Role.TRAINER)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.members.findOne(id);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateMemberDto, @Query('club') club?: string) {
    return this.members.create(user.tenantId!, dto, club);
  }

  @Roles(Role.OWNER, Role.MANAGER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateMemberDto) {
    return this.members.update(id, dto);
  }

  @Roles(Role.OWNER)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.members.remove(id);
  }
}
