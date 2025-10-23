import {
  Injectable,
  Logger,
  Inject,
  NotFoundException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { CurrencyRate } from '../../../database/models/currency_rates.model';
import {
  CreateOrUpdateCurrencyRateDto,
  UpdateCurrencyRateDto,
} from '../../dto/currency-rate.dto';
import axios from 'axios';

@Injectable()
export class CurrencyRateService {
  private readonly logger = new Logger(CurrencyRateService.name);

  constructor(
    @Inject('CURRENCY_RATE_REPOSITORY')
    private readonly currencyRateModel: typeof CurrencyRate,
  ) {}

  async pullLiveRates(): Promise<void> {
    try {
      const data = new URLSearchParams();
      data.append(
        'Data',
        JSON.stringify({
          MerchantId: process.env.RATE_API_MERCHANT_ID,
          Data: process.env.RATE_API_DATA,
        }),
      );

      const response = await axios.post(process.env.RATE_API, data.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Cookie: 'ASP.NET_SessionId=ztwkjlmwxwl0bdoov20sz4ux',
        },
      });

      if (response.status === 200 && response.data?.rates?.IBRRates) {
        const rates = response.data.rates.IBRRates;

        const existingCurrencyCodes = (
          await this.currencyRateModel.findAll({
            attributes: ['currency_code'],
          })
        ).map((el) => el.currency_code);

        const promises = rates.map((el) => {
          if (existingCurrencyCodes.includes(el.CurrencyCode)) {
            return this.currencyRateModel.update(
              {
                card_buy_rate: el.Buy_IBRRate,
                card_sell_rate: el.Sell_IBRRate,
              },
              { where: { currency_code: el.CurrencyCode } },
            );
          } else {
            return this.currencyRateModel.create({
              currency_code: el.currency_code,
              card_buy_rate: el.Buy_IBRRate,
              card_sell_rate: el.Sell_IBRRate,
            });
          }
        });

        await Promise.all(promises);
      }
    } catch (error) {
      this.logger.error('Error In Pull Live Rates API', error);
    }
  }

  // async getAllRates(): Promise<CurrencyRate[]> {
  //   return this.currencyRateModel.findAll();
  // }

  // currency-rate.service.ts

  async getAllRates(marginType?: 'percentage' | 'number'): Promise<any[]> {
    const rates = await this.currencyRateModel.findAll();
    if (!marginType) {
      throw new HttpException(
        'Please provide margin_type in query (percentage or number)',
        HttpStatus.BAD_REQUEST,
      );
    }

    return rates.map((rate: any) => {
      const margins = rate.time_wise_margin;

      if (!margins || !margins.margin_type) {
        throw new HttpException(
          `Margin type missing for currency ${rate.currency_code}. Please add margin_type first.`,
          HttpStatus.BAD_REQUEST,
        );
      }

      const storedType = margins.margin_type;

      // If both same → return as-is
      if (storedType === marginType) return rate;

      const convertedMargin: any = { ...margins, margin_type: marginType };

      // Convert only time-wise keys (skip non-time keys)
      Object.keys(margins).forEach((key) => {
        const isTimeSlot = /^\d+(\.\d+)?-\d+(\.\d+)?$/i.test(key);
        if (!isTimeSlot) return;

        const value = parseFloat(margins[key]);

        if (storedType === 'number' && marginType === 'percentage') {
          convertedMargin[key] = value / 100;
        } else if (storedType === 'percentage' && marginType === 'number') {
          convertedMargin[key] = value * 100;
        }
      });

      return {
        ...rate.toJSON(),
        time_wise_margin: convertedMargin,
      };
    });
  }

  async updateRateMargin(
    currency_code: string,
    dto: CreateOrUpdateCurrencyRateDto,
  ) {
    return this.currencyRateModel.update(dto, { where: { currency_code } });
  }
  async getByCode(currency_code: string) {
    return this.currencyRateModel.findOne({ where: { currency_code } });
  }
  async updateTimeWiseMargin(dto: UpdateCurrencyRateDto) {
    const { currency_code, time_wise_margin } = dto;

    const record = await this.currencyRateModel.findOne({
      where: { currency_code },
    });

    if (!record) {
      throw new NotFoundException(`Currency ${currency_code} not found`);
    }

    record.time_wise_margin = time_wise_margin;
    await record.save();

    return {
      message: 'Time-wise margin updated successfully',
      data: record,
    };
  }
}
