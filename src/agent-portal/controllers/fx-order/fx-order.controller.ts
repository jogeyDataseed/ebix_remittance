// orders.controller.ts
import {
  UseGuards,
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Headers,
  ValidationPipe,
  Query,
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { FxOrdersService } from '../../services/fx-order/fx-order.service';
import {
  CreateOrderDto,
  UpdateOrderDto,
  UpdateCheckerDto,
  UnassignCheckerDto,
  GetCheckerOrdersDto,
  UpdateOrderDetailsDto,
  GetOrderDetailsDto,
  GetOrderByPartnerOrderIdDto,
} from '../../dto/order.dto';
import { ApiTags, ApiResponse, ApiQuery } from '@nestjs/swagger';
import * as opentracing from 'opentracing';
import { AESEncryptionInterceptor } from '../../../middleware/encryption/encryption.service';
import { JwtGuard } from '../../../auth/jwt.guard';
import { Request } from 'express';

@ApiTags('orders')
@Controller('fxorders')
export class FxOrdersController {
  constructor(private readonly FxOrdersService: FxOrdersService) {}

  @Get()
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({ status: 200, description: 'Paginated list of orders' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAllPaginated(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 100,
  ) {
    const span = opentracing
      .globalTracer()
      .startSpan('find-all-orders-controller');
    try {
      return await this.FxOrdersService.findAll(span, page, limit);
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Get('maker')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({ status: 200, description: 'Paginated list of orders' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAllPaginatedMaker(
    @Req() req: Request,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 100,
  ) {
    const makerId = (req as any).user?.sub;

    const span = opentracing
      .globalTracer()
      .startSpan('find-all-orders-controller');
    try {
      return await this.FxOrdersService.findAllMaker(
        span,
        page,
        limit,
        makerId,
      );
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }

  @Post('generate-order')
  @UseInterceptors(AESEncryptionInterceptor)
  async createOrder(
    @Headers('api_key') api_key: string,
    @Headers('partner_id') partner_id: string,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    createOrderDto: CreateOrderDto,
  ) {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-order-controller');
    try {
      let partnerId = await this.FxOrdersService.validatePartnerHeaders(
        partner_id,
        api_key,
      );

      const order = await this.FxOrdersService.createOrder(
        span,
        createOrderDto,
        partnerId,
      );
      return order;
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Post('generate-order-maker')
  @UseInterceptors(AESEncryptionInterceptor)
  async createOrderMaker(
    @Req() req: Request,
    @Headers('api_key') api_key: string,
    @Headers('partner_id') partner_id: string,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    createOrderDto: CreateOrderDto,
  ) {
    const agentId = (req as any).user?.sub;

    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-order-controller');
    try {
      let partnerId = await this.FxOrdersService.validatePartnerHeaders(
        partner_id,
        api_key,
      );

      const order = await this.FxOrdersService.createOrderMaker(
        span,
        createOrderDto,
        partnerId,
        agentId,
      );
      return order;
    } catch (error) {
      throw error;
    } finally {
      span.finish();
    }
  }

  @Put(':orderId')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({ status: 200, description: 'Order updated successfully' })
  async updateOrder(
    @Param('orderId') orderId: string,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    updateOrderDto: UpdateOrderDto,
  ) {
    const span = opentracing
      .globalTracer()
      .startSpan('update-order-controller');
    try {
      return await this.FxOrdersService.updateOrder(
        span,
        orderId,
        updateOrderDto,
      );
    } finally {
      span.finish();
    }
  }

  @Delete(':orderId')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({ status: 204, description: 'Order deleted successfully' })
  async deleteOrder(@Param('orderId') orderId: string) {
    const span = opentracing
      .globalTracer()
      .startSpan('delete-order-controller');
    try {
      await this.FxOrdersService.deleteOrder(span, orderId);
      return { message: 'Order deleted successfully' };
    } finally {
      span.finish();
    }
  }

  @Get('unassigned-orders')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({ status: 200, description: 'List of orders without a checker' })
  async getUnassignedOrders() {
    return this.FxOrdersService.getUnassignedOrders();
  }

  @Post('update-checker')
  @ApiResponse({ status: 200, description: 'Checker ID updated successfully' })
  @ApiResponse({
    status: 404,
    description: 'Checker ID or Order IDs not found',
  })
  async updateChecker(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })) // 🔹 Enforce strict validation
    updateCheckerDto: UpdateCheckerDto,
  ) {
    return this.FxOrdersService.updateChecker(updateCheckerDto);
  }

  @Post('unassign-checker')
  @ApiResponse({ status: 200, description: 'Checker unassigned successfully' })
  @ApiResponse({ status: 404, description: 'Checker ID or Order ID not found' })
  @ApiResponse({
    status: 400,
    description: 'Checker is not assigned to this order',
  })
  async unassignChecker(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false }))
    unassignCheckerDto: UnassignCheckerDto,
  ) {
    return this.FxOrdersService.unassignChecker(unassignCheckerDto);
  }

  @UseGuards(JwtGuard)
  @Post('get-checker-orders')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Checker ID not found' })
  async getCheckerOrders(
    @Req() req: Request,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false }))
    getCheckerOrdersDto: GetCheckerOrdersDto,
  ) {
    const checkerId = (req as any).user?.sub;

    getCheckerOrdersDto.checkerId = checkerId; // Ensure checkerId is set from the request
    return this.FxOrdersService.getOrdersByChecker(getCheckerOrdersDto);
  }
  @Post('get-checker-orders-by-partner-order-id')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({ status: 200, description: 'Orders retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Checker ID not found' })
  async getCheckerOrdersByPartnerOrderId(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false }))
    GetOrderByPartnerOrderIdDto: GetOrderByPartnerOrderIdDto,
  ) {
    return this.FxOrdersService.getOrderByPartnerOrderId(
      GetOrderByPartnerOrderIdDto,
    );
  }

  @Post('update-order-details')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiResponse({
    status: 200,
    description: 'Invoice number & status updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Checker ID or Order ID not found' })
  async updateOrderDetails(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false }))
    updateInvoiceStatusDto: UpdateOrderDetailsDto,
  ) {
    return this.FxOrdersService.updateOrderDetails(updateInvoiceStatusDto);
  }

  @Post('fetch-order-details')
  @ApiResponse({
    status: 200,
    description: 'Order details fetched successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  @ApiResponse({ status: 404, description: 'Order or Checker ID not found' })
  async fetchOrderDetails(
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false }))
    getOrderDetailsDto: GetOrderDetailsDto,
  ) {
    return this.FxOrdersService.getOrderDetails(getOrderDetailsDto);
  }

  @UseGuards(JwtGuard)
  @Get('order-status-counts')
  async getOrderStatusCounts(@Req() req: Request) {
    const checkerId = (req as any).user?.sub;

    return await this.FxOrdersService.getOrderStatusCounts(checkerId);
  }

  @Get(':partnerOrderId')
  @ApiResponse({ status: 200, description: 'Order details' })
  async findOneByOrderId(
    @Headers('api_key') apiKey: string,
    @Headers('partner_id') partnerId: string,
    @Param('partnerOrderId') orderId: string, // ✅ FIXED HERE
  ) {
    const span = opentracing
      .globalTracer()
      .startSpan('find-one-order-controller');
    try {
      await this.FxOrdersService.validatePartnerHeaders(partnerId, apiKey);
      return await this.FxOrdersService.findOneByOrderId(span, orderId);
    } finally {
      span.finish();
    }
  }
}
