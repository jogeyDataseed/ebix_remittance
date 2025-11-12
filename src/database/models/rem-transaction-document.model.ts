// src/models/rem-transaction-document.model.ts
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

export enum DocumentType {
  PAN_CARD = 'PAN_CARD',
  AADHAAR = 'AADHAAR',
  PASSPORT = 'PASSPORT',
  VISA = 'VISA',
  EDUCATION_LOAN_DOCS = 'EDUCATION_LOAN_DOCS',
  PREVIOUS_TRANSACTION_PROOF = 'PREVIOUS_TRANSACTION_PROOF',
  INCOME_PROOF = 'INCOME_PROOF',
  ADDRESS_PROOF = 'ADDRESS_PROOF',
  OTHER = 'OTHER',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

@Table({
  tableName: 'rem_transaction_documents',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
})
export class RemTransactionDocument extends Model<RemTransactionDocument> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => RemTransaction)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  transaction_id: string;

  @AllowNull(false)
  @Column(DataType.ENUM(...Object.values(DocumentType)))
  document_type: DocumentType;

  @AllowNull(false)
  @Column(DataType.STRING)
  document_name: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  file_path: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  file_name: string;

  @AllowNull(true)
  @Column(DataType.STRING)
  mime_type: string;

  @AllowNull(true)
  @Column(DataType.INTEGER)
  file_size: number;

  @AllowNull(false)
  @Default(VerificationStatus.PENDING)
  @Column(DataType.ENUM(...Object.values(VerificationStatus)))
  verification_status: VerificationStatus;

  @AllowNull(true)
  @Column(DataType.STRING)
  verified_by: string;

  @AllowNull(true)
  @Column(DataType.DATE)
  verified_at: Date;

  @AllowNull(true)
  @Column(DataType.TEXT)
  rejection_reason: string;

  @AllowNull(true)
  @Column(DataType.TEXT)
  remarks: string;

  @BelongsTo(() => RemTransaction)
  transaction: RemTransaction;

  @CreatedAt
  @Column({ type: DataType.DATE })
  created_at: Date;

  @UpdatedAt
  @Column({ type: DataType.DATE })
  updated_at: Date;
}
