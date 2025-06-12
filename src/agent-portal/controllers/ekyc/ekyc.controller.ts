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
        'Missing required partner_order_id in request data',
        HttpStatus.BAD_REQUEST,
      );
    }

    this.logger.log(`Processing e-KYC request for order: ${partner_order_id}`);

    const span = opentracing
      .globalTracer()
      .startSpan('find-one-order-controller');
    try {
      // return this.ekycService.sendEkycRequest(partner_order_id);
      await this.ordersService.validatePartnerHeaders(partner_id, api_key);
      // Call the service method
      const response = await this.ekycService.sendEkycRequest(
        partner_id,
        partner_order_id,
      );

      // If response is successful, transform the output
      if (response.success) {
        return {
          success: true,
          message: 'E-sign link generated successfully',
          e_sign_link:
            response.data?.result?.source_output?.esign_details?.find(
              (esign: { url_status: boolean }) => esign.url_status === true,
            )?.esign_url || null,
          e_sign_link_status:
            response.data?.result?.source_output?.esign_details?.some(
              (esign: { url_status: boolean }) => esign.url_status === true,
            )
              ? 'active'
              : 'inactive',
          e_sign_link_expires:
            response.data?.result?.source_output?.esign_details?.find(
              (esign: { url_status: boolean }) => esign.url_status === true,
            )?.esign_expiry || null,
          e_sign_status: 'pending',
        };
      }

      // If response is unsuccessful, return the original response
      return response;
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }

  // @Post('retrieve-webhook')
  // @ApiOperation({ summary: 'Retrieve e-KYC data via webhook' })
  // @ApiResponse({ status: 200, description: 'Webhook processed successfully' })
  // @ApiResponse({ status: 400, description: 'Invalid request data' })
  // @ApiResponse({ status: 500, description: 'Internal server error' })
  // async retrieveEkycWebhook(@Body() data, @Req() req) {
  //   try {
  //     this.logger.log(`Received webhook request: ${req.body?.documentId}`);

  //     return await this.ekycService.handleEkycRetrieveWebhook(
  //       req.body?.documentId,
  //     );
  //   } catch (error) {
  //     throw new HttpException(
  //       { success: false, message: error.message },
  //       error.status || HttpStatus.INTERNAL_SERVER_ERROR,
  //     );
  //   }
  // }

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
    return this.ekycService.retrieveEkycData(requestData);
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
