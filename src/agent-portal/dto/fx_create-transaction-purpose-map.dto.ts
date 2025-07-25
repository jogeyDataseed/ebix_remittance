import { IsUUID, IsOptional } from 'class-validator';

export class CreateTransactionPurposeMapDto {
  @IsUUID()
  transaction_type_id: string;

  @IsUUID()
  purpose_id: string;

  @IsUUID()
  @IsOptional()
  created_by?: string;

  @IsOptional()
  created_at?: Date;
}
export class UpdateTransactionPurposeMapDto {
  @IsUUID()
  @IsOptional()
  transaction_type_id?: string;

  @IsUUID()
  @IsOptional()
  purpose_id?: string;

  @IsUUID()
  @IsOptional()
  updated_by?: string;

  @IsOptional()
  updated_at?: Date;
}
