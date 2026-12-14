import { IsString } from 'class-validator';

export class AssignMembershipDto {
  @IsString()
  planId!: string;
}
