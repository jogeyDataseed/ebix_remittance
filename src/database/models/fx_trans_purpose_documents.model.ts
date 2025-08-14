import {
  Table,
  Column,
  Model,
  DataType,
  ForeignKey,
  Default,
  PrimaryKey,
  BelongsTo,
} from 'sequelize-typescript';
import { FxDocuments } from './fx_document.model';
import { FxTransactionPurposeMap } from './fx_trans-purpose.model';

@Table({
  tableName: 'fx_transaction_purpose_documents',
  timestamps: false,
})
export class FxTransPurposeDocuments extends Model<FxTransPurposeDocuments> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id: string;

  @ForeignKey(() => FxTransactionPurposeMap)
  @Column(DataType.UUID)
  transaction_purpose_map_id: string;

  @ForeignKey(() => FxDocuments)
  @Column(DataType.UUID)
  document_id: string;

  @Default(true)
  @Column(DataType.BOOLEAN)
  is_mandatory: boolean;

  @Default(false)
  @Column(DataType.BOOLEAN)
  is_back_required: boolean;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  created_at: Date;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  updated_at: Date;

  @Column(DataType.UUID)
  created_by: string;

  @Column(DataType.UUID)
  updated_by: string;

  @BelongsTo(() => FxDocuments)
  fx_document: FxDocuments;

  @BelongsTo(() => FxTransactionPurposeMap)
  fx_transaction_purpose_map: FxTransactionPurposeMap;
}
