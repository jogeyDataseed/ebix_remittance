import {
  Table,
  Column,
  Model,
  PrimaryKey,
  Default,
  AllowNull,
  DataType,
  ForeignKey,
  Unique,
  BeforeCreate,
} from 'sequelize-typescript';

import * as crypto from 'crypto';
import { User } from './user.model';
import { Purpose } from './purpose.model';

// Document Master Model
@Table({
  tableName: 'document_master',
  timestamps: false,
})
export class DocumentMaster extends Model<DocumentMaster> {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUID, field: 'id' })
  id: string;

  @Unique
  @AllowNull(false)
  @Default(DataType.UUIDV4)
  @Column({ type: DataType.UUIDV4, field: 'hashed_key' })
  hashed_key: string;

  @AllowNull(false)
  @Column({ type: DataType.STRING, field: 'document_type' })
  documentType: string;

  @ForeignKey(() => Purpose)
  @Column({ type: DataType.UUID, field: 'purpose_id' })
  purpose_id: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, field: 'created_by' })
  created_by: string;

  @ForeignKey(() => User)
  @Column({ type: DataType.UUID, field: 'updated_by' })
  updated_by: string;
}
