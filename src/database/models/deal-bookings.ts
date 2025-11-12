// src/models/deal-booking.model.ts
import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  DataType,
  HasMany,
  BeforeCreate,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';
import { v4 as uuidv4 } from 'uuid';
import { DealDocument } from './deal-document.model';
import { DealAuditTrail } from './deal-audit-trail.model';

export enum TransactionType {
  REMITTANCE = 'REMITTANCE',
  CARD = 'CARD',
  CURRENCY = 'CURRENCY',
}

export enum DealStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PAYMENT_PENDING = 'PAYMENT_PENDING',
  PAYMENT_COMPLETED = 'PAYMENT_COMPLETED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum KycStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
  UPLOADED = 'UPLOADED',
}

@Table({
  tableName: 'deal_bookings',
  timestamps: true,
})
export class DealBooking extends Model<DealBooking> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @AllowNull(false)
  @Default(() => DealBooking.generateTempId())
  @Column(DataType.STRING)
  temp_id: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  transaction_id: string;

  @AllowNull(false)
  @Default(DealStatus.DRAFT)
  @Column(DataType.ENUM(...Object.values(DealStatus)))
  status: DealStatus;

  // Add booking_status field (if different from status)
  @AllowNull(false)
  @Default('draft')
  @Column(DataType.STRING)
  booking_status: string;

  @AllowNull(false)
  @Column(DataType.ENUM(...Object.values(TransactionType))) // Use TransactionType enum
  transaction_type: TransactionType;

  // Add kyc_status field
  @AllowNull(false)
  @Default(KycStatus.PENDING)
  @Column(DataType.ENUM(...Object.values(KycStatus)))
  kyc_status: KycStatus;

  // Deal Details
  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 4))
  settlement_rate: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 4))
  customer_rate: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  fx_amount: number;

  @AllowNull(true)
  @Column(DataType.STRING)
  fx_currency: string;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  margin: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  max_margin: number;

  // KYC Details
  @AllowNull(true)
  @Column(DataType.STRING)
  applicant_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  applicant_mobile: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  applicant_pan: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  applicant_dob: Date;

  @AllowNull(true)
  @Column(DataType.STRING)
  applicant_email: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  payee_pan: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  payee_dob: Date;

  @AllowNull(true)
  @Column(DataType.STRING)
  payee_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  purpose: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  source_of_funds: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  paid_by: string;

  // Financial Details
  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  declared_education_loan_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  previous_transaction_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  declared_previous_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  total_transaction_amount_tcs: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  remittance_charges: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  retro_charges: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  other_charges: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  transaction_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  total_gst_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  total_inr_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  tcs: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  total_payable_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  beneficiary_amount: number;

  @AllowNull(true)
  @Column(DataType.DATE)
  valuation_date: Date;

  @AllowNull(true)
  @Column(DataType.STRING)
  nostro_charges_type: string;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  nostro_charges_amount: number;

  // Payment Details
  @AllowNull(true)
  @Default(PaymentStatus.PENDING)
  @Column(DataType.ENUM(...Object.values(PaymentStatus)))
  payment_status: PaymentStatus;

  @AllowNull(true)
  @Column(DataType.STRING)
  payment_reference: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  payment_date: Date;

  // Audit Fields
  @AllowNull(false)
  @Column(DataType.STRING)
  created_by: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  approved_by: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  approved_at: Date;

  @AllowNull(true)
  @Column(DataType.TEXT)
  rejection_reason: string;

  @HasMany(() => DealDocument)
  documents: DealDocument[];

  @HasMany(() => DealAuditTrail)
  audit_trails: DealAuditTrail[];

  @CreatedAt
  @Column({ type: DataType.DATE, field: 'created_at' })
  createdAt: Date;

  @UpdatedAt
  @Column({ type: DataType.DATE, field: 'updated_at' })
  updatedAt: Date;

  static generateTempId(): string {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TMP-${timestamp}-${random}`;
  }
}
