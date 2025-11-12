// src/models/rem-deal-booking.model.ts
import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  DataType,
  HasMany,
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';
import { RemTransaction } from './rem-transaction.model';
import { RemPaymentRecord } from './rem-payment-record.model';

export enum TransactionType {
  REMITTANCE = 'REMITTANCE',
  CARD = 'CARD',
  CURRENCY = 'CURRENCY',
}

export enum PaymentMethod {
  UPI = 'UPI',
  QR_CODE = 'QR_CODE',
  BANK_CHALLAN = 'BANK_CHALLAN',
  NET_BANKING = 'NET_BANKING',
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

@Table({
  tableName: 'rem_deal_bookings',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class RemDealBooking extends Model<RemDealBooking> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  temp_id: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  deal_code: string;

  @AllowNull(false)
  @Column(DataType.ENUM(...Object.values(TransactionType)))
  transaction_type: TransactionType;

  @AllowNull(false)
  @Column(DataType.STRING)
  currency_code: string;

  @AllowNull(false)
  @Column(DataType.DECIMAL(18, 2))
  deal_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 2))
  margin_amount: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 4))
  settlement_rate: number;

  @AllowNull(true)
  @Column(DataType.DECIMAL(18, 4))
  customer_rate: number;

  @AllowNull(false)
  @Default('draft')
  @Column(DataType.STRING)
  booking_status: string;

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

  @HasMany(() => RemTransaction)
  transactions: RemTransaction[];

  @HasMany(() => RemPaymentRecord)
  payment_records: RemPaymentRecord[];

  @CreatedAt
  @Column({ type: DataType.DATE })
  created_at: Date;

  @UpdatedAt
  @Column({ type: DataType.DATE })
  updated_at: Date;
}
