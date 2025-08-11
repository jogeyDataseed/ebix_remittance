import { ApiProperty, PartialType } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsEnum,
  IsUUID,
  IsOptional,
  IsBoolean,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({
    description: 'User email (unique)',
    example: 'maker@dataseedtech.com',
  })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'password', example: '' })
  @IsString()
  password: string;

  @ApiProperty({
    description: 'Role ID',
    example: '',
  })
  // @IsUUID()
  role_id: string;

  @ApiProperty({
    description: 'Business type',
    example: 'large_enterprise',
    enum: ['cash&carry', 'large_enterprise'],
  })
  @IsEnum(['cash&carry', 'large_enterprise'])
  business_type: string;

  @ApiProperty({
    description: 'Branch ID',
    example: '',
  })
  // @IsUUID()
  branch_id: string;

  @ApiProperty({
    description: 'Bank Account ID',
    example: '',
  })
  // @IsUUID()
  @IsOptional()
  bank_account_id?: string;

  @ApiProperty({ description: 'Is Active', example: true })
  @IsBoolean()
  is_active: boolean;
}

export class UpdateUserDto {
  @ApiProperty({ example: 'updatedemail@dataseedtech.com', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiProperty({
    description: 'New password',
    example: 'newPassword123',
    required: false,
  })
  @IsString()
  @IsOptional()
  password?: string;

  @ApiProperty({
    example: '333cd780-af26-42f4-b9f5-0934fcf8936f',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  role_id?: string;

  @ApiProperty({
    example: 'cash&carry',
    required: false,
    enum: ['cash&carry', 'large_enterprise'],
  })
  @IsEnum(['cash&carry', 'large_enterprise'])
  @IsOptional()
  business_type?: string;

  @ApiProperty({
    example: '7cfa494d-ea85-496d-92ec-0a35a359e556',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  branch_id?: string;

  // @ApiProperty({ example: "bc7cb89f-56b0-4bc6-9e22-80c0d55dc754", required: false })
  // @IsUUID()
  // @IsOptional()
  // product_id?: string;

  @ApiProperty({
    example: 'bc7cb89f-56b0-4bc6-9e22-80c0d55dc754',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  updated_by?: string;

  @ApiProperty({ example: true, required: false })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}

export class SendEmailDto {
  @ApiProperty({
    description: 'Recipient email address',
    example: 'recipient@example.com',
  })
  @IsEmail()
  to: string;

  @ApiProperty({
    description: 'Email subject',
    example: 'Password Reset Request',
  })
  @IsString()
  subject: string;

  @ApiProperty({
    description: 'Plain text content of the email',
    example: 'Click the link to reset your password.',
  })
  @IsString()
  text: string;

  @ApiProperty({
    description: 'HTML content of the email',
    example:
      '<p>Click <a href="http://example.com/reset-password">here</a> to reset your password.</p>',
  })
  @IsString()
  html: string;
}
