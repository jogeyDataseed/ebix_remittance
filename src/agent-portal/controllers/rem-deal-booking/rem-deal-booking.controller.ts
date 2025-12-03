// src/controllers/rem-deal-booking.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { RemDealBookingService } from '../../services/rem-deal-booking/rem-deal-booking.service';
import {
  CreateRemDealDto,
  CreateRemDealResponseDto,
  GstTcsDto,
  NewTcsDto,
} from '../../dto/rem-deal-booking.dto';
import { RemDealBooking } from '../../../database/models/rem-deal-booking.model';
import { RemTransaction } from '../../../database/models/rem-transaction.model';
import { RemPaymentRecord } from '../../../database/models/rem-payment-record.model';
import { JwtGuard } from 'src/auth/jwt.guard';

import * as opentracing from 'opentracing';

@ApiTags('Remittance Deal Bookings')
@Controller('remittance/deals')
export class RemDealBookingController {
  constructor(private readonly dealService: RemDealBookingService) {}

  @UseGuards(JwtGuard)
  @Post('complete')
  @ApiOperation({
    summary: 'Create a complete remittance deal with all related data',
  })
  @ApiResponse({
    status: 201,
    description: 'Complete deal created successfully',
    type: CreateRemDealResponseDto,
  })
  async createCompleteDeal(
    @Req() req: Request,
    @Body() dto: CreateRemDealDto,
  ): Promise<CreateRemDealResponseDto> {
    const makerId = (req as any).user?.sub;
    dto.created_by = makerId;
    return await this.dealService.createCompleteDeal(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all complete remittance deal bookings with relations',
  })
  @ApiResponse({
    status: 200,
    description: 'List of complete deals',
    type: [RemDealBooking],
  })
  async getAllCompleteDeals(): Promise<RemDealBooking[]> {
    return await this.dealService.getAllCompleteDeals();
  }

  @Get(':id/complete')
  @ApiOperation({ summary: 'Get complete deal by ID with all relations' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'Complete deal details' })
  async getCompleteDeal(@Param('id', ParseUUIDPipe) id: string): Promise<any> {
    return await this.dealService.getCompleteDeal(id);
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update deal booking status' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({
    status: 200,
    description: 'Deal status updated',
    type: RemDealBooking,
  })
  async updateDealStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
    @Body('approvedBy') approvedBy?: string,
  ): Promise<RemDealBooking> {
    return await this.dealService.updateDealStatus(id, status, approvedBy);
  }

  @Put('transactions/:transactionId/status')
  @ApiOperation({ summary: 'Update transaction status' })
  @ApiParam({ name: 'transactionId', type: String })
  @ApiResponse({
    status: 200,
    description: 'Transaction status updated',
    type: RemTransaction,
  })
  async updateTransactionStatus(
    @Param('transactionId', ParseUUIDPipe) transactionId: string,
    @Body('status') status: string,
    @Body('kycStatus') kycStatus?: string,
  ): Promise<RemTransaction> {
    return await this.dealService.updateTransactionStatus(
      transactionId,
      status,
      kycStatus,
    );
  }

  @Put('payments/:paymentId/status')
  @ApiOperation({ summary: 'Update payment status' })
  @ApiParam({ name: 'paymentId', type: String })
  @ApiResponse({
    status: 200,
    description: 'Payment status updated',
    type: RemPaymentRecord,
  })
  async updatePaymentStatus(
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Body('status') status: string,
    @Body('verifiedBy') verifiedBy?: string,
  ): Promise<RemPaymentRecord> {
    return await this.dealService.updatePaymentStatus(
      paymentId,
      status,
      verifiedBy,
    );
  }
  @Post('calculateTcs')
  @ApiOperation({ summary: 'calculateTcs' })
  async calculateTcs(@Body() dto: any): Promise<any> {
    const span = opentracing.globalTracer().startSpan('calculate tcs');
    try {
      return await this.dealService.calculateTCS(span, dto);
    } finally {
      span.finish();
    }
  }

  @Post('new-tcs')
  @ApiOperation({ summary: 'calculateTcs' })
  async getNewTcsResult(@Body() dto: NewTcsDto): Promise<any> {
    const span = opentracing.globalTracer().startSpan('calculate tcs');
    try {
      return await this.dealService.createNewTCS(span, dto);
    } finally {
      span.finish();
    }
  }
  @Post('gst-tcs')
  @ApiOperation({ summary: 'Calculate GST/TCS' })
  async getGstTcs(@Body() dto: GstTcsDto): Promise<any> {
    const span = opentracing.globalTracer().startSpan('gst-tcs');
    try {
      return await this.dealService.callGstTcs(span, dto);
    } finally {
      span.finish();
    }
  }
}
