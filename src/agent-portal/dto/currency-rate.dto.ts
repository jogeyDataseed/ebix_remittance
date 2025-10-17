import { IsString, IsNumber, IsOptional, IsObject } from 'class-validator';

export class CreateOrUpdateCurrencyRateDto {
  @IsString()
  currency_code: string;

  @IsNumber()
  card_buy_rate: number;

  @IsNumber()
  card_sell_rate: number;

  @IsOptional()
  @IsNumber()
  holiday_margin?: number;

  @IsOptional()
  @IsObject()
  time_wise_margin?: Record<string, number>;
}

export class UpdateCurrencyRateDto {
  @IsString()
  currency_code: string;

  @IsObject()
  time_wise_margin: Record<string, number>;
}
