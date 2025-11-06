// src/models/deal-audit-trail.model.ts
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
import { DealBooking } from './deal-bookings';

export enum AuditAction {
  CREATED = 'CREATED',
  UPDATED = 'UPDATED',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PAYMENT_INITIATED = 'PAYMENT_INITIATED',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  CANCELLED = 'CANCELLED',
}

@Table({
  tableName: 'deal_audit_trails',
  timestamps: true,
})
export class DealAuditTrail extends Model<DealAuditTrail> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => DealBooking)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  deal_booking_id: string;

  @AllowNull(false)
  @Column(DataType.ENUM(...Object.values(AuditAction)))
  action: AuditAction;

  @AllowNull(false)
  @Column(DataType.STRING)
  performed_by: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  remarks: string;

  @AllowNull(true)
  @Column(DataType.JSONB)
  old_values: object;

  @AllowNull(true)
  @Column(DataType.JSONB)
  new_values: object;

  @BelongsTo(() => DealBooking)
  deal_booking: DealBooking;

  @CreatedAt
  @Column({ type: DataType.DATE, field: 'created_at' })
  createdAt: Date;

  @UpdatedAt
  @Column({ type: DataType.DATE, field: 'updated_at' })
  updatedAt: Date;
}
