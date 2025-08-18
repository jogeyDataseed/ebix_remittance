import {
  HttpException,
  HttpStatus,
  Logger,
  Controller,
  Get,
  Post,
  Body,
  Headers,
  Query,
  ValidationPipe,
  Req,
  RawBodyRequest,
} from '@nestjs/common';
import { EkycService } from '../../services/ekyc/ekyc.service';
import {
  ApiTags,
  ApiOperation,
  ApiProperty,
  ApiHeader,
  ApiBody,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { EkycRetrieveRequestDto } from '../../dto/ekyc-request.dto';
import { OrdersService } from '../../services/order/order.service';
import * as opentracing from 'opentracing';
import { ApiLoggerService } from '../../services/api_logs/api_logs.service';
// DTO for request body
export class ConvertUrlsToBase64Dto {
  @ApiProperty({
    description: 'Array of file URLs to convert to Base64',
    type: [String],
    example: ['https://example.com/file1.pdf', 'https://example.com/file2.jpg'],
  })
  urls: string[];
}

@ApiTags('E-KYC')
@Controller('ekyc')
export class EkycController {
  private readonly logger = new Logger(EkycService.name);
  constructor(
    private readonly ekycService: EkycService,
    private readonly ordersService: OrdersService,
    private readonly apiLogger: ApiLoggerService,
  ) {}

  @Post('generate-e-sign')
  @ApiOperation({ summary: 'Send an e-KYC request to IDfy' })
  @ApiBody({
    schema: {
      properties: {
        partner_order_id: { type: 'string', example: 'BMFORDERID001' },
      },
    },
  })
  async sendEkycLink(
    @Headers('api_key') api_key: string,
    @Headers('partner_id') partner_id: string,
    @Body(
      'partner_order_id',
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    )
    partner_order_id: string,
  ) {
    if (!partner_order_id) {
      throw new HttpException(
        'Missing required parameter: partner_order_id',
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.log(`Processing e-KYC request for order: ${partner_order_id}`);
    const span = opentracing.globalTracer().startSpan('send-ekyc-link');

    try {
      // 1. Validate headers
      await this.ordersService.validatePartnerHeaders(partner_id, api_key);

      // 2. Call service method
      const response = await this.ekycService.sendEkycRequest(
        partner_id,
        partner_order_id,
      );

      // 3. Handle successful response
      if (response.success) {
        const esignDetails =
          response.data?.result?.source_output?.esign_details || [];
        const activeEsign = esignDetails.find(
          (e: any) => e.url_status === true,
        );

        if (!activeEsign) {
          throw new HttpException(
            'No active e-sign URL found in response',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
        }

        return {
          success: true,
          message: 'E-sign link generated successfully',
          e_sign_link: activeEsign.esign_url,
          e_sign_link_status: 'active',
          e_sign_link_expires: activeEsign.esign_expiry || null,
          e_sign_status: 'pending',
        };
      }

      // 4. Handle unsuccessful response from service
      return response;
    } catch (error) {
      this.logger.error(`Failed to generate e-sign link: ${error.message}`, {
        partner_order_id,
        error: error.stack,
      });

      const status =
        error instanceof HttpException
          ? error.getStatus()
          : HttpStatus.INTERNAL_SERVER_ERROR;

      throw new HttpException(
        {
          success: false,
          message: error.message || 'Failed to generate e-sign link',
          details: error.response?.data || null,
        },
        status,
      );
    } finally {
      span.finish();
    }
  }

  @Post('retrieve-webhook')
  @ApiOperation({ summary: 'Retrieve e-KYC data via webhook' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        documentId: {
          type: 'string',
          example: 'abc123',
          description: 'The document ID to retrieve eKYC info',
        },
      },
      required: ['documentId'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook processed successfully',
    schema: {
      example: {
        success: true,
        message: 'Webhook processed successfully',
        data: {},
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async retrieveEkycWebhook(
    @Body('documentId') documentId: string,
    @Req() req,
  ) {
    try {
      await this.apiLogger.logApiCall(
        'retrieve-webhook-esign-1',
        {
          url: req.url,
          method: 'POST',
          body: {},
          headers: {
            'api-key': '*****',
            'Content-Type': 'application/json',
          },
          document_id: documentId,
        },

        {
          status: req.status,
          body: req.body,
        },
        null,
      );
      this.logger.log(
        `Received webhook request with documentId: ${documentId}`,
      );

      if (!documentId) {
        throw new HttpException(
          { success: false, message: 'Missing documentId in request body' },
          HttpStatus.BAD_REQUEST,
        );
      }

      const result =
        await this.ekycService.handleEkycRetrieveWebhook(documentId);

      return {
        success: true,
        message: 'Webhook processed successfully',
        data: result,
      };
    } catch (error) {
      this.logger.error(`Webhook processing failed: ${error.message}`);
      throw new HttpException(
        {
          success: false,
          message: error.message || 'Internal Server Error',
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('retrieve-working-idfy')
  @ApiOperation({ summary: 'Retrieve e-KYC data from IDfy' })
  @ApiBody({ type: EkycRetrieveRequestDto })
  async retrieveEkyc(@Body() requestData: EkycRetrieveRequestDto) {
    // return this.ekycService.retrieveEkycData(requestData);
  }

  @Get('tasks')
  @ApiOperation({ summary: 'Retrieve task details from IDfy' })
  @ApiHeader({
    name: 'X-API-Key',
    description: 'Authentication token',
    required: true,
  })
  @ApiQuery({
    name: 'request_id',
    description: 'Request ID to fetch task details',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Task details retrieved successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getTaskDetails(
    @Headers('X-API-Key') token: string,
    @Query('request_id') requestId: string,
  ) {
    return this.ekycService.getTaskDetails(token, requestId);
  }

  @Get('merged-pdf')
  @ApiOperation({ summary: 'Get Base64 of merged PDF for an order' })
  @ApiQuery({
    name: 'orderId',
    required: true,
    description: 'The ID of the order to fetch or merge PDFs for',
  })
  @ApiResponse({ status: 200, description: 'Base64 string of the merged PDF' })
  @ApiResponse({
    status: 400,
    description: 'Invalid request data or no PDFs found',
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getMergedPdf(
    @Query('orderId') orderId: string,
  ): Promise<{ success: boolean; data: string; message: string }> {
    try {
      const mergedPdfBase64 =
        await this.ekycService.getMergedPdfBase64(orderId);
      return {
        success: true,
        data: mergedPdfBase64.base64,
        message: 'Merged PDF Base64 retrieved successfully',
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: error.message,
          details: error.details || error.message,
        },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
