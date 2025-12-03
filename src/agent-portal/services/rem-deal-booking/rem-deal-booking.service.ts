// src/services/rem-deal-booking.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';

import { RemDealBooking } from '../../../database/models/rem-deal-booking.model';
import {
  KycStatus,
  RemTransaction,
  TransactionStatus,
} from '../../../database/models/rem-transaction.model';
import { RemCustomerKycDetail } from '../../../database/models/rem-customer-kyc-detail.model';
import {
  PaymentStatus,
  RemPaymentRecord,
} from '../../../database/models/rem-payment-record.model';
import {
  CreateRemDealDto,
  CreateRemDealResponseDto,
  GstTcsDto,
  NewTcsDto,
} from '../../dto/rem-deal-booking.dto';

import axios, { AxiosError } from 'axios';

import * as FormData from 'form-data';

@Injectable()
export class RemDealBookingService {
  constructor(
    @Inject('REM_DEAL_REPOSITORY')
    private readonly dealBookingModel: typeof RemDealBooking,
    @Inject('REM_TRANSACTION_REPOSITORY')
    private readonly transactionModel: typeof RemTransaction,
    @Inject('REM_CUSTOMER_KYC_REPOSITORY')
    private readonly kycDetailModel: typeof RemCustomerKycDetail,
    @Inject('REM_PAYMENT_REPOSITORY')
    private readonly paymentRecordModel: typeof RemPaymentRecord,

    @Inject('SEQUELIZE')
    private readonly sequelize: Sequelize,
  ) {}

  async createCompleteDeal(
    dto: CreateRemDealDto,
  ): Promise<CreateRemDealResponseDto> {
    const transaction = await this.sequelize.transaction();

    try {
      // 1. Always Create Deal Booking
      const tempId = `TMP-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      const dealBooking = await this.dealBookingModel.create(
        {
          temp_id: tempId,
          transaction_type: dto.transaction_type,
          currency_code: dto.currency_code,
          deal_amount: dto.deal_amount,
          margin_amount: dto.margin_amount || null,
          settlement_rate: dto.settlement_rate || null,
          customer_rate: dto.customer_rate || null,
          booking_status: 'draft',
          created_by: dto.created_by,
        },
        { transaction },
      );

      const result: any = {
        deal: dealBooking,
        message: 'Deal booking created successfully',
      };

      const scenario = this.determineScenario(dto);

      switch (scenario) {
        case 'BOOKING_ONLY':
          if (dto.create_payment && dto.payment_method) {
            result.payment_record = await this.createPaymentRecord(
              dealBooking.id,
              dto,
              transaction,
            );
            result.message += ' with complete details including payment';
          } else {
            result.message += ' with complete details';
          }
          break;

        case 'BOOKING_WITH_KYC':
          result.transaction = await this.createKycTransaction(
            dealBooking.id,
            dto,
            transaction,
          );
          result.kyc_details = await this.createKycDetails(
            result.transaction.id,
            dto,
            transaction,
          );
          result.message += ' with KYC details';
          if (dto.create_payment && dto.payment_method) {
            result.payment_record = await this.createPaymentRecord(
              dealBooking.id,
              dto,
              transaction,
            );
            result.message += ' with complete details including payment';
          } else {
            result.message += ' with complete details';
          }
          break;

        case 'COMPLETE_DEAL':
          result.transaction = await this.createFullTransaction(
            dealBooking.id,
            dto,
            transaction,
          );
          result.kyc_details = await this.createKycDetails(
            result.transaction.id,
            dto,
            transaction,
          );

          if (dto.create_payment && dto.payment_method) {
            result.payment_record = await this.createPaymentRecord(
              dealBooking.id,
              dto,
              transaction,
            );
            result.message += ' with complete details including payment';
          } else {
            result.message += ' with complete details';
          }
          break;
      }

      await transaction.commit();
      return result;
    } catch (error) {
      await transaction.rollback();
      throw new BadRequestException(`Failed to create deal: ${error.message}`);
    }
  }

  private determineScenario(dto: CreateRemDealDto): string {
    if (dto.create_transaction && dto.create_kyc) {
      return 'COMPLETE_DEAL';
    } else if (dto.create_kyc) {
      return 'BOOKING_WITH_KYC';
    } else {
      return 'BOOKING_ONLY';
    }
  }

  private async createKycTransaction(
    dealBookingId: string,
    dto: CreateRemDealDto,
    transaction: any,
  ) {
    return await this.transactionModel.create(
      {
        transaction_id: `TXN-KYC-${Date.now()}`,
        deal_booking_id: dealBookingId,
        fx_amount: dto.deal_amount,
        fx_currency: dto.currency_code,
        transaction_status: TransactionStatus.INITIATED,
        kyc_status: KycStatus.PENDING,
      },
      { transaction },
    );
  }

  private async createFullTransaction(
    dealBookingId: string,
    dto: CreateRemDealDto,
    transaction: any,
  ) {
    const transactionId =
      dto.transaction_id || `TXN-${Date.now().toString().slice(-6)}`;

    return await this.transactionModel.create(
      {
        transaction_id: transactionId,
        deal_booking_id: dealBookingId,
        fx_amount: dto.fx_amount || dto.deal_amount,
        fx_currency: dto.fx_currency || dto.currency_code,
        transaction_amount: dto.deal_amount,
        purpose: dto.purpose || null,
        source_of_funds: dto.source_of_funds || null,
        transaction_status: TransactionStatus.INITIATED,
        kyc_status: KycStatus.PENDING,
        valuation_date: dto.valuation_date
          ? new Date(dto.valuation_date)
          : null,
        total_payable_amount: null,
        beneficiary_amount: null,
        remittance_charges: null,
        other_charges: null,
        total_gst_amount: null,
        total_inr_amount: null,
        tcs: null,
        nostro_charges_type: null,
        nostro_charges_amount: null,
      },
      { transaction },
    );
  }

  private async createKycDetails(
    transactionId: string,
    dto: CreateRemDealDto,
    transaction: any,
  ) {
    return await this.kycDetailModel.create(
      {
        transaction_id: transactionId,
        applicant_name: dto.customer_name,
        applicant_email: dto.applicant_email,
        applicant_mobile: dto.applicant_mobile,
        applicant_pan: dto.applicant_pan || null,
        applicant_dob: dto.applicant_dob ? new Date(dto.applicant_dob) : null,
        payee_name: dto.payee_name || null,
        payee_pan: dto.payee_pan || null,
        payee_dob: dto.payee_dob ? new Date(dto.payee_dob) : null,
        declared_education_loan_amount:
          dto.declared_education_loan_amount || null,
        previous_transaction_amount: dto.previous_transaction_amount || null,
        declared_previous_amount: dto.declared_previous_amount || null,
        total_transaction_amount_tcs: dto.deal_amount,
        paid_by: dto.paid_by || null,
      },
      { transaction },
    );
  }

  private async createPaymentRecord(
    dealBookingId: string,
    dto: CreateRemDealDto,
    transaction: any,
  ) {
    return await this.paymentRecordModel.create(
      {
        deal_booking_id: dealBookingId,
        payment_method: dto.payment_method,
        payment_reference:
          dto.payment_reference || `PAY-${Date.now().toString().slice(-6)}`,
        amount: dto.deal_amount,
        payment_status: PaymentStatus.INITIATED,
        upi_id: dto.upi_id || null,
        bank_name: dto.bank_name || null,
      },
      { transaction },
    );
  }

  async getCompleteDeal(dealId: string): Promise<any> {
    const deal = await this.dealBookingModel.findByPk(dealId, {
      include: [
        {
          model: this.transactionModel,
          include: [this.kycDetailModel],
        },
        {
          model: this.paymentRecordModel,
        },
      ],
    });

    if (!deal) {
      throw new NotFoundException('Deal not found');
    }

    return deal;
  }

  async getAllCompleteDeals(): Promise<RemDealBooking[]> {
    return await this.dealBookingModel.findAll({
      include: [
        {
          model: this.transactionModel,
          include: [this.kycDetailModel],
        },
        {
          model: this.paymentRecordModel,
        },
      ],
      order: [['created_at', 'DESC']],
    });
  }

  async updateDealStatus(
    dealId: string,
    status: string,
    approvedBy?: string,
  ): Promise<RemDealBooking> {
    const deal = await this.dealBookingModel.findByPk(dealId);
    if (!deal) {
      throw new NotFoundException('Deal not found');
    }

    const updateData: any = { booking_status: status };
    if (approvedBy && status === 'approved') {
      updateData.approved_by = approvedBy;
      updateData.approved_at = new Date();
    }

    await deal.update(updateData);
    return deal;
  }

  async updateTransactionStatus(
    transactionId: string,
    status: string,
    kycStatus?: string,
  ): Promise<RemTransaction> {
    const transaction = await this.transactionModel.findByPk(transactionId);
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const updateData: any = { transaction_status: status };
    if (kycStatus) {
      updateData.kyc_status = kycStatus;
    }

    await transaction.update(updateData);
    return transaction;
  }

  async updatePaymentStatus(
    paymentId: string,
    status: string,
    verifiedBy?: string,
  ): Promise<RemPaymentRecord> {
    const paymentRecord = await this.paymentRecordModel.findByPk(paymentId);
    if (!paymentRecord) {
      throw new NotFoundException('Payment record not found');
    }

    const updateData: any = { payment_status: status };
    if (verifiedBy) {
      updateData.verified_by = verifiedBy;
      updateData.verified_at = new Date();
    }

    await paymentRecord.update(updateData);
    return paymentRecord;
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
        timeout: 30000,
      });

      return response.data;
    } catch (error: any) {
      throw new BadRequestException(
        `TCS calculation failed: ${error.message || 'Unknown error'}`,
      );
    } finally {
      childSpan.finish(); // ✅ Always close span
    }
  }

  async createNewTCS(span: any, dto: NewTcsDto): Promise<any> {
    const childSpan = span.tracer().startSpan('new-tcs-api', { childOf: span });

    try {
      const form = new FormData();

      // prepare "Data" JSON string
      const dataJson = JSON.stringify({
        Purpose: dto.purpose,
        PanNumber: dto.panNumber,
        SourceofFund: dto.sourceofFund, // 🔥 correct
        DeclarationAmt: dto.declarationAmt, // 🔥 correct
        TxnAmount: dto.txnAmount,
      });

      form.append('Data', dataJson);

      const response = await axios.post(process.env.NEW_TCS_API_URL, form, {
        headers: {
          ...form.getHeaders(),
          Cookie: `ASP.NET_SessionId=${process.env.TCS_SESSION_ID}`,
        },
        timeout: 30000,
      });

      return response.data;
    } catch (error) {
      throw new BadRequestException(
        `New TCS API failed: ${error.message || 'Unknown error'}`,
      );
    } finally {
      childSpan.finish();
    }
  }
  async callGstTcs(span: any, dto: GstTcsDto): Promise<any> {
    const childSpan = span.tracer().startSpan('external-gst-api', {
      childOf: span,
    });

    try {
      const response = await axios.post(
        process.env.GST_API_URL,
        {},
        {
          headers: {
            TxnAmount: dto.txnAmount,
            Cookie: `ASP.NET_SessionId=${process.env.TCS_SESSION_ID}`,
          },
          timeout: 30000,
        },
      );

      return response.data;
    } catch (error) {
      throw new BadRequestException(
        `GST API request failed: ${error.message || 'Unknown error'}`,
      );
    } finally {
      childSpan.finish();
    }
  }
}
