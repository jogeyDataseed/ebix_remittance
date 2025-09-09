// videokyc.controller.ts
import {
  HttpException,
  HttpStatus,
  Logger,
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  Headers,
  ValidationPipe,
  Req,
} from '@nestjs/common';
import { OrdersService } from '../../services/order/order.service';
import * as opentracing from 'opentracing';
import { VideokycService } from '../../services/videokyc/videokyc.service';

import { ApiLoggerService } from '../../services/api_logs/api_logs.service';
import {
  ApiTags,
  ApiOperation,
  ApiHeader,
  ApiBody,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { SyncProfileDto } from '../../dto/video-kyc.dto';
import { FxOrdersService } from '../../../agent-portal/services/fx-order/fx-order.service';

@ApiTags('V-KYC')
@Controller('videokyc')
export class VideokycController {
  private readonly logger = new Logger(VideokycService.name);

  constructor(
    private readonly videokycService: VideokycService,
    private readonly ordersService: FxOrdersService,
    private readonly apiLogger: ApiLoggerService,
  ) {}

  @Post('generate-v-kyc')
  @ApiOperation({ summary: 'Send an v-kyc request to IDfy' })
  @ApiBody({
    schema: {
      properties: {
        partner_order_id: { type: 'string', example: 'BMFORDERID001' },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Profile successfully synced',
    type: Object,
    schema: {
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid X-API-Key',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async generateVkyc(
    @Headers('api_key') apiKey: string,
    @Headers('partner_id') partnerId: string,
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

    this.logger.log(`Processing V-KYC request for order: ${partner_order_id}`);

    const span = opentracing
      .globalTracer()
      .startSpan('find-one-order-controller');
    try {
      await this.ordersService.validatePartnerHeaders(partnerId, apiKey);

      const result =
        await this.videokycService.sendVideokycRequest(partner_order_id);
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }

  @Post('retrieve-webhook')
  @ApiOperation({ summary: 'Retrieve V-KYC data via webhook' })
  @ApiResponse({ status: 200, description: 'Webhook processed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async retrieveEkycWebhook(@Body() data: any, @Req() req: any) {
    try {
      this.logger.log(
        `Received video webhook request: ${JSON.stringify(data)}`,
      );

      const profileId = data?.profile_id;
      if (!profileId) {
        this.logger.error('Missing profile_id in webhook payload');
        throw new HttpException(
          { success: false, message: 'Missing required field: profile_id' },
          HttpStatus.BAD_REQUEST,
        );
      }
      await this.apiLogger.logApiCall(
        'retrieve-vkyc-webhook',
        {
          url: req.url,
          method: 'POST',
          body: {},
          headers: {
            'api-key': '*****',
            'Content-Type': 'application/json',
          },
          profile_id: profileId,
        },
        {
          status: req.status,
          body: req.body,
        },
      );
      return await this.videokycService.handleEkycRetrieveWebhook(profileId);
    } catch (error) {
      throw new HttpException(
        { success: false, message: error.message },
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('sync-profiles')
  @ApiOperation({
    summary: 'Sync profile data for video KYC',
    description:
      'Creates or updates a profile with address information for video KYC verification',
  })
  @ApiHeader({
    name: 'X-API-Key',
    description: 'API authentication token',
    required: true,
  })
  @ApiBody({
    type: SyncProfileDto,
    description: 'Profile reference ID',
  })
  @ApiResponse({
    status: 201,
    description: 'Profile successfully synced',
    type: Object,
    schema: {
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid X-API-Key',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async syncProfiles(
    @Headers('X-API-Key') token: string,
    @Body() requestData: SyncProfileDto,
  ) {
    try {
      if (!token) {
        throw new HttpException(
          'X-API-Key header is required',
          HttpStatus.UNAUTHORIZED,
        );
      }

      // Extract just the reference_id from the DTO
      const result = await this.videokycService.sendVideokycRequest(
        requestData.reference_id,
      );
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      throw error instanceof HttpException
        ? error
        : new HttpException(
            'Failed to process sync profiles request',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
    }
  }

  @Get('task-details')
  @ApiOperation({
    summary: 'Get task details',
    description: 'Retrieves details of a specific KYC task by request ID',
  })
  @ApiHeader({
    name: 'X-API-Key',
    description: 'API authentication token',
    required: true,
  })
  @ApiQuery({
    name: 'request_id',
    required: true,
    description: 'Unique identifier of the KYC request',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Task details retrieved successfully',
    type: Object,
    schema: {
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Missing request_id',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid X-API-Key',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async getTaskDetails(
    @Headers('X-API-Key') token: string,
    @Query('request_id') requestId: string,
  ) {
    try {
      if (!token) {
        throw new HttpException(
          'X-API-Key header is required',
          HttpStatus.UNAUTHORIZED,
        );
      }

      const result = await this.videokycService.getTaskDetails(
        token,
        requestId,
      );
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      throw error instanceof HttpException
        ? error
        : new HttpException(
            'Failed to retrieve task details',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
    }
  }

  @Get('retrieve-vkyc-data/:profile_id')
  @ApiOperation({
    summary: 'Retrieve video KYC data',
    description: 'Retrieves completed video KYC verification data',
  })
  @ApiHeader({
    name: 'X-API-Key',
    description: 'API authentication token',
    required: false,
  })
  @ApiResponse({
    status: 201,
    description: 'KYC data retrieved successfully',
    type: Object,
    schema: {
      properties: {
        success: { type: 'boolean', example: true },
        data: { type: 'object' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid X-API-Key',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async retrieveVideokyc(
    @Param('profile_id') profileId: string, // Accept profile_id as a URL parameter
  ) {
    try {
      console.log('first+++++++++++', profileId);
      // Pass the profile_id as part of the request data
      const requestData = { request_id: profileId }; // Creating requestData object with profile_id

      const result = await this.videokycService.retrieveVideokycData(
        requestData,
        profileId,
      );
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      throw error instanceof HttpException
        ? error
        : new HttpException(
            'Failed to retrieve video KYC data',
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
    }
  }
}
