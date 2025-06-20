import { IsUUID, IsString, IsIn } from 'class-validator';

export class CreatePartnerConfigurationDto {
  @IsUUID()
  partner_id: string;

  @IsString()
  pem_s3_key: string;

  @IsString()
  webhook_url: string;
}
