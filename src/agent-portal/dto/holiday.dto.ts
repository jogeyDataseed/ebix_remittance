import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateHolidayDto {
  @IsString()
  @IsNotEmpty()
  holidayName: string;

  @IsDateString()
  @IsNotEmpty()
  date: Date;

  @IsOptional()
  year?: number;

  @IsOptional()
  isActive?: boolean;
}

export class UpdateHolidayDto extends PartialType(CreateHolidayDto) {}
