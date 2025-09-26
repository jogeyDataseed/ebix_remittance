import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsString, IsOptional } from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({
    description: 'Role name (unique)',
    example: 'admin',
  })
  @IsString()
  role_name: string;

  @ApiPropertyOptional({
    description: 'UUID of the user creating the role',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  created_by?: string; // optional, only if you track who created it
}

export class UpdateRoleDto {
  @ApiProperty({
    description: 'UUID of the role to update',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiPropertyOptional({
    description: 'Updated role name',
    example: 'checker',
  })
  @IsString()
  @IsOptional()
  role_name?: string;

  @ApiPropertyOptional({
    description: 'UUID of the user updating the role',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  updated_by?: string;
}

export class DeleteRoleDto {
  @ApiProperty({
    description: 'UUID of the role to delete',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  id: string;

  @ApiProperty({
    description: 'UUID of the user deleting the role',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  deleted_by: string;
}

export class RoleResponseDto {
  @ApiProperty({
    description: 'Role ID (UUID)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Role name',
    example: 'maker',
  })
  role_name: string;
}
