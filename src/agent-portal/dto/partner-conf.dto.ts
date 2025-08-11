import { IsUUID, IsString, IsBoolean, IsOptional } from 'class-validator';

export class CreatePartnerConfigurationDto {
  @IsUUID()
  partner_id: string;

  @IsString()
  pem_s3_key: string;

  @IsString()
  webhook_url: string;

  @IsOptional()
  @IsString()
  api_key?: string;

  @IsOptional()
  @IsString()
  partner_name?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
