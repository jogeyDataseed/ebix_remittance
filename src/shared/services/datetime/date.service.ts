// date.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class DateService {
  /**
   * Gets current time in IST (UTC+5:30) as ISO string
   * @returns ISO string with IST offset (e.g., "2025-07-05T17:03:00.000+05:30")
   */
  getCurrentTimeIST(): string {
    const now = new Date();
    // Add 5 hours and 30 minutes to convert UTC to IST
    now.setHours(now.getHours() + 5);
    now.setMinutes(now.getMinutes() + 30);
    return now.toISOString();
  }

  /**
   * Gets expiry date at 23:59:00 in UTC (timezone-safe)
   * @param daysFromNow Number of days to add
   * @returns ISO string (e.g., "2025-07-06T23:59:00.000Z") or null
   */
  getExpiryAt2359UTC(daysFromNow: number): string | null {
    if (daysFromNow < 0) return null;

    const date = new Date();
    date.setUTCDate(date.getUTCDate() + daysFromNow);
    date.setUTCHours(23, 59, 0, 0);
    return date.toISOString();
  }

  /**
   * Gets current time in UTC (unchanged)
   * @returns ISO string (e.g., "2025-07-05T11:33:00.000Z")
   */
  getCurrentTimeUTC(): string {
    return new Date().toISOString();
  }
}
