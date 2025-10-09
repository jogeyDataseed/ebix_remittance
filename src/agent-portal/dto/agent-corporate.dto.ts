import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsNotEmpty,
  IsUUID,
  IsDateString,
} from 'class-validator';

export class CreateAgentCorporateDto {
  @ApiProperty({
    description: 'Name of the corporate entity',
    example: 'Acme Corporation',
  })
  @IsNotEmpty()
  @IsString()
  entity_name: string;

  @ApiProperty({
    description: 'PAN number of the entity',
    example: 'ABCDE1234F',
  })
  @IsNotEmpty()
  @IsString()
  pan_number: string;

  @ApiProperty({
    description: 'Date of incorporation',
    example: '2020-05-01',
  })
  @IsNotEmpty()
  @IsDateString()
  date_of_incorporation: Date;

  @ApiProperty({
    description: 'Type of entity, e.g., Corporate or Proprietor',
    example: 'Corporate',
  })
  @IsNotEmpty()
  @IsString()
  entity_type: string;

  @ApiProperty({
    description: 'Corporate Identification Number (CIN)',
    example: 'U12345MH2020PTC123456',
  })
  @IsNotEmpty()
  @IsString()
  cin: string;

  @ApiProperty({
    description: 'Address of the corporate entity',
    example: '123, MG Road, Mumbai, Maharashtra',
  })
  @IsNotEmpty()
  @IsString()
  address: string;

  @ApiProperty({
    description: 'ID of the user who created the record',
    example: 'a5b6482b-1a22-4e59-a123-b4d7d0bb60a2',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  created_by?: string;

  @ApiProperty({
    description: 'ID of the user who updated the record',
    example: 'a5b6482b-1a22-4e59-a123-b4d7d0bb60a2',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  updated_by?: string;

  @IsNotEmpty()
  @IsUUID()
  owner_id: string;

  @IsNotEmpty()
  @IsString()
  owner_type: string;
}

export class UpdateAgentCorporateDto {
  @ApiProperty({
    description: 'Name of the corporate entity',
    example: 'Acme Corporation',
    required: false,
  })
  @IsOptional()
  @IsString()
  entity_name?: string;

  @ApiProperty({
    description: 'PAN number of the entity',
    example: 'ABCDE1234F',
    required: false,
  })
  @IsOptional()
  @IsString()
  pan_number?: string;

  @ApiProperty({
    description: 'Date of incorporation',
    example: '2020-05-01',
    required: false,
  })
  @IsOptional()
  @IsDateString()
  date_of_incorporation: Date;

  @ApiProperty({
    description: 'Type of entity, e.g., Corporate or Proprietor',
    example: 'Corporate',
    required: false,
  })
  @IsOptional()
  @IsString()
  entity_type?: string;

  @ApiProperty({
    description: 'Corporate Identification Number (CIN)',
    example: 'U12345MH2020PTC123456',
    required: false,
  })
  @IsOptional()
  @IsString()
  cin?: string;

  @ApiProperty({
    description: 'Address of the corporate entity',
    example: '123, MG Road, Mumbai, Maharashtra',
    required: false,
  })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({
    description: 'ID of the user who updated the record',
    example: 'a5b6482b-1a22-4e59-a123-b4d7d0bb60a2',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  updated_by?: string;

  @IsOptional()
  @IsUUID()
  owner_id: string;

  @IsOptional()
  @IsString()
  owner_type: string;
}
