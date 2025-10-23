import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { CurrencyRateService } from '../../services/currency_rates/currency_rates.service';
import {
  CreateOrUpdateCurrencyRateDto,
  UpdateCurrencyRateDto,
} from '../../dto/currency-rate.dto';

@Controller('currency-rate')
export class CurrencyRateController {
  constructor(private readonly currencyRateService: CurrencyRateService) {}

  @Post('pull-live')
  async pullLiveRates() {
    await this.currencyRateService.pullLiveRates();
    return { message: 'Live rates pulled successfully' };
  }

  @Get()
  async getAllRates(
    @Query('margin_type') marginType?: 'percentage' | 'number',
  ) {
    console.log('first', marginType);
    return this.currencyRateService.getAllRates(marginType);
  }

  @Post('update-margin/:currencyCode')
  async updateRateMargin(
    @Param('currencyCode') currencyCode: string,
    @Body() dto: CreateOrUpdateCurrencyRateDto,
  ) {
    await this.currencyRateService.updateRateMargin(currencyCode, dto);
    return { message: 'Margin updated successfully' };
  }

  @Get(':currency_code')
  async getByCode(@Param('currency_code') currency_code: string) {
    return this.currencyRateService.getByCode(currency_code);
  }

  @Patch('update-timewise')
  async updateTimeWise(@Body() dto: UpdateCurrencyRateDto) {
    return this.currencyRateService.updateTimeWiseMargin(dto);
  }
}
