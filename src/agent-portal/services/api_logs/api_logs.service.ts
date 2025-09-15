import { Inject, Injectable } from '@nestjs/common';
import { ApiLog } from '../../../database/models/api_logs.model';

@Injectable()
export class ApiLoggerService {
  constructor(
    @Inject('API_LOG_REPOSITORY')
    private readonly apiLogModel: typeof ApiLog,
  ) {}

  async logApiCall(
    apiName: string,
    request: {
      url: string;
      method: string;
      body?: any;
      headers?: Record<string, string>;
      document_id?: string;
      order_id?: string;
      profile_id?: string;
    },
    response?: {
      status?: number;
      body?: any;
      headers?: Record<string, string>;
    },
    error?: Error,
  ): Promise<ApiLog> {
    const startTime = Date.now();

    try {
      const log = await this.apiLogModel.create({
        api_name: apiName,
        request_url: request.url,
        request_method: request.method,
        request_body: JSON.stringify(request.body || {}),
        request_headers: JSON.stringify(request.headers || {}),
        response_status: response?.status,
        response_body: JSON.stringify(response?.body || {}),
        response_headers: JSON.stringify(response?.headers || {}),
        error_message: error?.message,
        duration_ms: Date.now() - startTime,
        document_id: request?.document_id,
        order_id: request?.order_id,
        profile_id: request?.profile_id,
      });

      return log;
    } catch (loggerError) {
      throw loggerError;
    }
  }
  async getLogsFromTable(
    tableName: string,
    orderBy: string,
    limit: number,
    whereClause: Record<string, any> = {},
  ) {
    const query = this.apiLogModel.sequelize.getQueryInterface().queryGenerator;

    // Build WHERE condition
    const whereCondition = Object.keys(whereClause).length
      ? `WHERE ${Object.entries(whereClause)
          .map(([key, value]) =>
            typeof value === 'string'
              ? `"${key}" = '${value}'`
              : `"${key}" = ${value}`,
          )
          .join(' AND ')}`
      : '';

    const sql = `
    SELECT * FROM "${tableName}"
    ${whereCondition}
    ORDER BY "${orderBy}" DESC
    LIMIT ${limit};
  `;

    const [results] = await this.apiLogModel.sequelize.query(sql);
    return results;
  }
}
