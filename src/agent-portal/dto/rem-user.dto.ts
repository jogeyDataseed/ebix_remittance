import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsBoolean,
  IsUUID,
  IsArray,
  IsEnum,
  ArrayNotEmpty,
} from 'class-validator';
import { Is, IsNull } from 'sequelize-typescript';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  password: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsUUID('4', { each: true })
  roleIds?: string[];

  @IsString()
  role_name: string;

  @IsOptional()
  @IsUUID('4', { each: true })
  agentUserIds?: string[];

  @IsOptional()
  @IsString()
  user_type: string;
}

export class UpdateUserDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsUUID('4', { each: true })
  roleIds?: string[];

  @IsOptional()
  @IsUUID('4', { each: true })
  agentUserIds?: string[];
}

export class SendEmailDto {
  @IsEmail()
  to: string;

  @IsNotEmpty()
  subject: string;

  @IsOptional()
  text?: string;

  @IsOptional()
  html?: string;
}

export enum ProductType {
  CARD_BUY = 'Card-Buy',
  CARD_SELL = 'Card-Sell',
  CARD_BUYSELL = 'Card-BuySell',
  CURRENCY_BUY = 'Currency-Buy',
  CURRENCY_SELL = 'Currency-Sell',
  CURRENCY_BUYSELL = 'Currency-BuySell',
  REMIT_BUY = 'Remit-Buy',
  REMIT_SELL = 'Remit-Sell',
  REMIT_BUYSELL = 'Remit-BuySell',
}
export class CreateSuperCheckerDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;

  @IsString()
  full_name: string;

  @IsNotEmpty()
  @IsString()
  phone_number: string;

  @IsArray()
  @ArrayNotEmpty({ message: 'Product types are required' })
  @IsEnum(ProductType, {
    each: true,
    message: `Product type must be one of the following values: ${Object.values(ProductType).join(', ')}`,
  })
  product_types: ProductType[];

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  agent_ids?: string[];

  @IsOptional()
  @IsBoolean()
  is_blocked?: boolean;
}

export class UpdateSuperCheckerDto {
  // @IsNotEmpty()
  // @IsEmail()
  // email: string; // used for finding user

  @IsOptional()
  @IsString()
  full_name?: string;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsString()
  phone_number?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  product_types?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  agent_ids?: string[];

  @IsOptional()
  @IsBoolean()
  is_blocked?: boolean;
}

export class CreateBranchAgentDto {
  @IsString()
  full_name: string;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @IsString()
  password: string;

  @IsString()
  address_city: string;

  @IsString()
  address_state: string;

  @IsString()
  address_branch: string;

  @IsString()
  phone_number: string;

  @IsNotEmpty({
    message:
      'Role must be one of the predefined values such as super_checker, admin_agent, branch_agent_checker, superadmin, branch_agent_both, branch_agent_maker, branch_agent_admin',
  })
  @IsEnum([
    'super_checker',
    'admin_agent',
    'branch_agent_checker',
    'superadmin',
    'co-admin',
    'branch_agent_both',
    'branch_agent_maker',
    'branch_agent_admin',
    'branch_agent_co_admin',
  ])
  role: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  agent_ids?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  checker_list?: string[];

  @IsOptional()
  @IsBoolean()
  is_blocked?: boolean;
}

export class UpdateBranchAgentDto {
  // @IsUUID()
  // user_id: string;

  @IsOptional()
  @IsString()
  full_name?: string;

  // @IsOptional()
  // @IsEmail()
  // email?: string;
  @IsOptional()
  @IsString()
  password: string;

  @IsOptional()
  @IsString()
  address_city?: string;

  @IsOptional()
  @IsString()
  address_state?: string;

  @IsOptional()
  @IsString()
  address_branch?: string;

  @IsOptional()
  @IsString()
  phone_number?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsEnum([
    'super_checker',
    'admin_agent',
    'branch_agent_checker',
    'superadmin',
    'branch_agent_both',
    'branch_agent_maker',
    'branch_agent_admin',
    'branch_agent_co_admin',
  ])
  role?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  agent_ids?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  checker_list?: string[];

  @IsOptional()
  @IsBoolean()
  is_blocked?: boolean;
}
