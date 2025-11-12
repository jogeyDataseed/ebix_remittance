// src/models/rem-customer-kyc-detail.model.ts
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
import { RemTransaction } from './rem-transaction.model';

@Table({
  tableName: 'rem_customer_kyc_details',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class RemCustomerKycDetail extends Model<RemCustomerKycDetail> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => RemTransaction)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  transaction_id: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  applicant_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  applicant_email: string;

  @AllowNull(false)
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
  payee_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  payee_pan: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  payee_dob: Date;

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
  @Column(DataType.STRING)
  paid_by: string;

  @BelongsTo(() => RemTransaction)
  transaction: RemTransaction;

  @CreatedAt
  @Column({ type: DataType.DATE })
  created_at: Date;

  @UpdatedAt
  @Column({ type: DataType.DATE })
  updated_at: Date;
}
