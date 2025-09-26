import { IsUUID, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserRoleDto {
  @ApiProperty({ example: 'uuid-of-user', description: 'User ID' })
  @IsUUID()
  @IsNotEmpty()
  user_id: string;

  @ApiProperty({ example: 'uuid-of-role', description: 'Role ID' })
  @IsUUID()
  @IsNotEmpty()
  role_id: string;
}

export class UpdateUserRoleDto {
  @ApiProperty({
    example: 'uuid-of-user',
    description: 'User ID',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  user_id?: string;

  @ApiProperty({
    example: 'uuid-of-role',
    description: 'Role ID',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  role_id?: string;
}
