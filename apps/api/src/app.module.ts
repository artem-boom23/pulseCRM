import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { MembersModule } from './members/members.module';
import { MembershipsModule } from './memberships/memberships.module';
import { CheckinsModule } from './checkins/checkins.module';
import { ClassesModule } from './classes/classes.module';
import { ClubsModule } from './clubs/clubs.module';
import { PlansModule } from './plans/plans.module';
import { TenantsModule } from './tenants/tenants.module';
import { TasksModule } from './tasks/tasks.module';
import { LeadsModule } from './leads/leads.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    MembersModule,
    MembershipsModule,
    CheckinsModule,
    ClassesModule,
    ClubsModule,
    PlansModule,
    TenantsModule,
    TasksModule,
    LeadsModule,
  ],
})
export class AppModule {}
