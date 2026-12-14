import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { SessionType } from '@pulse/shared';

export class CreateSessionDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsEnum(SessionType)
  type?: SessionType;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;

  @IsInt()
  @Min(1)
  capacity!: number;

  @IsOptional()
  @IsString()
  trainerId?: string;
}
