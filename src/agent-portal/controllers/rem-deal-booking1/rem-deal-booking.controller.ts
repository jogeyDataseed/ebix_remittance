import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { DealBookingService } from '../../services/rem-deal-booking1/rem-deal-booking.service';
import { DealBooking } from '../../../database/models/deal-bookings';
import {
  CreateDealBookingDto,
  UpdateDealBookingDto,
  ApproveDealDto,
} from '../../dto/deal-booking.dto';
import * as opentracing from 'opentracing';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtGuard } from '../../../auth/jwt.guard';

@ApiTags('Deal Booking')
@Controller('deal-booking')
@ApiBearerAuth('access_token')
export class DealBookingController {
  constructor(private readonly service: DealBookingService) {}

  // @UseGuards(JwtGuard)
  @Post()
  @ApiOperation({ summary: 'Create a new deal (draft)' })
  @ApiResponse({
    status: 201,
    description: 'Deal created successfully',
    type: DealBooking,
  })
  async createDeal(@Body() dto: CreateDealBookingDto): Promise<DealBooking> {
    const span = opentracing.globalTracer().startSpan('create-deal');
    try {
      return await this.service.createDeal(span, dto);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Put('approve')
  @ApiOperation({ summary: 'Approve deal (generate transaction ID)' })
  async approveDeal(@Body() dto: ApproveDealDto): Promise<DealBooking> {
    const span = opentracing.globalTracer().startSpan('approve-deal');
    try {
      return await this.service.approveDeal(span, dto);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Put('payment')
  @ApiOperation({ summary: 'Update payment/kyc status' })
  async updatePayment(@Body() dto: UpdateDealBookingDto): Promise<DealBooking> {
    const span = opentracing.globalTracer().startSpan('update-payment-status');
    try {
      return await this.service.updatePaymentStatus(span, dto);
    } finally {
      span.finish();
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get all deals' })
  async findAll(@Query() filters: Record<string, any>): Promise<DealBooking[]> {
    const span = opentracing.globalTracer().startSpan('find-all-deals');
    try {
      return await this.service.findAll(span);
    } finally {
      span.finish();
    }
  }

  @Post('calculateTcs')
  @ApiOperation({ summary: 'calculateTcs' })
  async calculateTcs(@Body() dto: any): Promise<any> {
    const span = opentracing.globalTracer().startSpan('update-payment-status');
    try {
      console.log('first', dto);
      return await this.service.calculateTCS(span, dto);
    } finally {
      span.finish();
    }
  }
}
