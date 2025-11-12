// src/models/rem-transaction.model.ts
import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  DataType,
  ForeignKey,
  BelongsTo,
  HasOne,
  HasMany,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';
import { RemDealBooking } from './rem-deal-booking.model';
import { RemCustomerKycDetail } from './rem-customer-kyc-detail.model';
import { RemTransactionDocument } from './rem-transaction-document.model';

export enum TransactionStatus {
  INITIATED = 'INITIATED',
  DOCS_PENDING = 'DOCS_PENDING',
  DOCS_VERIFIED = 'DOCS_VERIFIED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum KycStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

@Table({
  tableName: 'rem_transactions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class RemTransaction extends Model<RemTransaction> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  transaction_id: string;

  @ForeignKey(() => RemDealBooking)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  deal_booking_id: string;

  @AllowNull(false)
  @Column(DataType.DECIMAL(18, 2))
  fx_amount: number;

  @AllowNull(false)
  @Column(DataType.STRING)
  fx_currency: string;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  transaction_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  total_payable_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  beneficiary_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  remittance_charges: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  other_charges: number;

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
  @Column(DataType.STRING)
  nostro_charges_type: string;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  nostro_charges_amount: number;

  @AllowNull(false)
  @Default(TransactionStatus.INITIATED)
  @Column(DataType.ENUM(...Object.values(TransactionStatus)))
  transaction_status: TransactionStatus;

  @AllowNull(false)
  @Default(KycStatus.PENDING)
  @Column(DataType.ENUM(...Object.values(KycStatus)))
  kyc_status: KycStatus;

  @AllowNull(true)
  @Column(DataType.DATE)
  valuation_date: Date;

  @AllowNull(true)
  @Column(DataType.STRING)
  purpose: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  source_of_funds: string;

  @BelongsTo(() => RemDealBooking)
  deal_booking: RemDealBooking;

  @HasOne(() => RemCustomerKycDetail)
  kyc_details: RemCustomerKycDetail;

  @HasMany(() => RemTransactionDocument)
  documents: RemTransactionDocument[];

  @CreatedAt
  @Column({ type: DataType.DATE })
  created_at: Date;

  @UpdatedAt
  @Column({ type: DataType.DATE })
  updated_at: Date;
}
