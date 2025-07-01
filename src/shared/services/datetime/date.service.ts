import { Injectable } from '@nestjs/common';
import moment = require('moment-timezone'); // Note the different import syntax

@Injectable()
export class DateService {
  private readonly DB_FORMAT = 'YYYY-MM-DD HH:mm:ss';
  private readonly DATE_ONLY_FORMAT = 'YYYY-MM-DD';

  getCurrentDateTime(): string {
    return moment().utc().format(this.DB_FORMAT);
  }
  addDaysToCurrent(daysToAdd: number): string {
    return moment().utc().add(daysToAdd, 'days').format(this.DB_FORMAT);
  }

  convertToDateOnly(utcDateTime: string): string {
    return moment.utc(utcDateTime).format(this.DATE_ONLY_FORMAT);
  }
  convertToDate(dateInput: string | Date): Date {
    return moment(dateInput).utc().startOf('day').toDate();
  }
}
