// src/services/deal-booking.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import {
  DealBooking,
  DealStatus,
  PaymentStatus,
  KycStatus,
} from '../../../database/models/deal-bookings';
import axios, { AxiosError } from 'axios';
import {
  DealAuditTrail,
  AuditAction,
} from '../../../database/models/deal-audit-trail.model';
import { CreateDealBookingDto } from '../../dto/deal-booking.dto';
import { UpdateDealBookingDto } from '../../dto/deal-booking.dto';
import { ApproveDealDto } from '../../dto/deal-booking.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DealBookingService {
  constructor(
    @Inject('DEAL_BOOKING_REPOSITORY')
    private readonly dealBookingRepository: typeof DealBooking,
  ) {}
  async createDeal(span: any, dto: CreateDealBookingDto): Promise<DealBooking> {
    const dealData: any = {
      applicant_name: dto.customer_name,
      fx_amount: dto.deal_amount,
      fx_currency: dto.currency_code,
      margin: dto.margin_amount,
      transaction_type: dto.transaction_type,

      // Status fields with defaults
      status: dto.status || DealStatus.DRAFT,
      payment_status: dto.payment_status || PaymentStatus.PENDING,
      kyc_status: dto.kyc_status || KycStatus.PENDING,
      booking_status: 'draft',

      // Audit field
      created_by: dto.created_by || 'system',
    };

    // Add optional fields if they exist in DTO
    if (dto.settlement_rate !== undefined)
      dealData.settlement_rate = dto.settlement_rate;
    if (dto.customer_rate !== undefined)
      dealData.customer_rate = dto.customer_rate;
    if (dto.applicant_email !== undefined)
      dealData.applicant_email = dto.applicant_email;
    if (dto.applicant_mobile !== undefined)
      dealData.applicant_mobile = dto.applicant_mobile;
    if (dto.applicant_pan !== undefined)
      dealData.applicant_pan = dto.applicant_pan;
    if (dto.purpose !== undefined) dealData.purpose = dto.purpose;
    if (dto.payee_name !== undefined) dealData.payee_name = dto.payee_name;
    if (dto.payee_pan !== undefined) dealData.payee_pan = dto.payee_pan;
    if (dto.deal_code !== undefined) dealData.deal_code = dto.deal_code;

    // Handle date conversion
    if (dto.applicant_dob) {
      dealData.applicant_dob = new Date(dto.applicant_dob);
    }
    if (dto.payee_dob) {
      dealData.payee_dob = new Date(dto.payee_dob);
    }

    const deal = await DealBooking.create(dealData);

    // Create audit trail
    await DealAuditTrail.create({
      deal_booking_id: deal.id,
      action: AuditAction.CREATED,
      performed_by: dto.created_by || 'system',
      remarks: 'Deal created successfully',
    });

    return deal;
  }

  async updatePaymentStatus(
    span: any,
    dto: UpdateDealBookingDto,
  ): Promise<DealBooking> {
    const deal = await DealBooking.findByPk(dto.id);
    if (!deal) throw new NotFoundException('Deal not found');

    const oldValues = {
      payment_status: deal.payment_status,
      kyc_status: deal.kyc_status,
      status: deal.status,
    };

    // Update fields if provided
    if (dto.payment_status) deal.payment_status = dto.payment_status;
    if (dto.kyc_status) deal.kyc_status = dto.kyc_status;
    if (dto.status) deal.status = dto.status;
    if (dto.booking_status) deal.booking_status = dto.booking_status;
    if (dto.approved_by) deal.approved_by = dto.approved_by;

    await deal.save();

    // Create audit trail
    await DealAuditTrail.create({
      deal_booking_id: deal.id,
      action: AuditAction.UPDATED,
      performed_by: dto.approved_by || 'system',
      remarks: dto.remarks || 'Payment status updated',
      old_values: oldValues,
      new_values: {
        payment_status: deal.payment_status,
        kyc_status: deal.kyc_status,
        status: deal.status,
      },
    });

    return deal;
  }

  async approveDeal(span: any, dto: ApproveDealDto): Promise<DealBooking> {
    const deal = await DealBooking.findByPk(dto.id);
    if (!deal) throw new NotFoundException('Deal not found');

    const oldStatus = deal.status;

    await deal.update({
      status: DealStatus.APPROVED,
      approved_by: dto.approved_by,
      approved_at: new Date(),
    });

    // Create audit trail
    await DealAuditTrail.create({
      deal_booking_id: deal.id,
      action: AuditAction.APPROVED,
      performed_by: dto.approved_by,
      remarks: dto.remarks || 'Deal approved',
      old_values: { status: oldStatus },
      new_values: { status: DealStatus.APPROVED },
    });

    return deal;
  }

  async submitForApproval(
    dealId: string,
    userId: string,
  ): Promise<DealBooking> {
    const deal = await DealBooking.findByPk(dealId);
    if (!deal) throw new NotFoundException('Deal not found');

    await deal.update({
      status: DealStatus.PENDING_APPROVAL,
    });

    // Create audit trail
    await DealAuditTrail.create({
      deal_booking_id: deal.id,
      action: AuditAction.SUBMITTED,
      performed_by: userId,
      remarks: 'Deal submitted for approval',
    });

    return deal;
  }

  async findAll(span: any): Promise<any> {
    const deal = await DealBooking.findAll();
    if (!deal) throw new NotFoundException('Deal not found');
    return deal;
  }

  async calculateTCS(span: any, dto: any): Promise<any> {
    const childSpan = span
      .tracer()
      .startSpan('calculate-tcs', { childOf: span });

    try {
      const tcsRequest: any = {
        Userid: process.env.TCS_USER_ID,
        Token: process.env.TCS_TOKEN,
        RemitterPan: dto.remitterPan,
        CurrentBillAmount: dto.currentBillAmount,
        Purpose: dto.purpose,
        DeclareAmount: dto.declareAmount,
        LoanAmount: dto.loanAmount || 0,
      };

      const response = await axios.post(process.env.TCS_API_URL, tcsRequest, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000, // ✅ Correct place for timeout
      });

      return response.data; // return only data, not full Axios response
    } catch (error: any) {
      throw new BadRequestException(
        `TCS calculation failed: ${error.message || 'Unknown error'}`,
      );
    } finally {
      childSpan.finish(); // ✅ Always close span
    }
  }
}
