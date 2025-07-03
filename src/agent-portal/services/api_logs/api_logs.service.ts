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
      console.log('request', request);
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
      console.error('Failed to log API call:', loggerError);
      throw loggerError;
    }
  }
}
