// src/models/rem-payment-record.model.ts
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
  CreatedAt,
  UpdatedAt,
} from 'sequelize-typescript';
import { RemDealBooking } from './rem-deal-booking.model';

export enum PaymentMethod {
  UPI = 'UPI',
  QR_CODE = 'QR_CODE',
  BANK_CHALLAN = 'BANK_CHALLAN',
  NET_BANKING = 'NET_BANKING',
}

export enum PaymentStatus {
  INITIATED = 'INITIATED',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
}

@Table({
  tableName: 'rem_payment_records',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class RemPaymentRecord extends Model<RemPaymentRecord> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => RemDealBooking)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  deal_booking_id: string;

  @AllowNull(false)
  @Column(DataType.ENUM(...Object.values(PaymentMethod)))
  payment_method: PaymentMethod;

  @AllowNull(false)
  @Column(DataType.STRING)
  payment_reference: string;

  @AllowNull(false)
  @Column(DataType.DECIMAL(18, 2))
  amount: number;

  @AllowNull(false)
  @Default(PaymentStatus.INITIATED)
  @Column(DataType.ENUM(...Object.values(PaymentStatus)))
  payment_status: PaymentStatus;

  @AllowNull(true)
  @Column(DataType.STRING)
  upi_id: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  qr_code_data: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  bank_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  branch_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  challan_number: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  challan_date: Date;

  @AllowNull(true)
  @Column(DataType.STRING)
  verified_by: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  verified_at: Date;

  @AllowNull(true)
  @Column(DataType.JSONB)
  payment_gateway_response: object;

  @BelongsTo(() => RemDealBooking)
  deal_booking: RemDealBooking;

  @CreatedAt
  @Column({ type: DataType.DATE })
  created_at: Date;

  @UpdatedAt
  @Column({ type: DataType.DATE })
  updated_at: Date;
}
