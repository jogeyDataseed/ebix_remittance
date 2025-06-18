import { IsUUID, IsString, IsIn } from 'class-validator';

export class CreatePartnerEnvironmentDto {
  @IsUUID()
  partner_id: string;

  @IsIn(['dev', 'uat', 'prod'])
  env: string;

  @IsString()
  pem_s3_key: string;

  @IsString()
  webhook_url: string;
}
