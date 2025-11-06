// src/models/deal-document.model.ts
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
} from 'sequelize-typescript';
import { DealBooking } from './deal-bookings';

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

@Table({
  tableName: 'deal_documents',
  timestamps: true,
})
export class DealDocument extends Model<DealDocument> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => DealBooking)
  @AllowNull(false)
  @Column({ type: DataType.UUID })
  deal_booking_id: string;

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

  @AllowNull(true)
  @Column(DataType.TEXT)
  remarks: string;

  @BelongsTo(() => DealBooking)
  deal_booking: DealBooking;
}
