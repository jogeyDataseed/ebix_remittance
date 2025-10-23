import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  DataType,
  CreatedAt,
  UpdatedAt,
  ForeignKey,
  BelongsTo,
  HasMany,
} from 'sequelize-typescript';
import { transaction_type } from './transaction_type.model';
import { v4 as uuidv4 } from 'uuid';
import { FxPurpose } from './fx_purpose.model';
import { FxTransPurposeDocuments } from './fx_trans_purpose_documents.model';

@Table({ tableName: 'fx_transaction_purpose_map' })
export class FxTransactionPurposeMap extends Model<FxTransactionPurposeMap> {
  @PrimaryKey
  @Default(uuidv4)
  @Column({ type: DataType.UUID })
  id: string;

  @ForeignKey(() => transaction_type)
  @Column({ type: DataType.UUID })
  transaction_type_id: string;

  @ForeignKey(() => FxPurpose)
  @Column({ type: DataType.UUID })
  purpose_id: string;

  @Column({ type: DataType.UUID, allowNull: true })
  created_by: string;

  @Column({ type: DataType.UUID, allowNull: true })
  updated_by: string;

  @CreatedAt
  @Column({ field: 'created_at' })
  created_at: Date;

  @UpdatedAt
  @Column({ field: 'updated_at' })
  updated_at: Date;

  @BelongsTo(() => transaction_type)
  transactionType: transaction_type;

  @BelongsTo(() => FxPurpose)
  purpose: FxPurpose;

  @HasMany(() => FxTransPurposeDocuments)
  fx_transaction_purpose_documents: FxTransPurposeDocuments[];
}
