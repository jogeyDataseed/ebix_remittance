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
import { FxPurpose } from './fx_purpose.model';
import { FxDocuments } from './fx_document.model';

@Table({
  tableName: 'fx_purpose_documents',
  timestamps: false,
})
export class FxPurposeDocuments extends Model<FxPurposeDocuments> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id: string;

  @ForeignKey(() => FxPurpose)
  @Column(DataType.UUID)
  purpose_id: string;

  @ForeignKey(() => FxDocuments)
  @Column(DataType.UUID)
  document_id: string;

  @Default(false)
  @Column(DataType.BOOLEAN)
  is_back_required: boolean;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  created_at: Date;

  @Default(DataType.NOW)
  @Column(DataType.DATE)
  updated_at: Date;

  @BelongsTo(() => FxDocuments)
  fx_document: FxDocuments;
}
